import crypto from 'node:crypto'

/**
 * 小程序微信一键登录 POST /api/auth/wechat-login
 * body: { code, nickname?, avatar? }
 * - code 由小程序 wx.login() 获取，后端换取 openid
 * - openid 已绑定 active 账号：直接登录并下发会话
 * - 未绑定：创建一个 role='user' 的普通用户并绑定 openid（编辑/管理员请再走绑定接口关联已有后台账号）
 * 返回 { ok, sid, user, isNew }；小程序需保存 sid 并在后续请求带 X-Session-Sid 头
 */
export default defineEventHandler(async (event) => {
  const settings = await getSiteSettings()
  if (settings.miniProgram?.wechatLoginEnabled === false) {
    throw createError({ statusCode: 403, message: '微信登录已暂时关闭，请稍后再试' })
  }
  if (!isWechatMiniConfigured()) {
    throw createError({ statusCode: 503, message: '小程序微信登录尚未配置，请联系园主' })
  }

  const body = await readBody(event)
  const code = body?.code || getQuery(event)?.code
  const { openid } = await wechatMiniCode2Session(code)
  try {
    await ensureWechatUserColumns()
  } catch (err) {
    throw createError({ statusCode: 503, message: '数据库表结构升级失败，请检查数据库权限或执行 npm run db:migrate:wechat' })
  }
  const nickname = String(body?.nickname || '').slice(0, 40)
  const avatar = String(body?.avatar || '').slice(0, 500)

  let rows
  try {
    const res = await dbQuery(
      `select id, username, nickname, role, status, openid, wx_nickname, wx_avatar
         from sym_users where openid = $1`,
      [openid]
    )
    rows = res.rows
  } catch (err) {
    if (/openid|wx_nickname|wx_avatar/.test(String(err?.message || ''))) {
      throw createError({ statusCode: 503, message: '数据库未迁移，请先执行 npm run db:migrate:wechat' })
    }
    throw createError({ statusCode: 500, message: '查询用户失败，请稍后重试' })
  }
  let user = rows[0]
  let isNew = false

  if (user) {
    if (user.status !== 'active') {
      throw createError({ statusCode: 403, message: '账号已被禁用' })
    }
    // 同步小程序昵称/头像（有传入才更新）
    if (nickname || avatar) {
      await dbQuery(
        `update sym_users set wx_nickname = $1, wx_avatar = $2 where id = $3`,
        [nickname || user.wx_nickname || '', avatar || user.wx_avatar || '', user.id]
      ).catch(() => {})
    }
  } else {
    // 首次微信登录：创建普通用户账号，用户名随机且不可用于密码登录
    const username = 'wx_' + crypto.randomBytes(10).toString('hex')
    const passwordHash = hashPassword(crypto.randomBytes(24).toString('hex'))
    const { rows: inserted } = await dbQuery(
      `insert into sym_users (username, password_hash, nickname, role, openid, wx_nickname, wx_avatar)
       values ($1, $2, $3, 'user', $4, $5, $6)
       returning id, username, nickname, role, status, openid, wx_nickname, wx_avatar`,
      [username, passwordHash, nickname || '微信用户', openid, nickname, avatar]
    )
    user = inserted[0]
    isNew = true
  }

  const sid = await bindSessionToUser(event, user)
  return {
    ok: true,
    sid,
    isNew,
    user: {
      id: String(user.id),
      username: user.username,
      nickname: user.wx_nickname || user.nickname || '微信用户',
      avatar: user.wx_avatar || '',
      role: user.role,
      openid
    }
  }
})
