import crypto from 'node:crypto'

export const SESSION_COOKIE = 'sym_sid'
export const ONLINE_WINDOW_MINUTES = 2

const SESSION_MAX_AGE = 60 * 60 * 24 * 30

function ignoreError() {}

function requestIP(event) {
  try {
    return String(getRequestIP(event, { xForwardedFor: true }) || '').slice(0, 64)
  } catch {
    return ''
  }
}

function requestUA(event) {
  return String(getRequestHeader(event, 'user-agent') || '').slice(0, 300)
}

function writeSessionCookie(event, sid) {
  setCookie(event, SESSION_COOKIE, sid, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_MAX_AGE,
    secure: getRequestURL(event).protocol === 'https:'
  })
}

/** 读取会话 sid：优先 Cookie（网页），兼容自定义请求头 X-Session-Sid（小程序） */
export function getSessionSid(event) {
  return getCookie(event, SESSION_COOKIE) || getRequestHeader(event, 'x-session-sid') || ''
}

/**
 * 读取当前请求的会话（游客也有会话，用于在线统计）
 * 返回 { sid, user } 或 null
 */
export async function loadSession(event) {
  const sid = getSessionSid(event)
  if (!sid) return null

  const { rows } = await dbQuery(
    `select s.sid,
            s.user_id,
            u.username,
            u.nickname,
            u.wx_nickname,
            u.wx_avatar,
            u.role  as user_role,
            u.status
       from sym_sessions s
       left join sym_users u on u.id = s.user_id
      where s.sid = $1`,
    [sid]
  )

  const row = rows[0]
  if (!row) return null

  if (row.user_id && (row.status !== 'active' || !row.user_role)) {
    await dbQuery(`update sym_sessions set user_id = null, role = 'guest' where sid = $1`, [sid])
    return { sid, user: null }
  }

  const user = row.user_id
    ? {
        id: String(row.user_id),
        username: row.username,
        nickname: row.wx_nickname || row.nickname || row.username,
        avatar: row.wx_avatar || '',
        role: row.user_role
      }
    : null

  return { sid, user }
}

/** 刷新会话活跃时间（用于实时在线统计） */
export function touchSession(sid, path) {
  dbQuery(
    `update sym_sessions set last_seen_at = now(), last_path = $2 where sid = $1`,
    [sid, String(path || '').slice(0, 300)]
  ).catch(ignoreError)
}

/** 记录一次页面访问（PV / UV / 访问来源） */
export function recordVisit(event, sid, user, path) {
  const role = user?.role || 'guest'
  const referer = String(getRequestHeader(event, 'referer') || '').slice(0, 300)
  const ip = requestIP(event)
  const ua = requestUA(event)
  const { device, client } = detectClientInfo(ua)
  const safePath = String(path || '/').slice(0, 300)

  dbQuery(
    `insert into sym_visits (sid, user_id, role, path, referer, ip, ua, device_type, client_type)
     values ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
    [sid, user?.id || null, role, safePath, referer, ip, ua, device, client]
  ).catch(ignoreError)

  dbQuery(
    `update sym_sessions
        set pv = pv + 1, last_seen_at = now(), last_path = $2, role = $3,
            device_type = $4, client_type = $5
      where sid = $1`,
    [sid, safePath, role, device, client]
  ).catch(ignoreError)
}

/** 为游客创建会话（首次访问页面时） */
export async function createGuestSession(event, path) {
  const sid = crypto.randomBytes(24).toString('hex')

  const ua = requestUA(event)
  const { device, client } = detectClientInfo(ua)
  await dbQuery(
    `insert into sym_sessions (sid, role, ip, ua, last_path, device_type, client_type)
     values ($1, 'guest', $2, $3, $4, $5, $6)`,
    [sid, requestIP(event), ua, String(path || '/').slice(0, 300), device, client]
  )

  writeSessionCookie(event, sid)
  return sid
}

/** 登录后把当前会话绑定到用户（保留原有游客 sid，在线统计不会重复计数） */
export async function bindSessionToUser(event, user) {
  const sid = getSessionSid(event) || crypto.randomBytes(24).toString('hex')

  const ua = requestUA(event)
  const { device, client } = detectClientInfo(ua)
  await dbQuery(
    `insert into sym_sessions (sid, user_id, role, ip, ua, device_type, client_type)
     values ($1, $2, $3, $4, $5, $6, $7)
     on conflict (sid) do update
        set user_id = excluded.user_id,
            role = excluded.role,
            last_seen_at = now(),
            device_type = excluded.device_type,
            client_type = excluded.client_type`,
    [sid, user.id, user.role, requestIP(event), ua, device, client]
  )

  await dbQuery('update sym_users set last_login_at = now() where id = $1', [user.id]).catch(ignoreError)

  const safeUser = {
    id: String(user.id),
    username: user.username,
    nickname: user.wx_nickname || user.nickname || user.username,
    avatar: user.wx_avatar || '',
    role: user.role
  }
  writeSessionCookie(event, sid)
  event.context.auth = { sid, user: safeUser }
  return sid
}

/** 退出登录：保留 sid 作为游客会话，便于继续统计 */
export async function clearUserSession(event) {
  const sid = getSessionSid(event)
  if (!sid) return

  await dbQuery(
    `update sym_sessions set user_id = null, role = 'guest', last_seen_at = now() where sid = $1`,
    [sid]
  )
  event.context.auth = { sid, user: null }
}
