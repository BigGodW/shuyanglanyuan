/**
 * 后台概览：实时在线、今日访问、内容统计、访客列表
 * GET /api/admin/overview
 */
export default defineEventHandler(async (event) => {
  requireStaff(event)
  await ensureMessagesTable()
  await ensureCommentsTable()

  const onlineWindow = `now() - interval '${ONLINE_WINDOW_MINUTES} minutes'`

  const [online, today, totals, sessions, visits, deviceStats, clientStats] = await Promise.all([
    dbQuery(
      `select coalesce(u.role, 'guest') as role, count(*)::int as count
         from sym_sessions s
         left join sym_users u on u.id = s.user_id
        where s.last_seen_at > ${onlineWindow}
          and (u.id is null or u.status = 'active')
        group by 1`
    ),
    dbQuery(
      `select count(*)::int as pv,
              count(distinct sid)::int as uv
         from sym_visits
        where created_at >= date_trunc('day', now())`
    ),
    dbQuery(
      `select
         (select count(*)::int from sym_users) as users,
         (select count(*)::int from sym_users where role = 'user') as members,
         (select count(*)::int from sym_media) as media,
         (select count(*)::int from sym_news) as news,
         (select count(*)::int from sym_messages where status = 'new') as new_messages,
         (select count(*)::int from sym_comments where status = 'pending') as pending_comments`
    ),
    dbQuery(
      `select s.sid,
              coalesce(u.role, 'guest') as role,
              u.username,
              u.nickname,
              s.ip,
              s.ua,
              s.device_type,
              s.client_type,
              s.last_path,
              s.pv,
              s.first_seen_at,
              s.last_seen_at,
              (s.last_seen_at > ${onlineWindow}) as is_online
         from sym_sessions s
         left join sym_users u on u.id = s.user_id
        where s.last_seen_at > now() - interval '30 minutes'
        order by s.last_seen_at desc
        limit 12`
    ),
    dbQuery(
      `select v.sid, v.role, v.path, v.ip, v.ua, v.device_type, v.client_type,
              v.created_at, u.username, u.nickname
         from sym_visits v
         left join sym_users u on u.id = v.user_id
        order by v.id desc
        limit 12`
    ),
    dbQuery(
      `select device_type as key, count(*)::int as count
         from sym_visits
        group by device_type
        order by count desc`
    ),
    dbQuery(
      `select client_type as key, count(*)::int as count
         from sym_visits
        group by client_type
        order by count desc`
    )
  ])

  const roleCount = Object.fromEntries(online.rows.map((row) => [row.role, row.count]))
  const sum = (...values) => values.reduce((total, value) => total + (value || 0), 0)

  // IP 定位：批量查询会话与最近访问的 IP（本地库优先 + 在线兜底，带缓存）
  const locationMap = await lookupIpLocations([
    ...sessions.rows.map((row) => row.ip),
    ...visits.rows.map((row) => row.ip)
  ])
  const withLocation = (row) => ({ ...row, location: locationMap[row.ip] || null })

  const DEVICE_LABELS = { android: '安卓', ios: '苹果', desktop: '电脑' }
  const CLIENT_LABELS = { wechat: '微信', douyin: '抖音', web: '网页' }
  const withLabels = (rows, labels) =>
    rows.map((row) => ({ ...row, label: labels[row.key] || row.key }))

  return {
    ok: true,
    online: {
      windowMinutes: ONLINE_WINDOW_MINUTES,
      total: sum(roleCount.guest, roleCount.user, roleCount.editor, roleCount.admin),
      guest: roleCount.guest || 0,
      user: roleCount.user || 0,
      editor: roleCount.editor || 0,
      admin: roleCount.admin || 0
    },
    today: { pv: today.rows[0].pv, uv: today.rows[0].uv },
    totals: totals.rows[0],
    audience: {
      devices: withLabels(deviceStats.rows, DEVICE_LABELS),
      clients: withLabels(clientStats.rows, CLIENT_LABELS)
    },
    sessions: sessions.rows.map((row) => ({
      ...withLocation(row),
      user_id: undefined,
      sid: String(row.sid).slice(0, 8)
    })),
    visits: visits.rows.map((row) => ({
      ...withLocation(row),
      sid: String(row.sid).slice(0, 8)
    }))
  }
})
