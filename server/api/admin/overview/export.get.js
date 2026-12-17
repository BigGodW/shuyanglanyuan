/**
 * 访问记录导出：GET /api/admin/overview/export?range=today|7d|30d|all
 * 返回 UTF-8 BOM 的 CSV，便于 Excel 直接打开。
 */
export default defineEventHandler(async (event) => {
  requireStaff(event)

  const query = getQuery(event)
  const range = ['today', '7d', '30d', 'all'].includes(query.range) ? query.range : '7d'

  let where = ''
  const params = []
  if (range === 'today') {
    where = "where v.created_at >= date_trunc('day', now())"
  } else if (range === '7d') {
    where = "where v.created_at >= now() - interval '7 days'"
  } else if (range === '30d') {
    where = "where v.created_at >= now() - interval '30 days'"
  }

  const { rows } = await dbQuery(
    `select v.created_at,
            coalesce(u.role, v.role, 'guest') as role,
            u.username,
            u.nickname,
            v.path,
            v.ip,
            v.ua,
            v.device_type,
            v.client_type
       from sym_visits v
       left join sym_users u on u.id = v.user_id
       ${where}
      order by v.id desc
      limit 5000`,
    params
  )

  const locationMap = await lookupIpLocations(rows.map((row) => row.ip))

  const ROLE_LABELS = { admin: '管理员', editor: '编辑', user: '登录用户', guest: '游客' }
  const DEVICE_LABELS = { android: '安卓', ios: '苹果', desktop: '电脑' }
  const CLIENT_LABELS = { wechat: '微信', douyin: '抖音', web: '网页' }

  function csvCell(value) {
    const text = value == null ? '' : String(value)
    return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
  }

  const header = ['访问时间', '身份', '用户', '访问路径', 'IP 地址', '归属地', '设备', '客户端', 'User-Agent']
  const lines = [header.map(csvCell).join(',')]

  for (const row of rows) {
    const loc = locationMap[row.ip]
    lines.push(
      [
        row.created_at ? new Date(row.created_at).toLocaleString('zh-CN', { hour12: false }) : '',
        ROLE_LABELS[row.role] || row.role || '游客',
        row.nickname || row.username || '游客',
        row.path,
        row.ip,
        loc?.text || '',
        DEVICE_LABELS[row.device_type] || '电脑',
        CLIENT_LABELS[row.client_type] || '网页',
        row.ua
      ]
        .map(csvCell)
        .join(',')
    )
  }

  const csv = '\uFEFF' + lines.join('\r\n')
  const day = new Date().toISOString().slice(0, 10)

  setHeader(event, 'Content-Type', 'text/csv; charset=utf-8')
  setHeader(event, 'Content-Disposition', `attachment; filename="visits-${day}-${range}.csv"`)
  setHeader(event, 'Cache-Control', 'no-store')
  return csv
})
