/** 后台留言列表（分页 + 状态/来源/关键词筛选）GET /api/admin/messages */
export default defineEventHandler(async (event) => {
  requireStaff(event)
  await ensureMessagesTable()
  const query = getQuery(event)

  const page = Math.max(1, parseInt(query.page, 10) || 1)
  const pageSize = Math.min(100, Math.max(1, parseInt(query.pageSize, 10) || 12))
  const offset = (page - 1) * pageSize

  const where = []
  const params = []
  let idx = 1

  if (query.status && ['new', 'read', 'replied'].includes(query.status)) {
    where.push(`status = $${idx++}`)
    params.push(query.status)
  }
  if (query.source && ['web', 'miniprogram'].includes(query.source)) {
    where.push(`source = $${idx++}`)
    params.push(query.source)
  }
  if (query.q) {
    where.push(`(name ilike $${idx} or phone ilike $${idx} or message ilike $${idx} or orchid_name ilike $${idx})`)
    params.push(`%${query.q}%`)
    idx++
  }
  const whereSql = where.length ? `where ${where.join(' and ')}` : ''

  const { rows: countRows } = await dbQuery(
    `select count(*)::int as total from sym_messages ${whereSql}`,
    params
  )
  const total = countRows[0]?.total || 0

  const { rows } = await dbQuery(
    `select id, name, phone, message, source, orchid_name, status, reply, replied_at, ip, created_at
       from sym_messages ${whereSql}
      order by created_at desc, id desc
      limit $${idx++} offset $${idx++}`,
    [...params, pageSize, offset]
  )

  return { ok: true, items: rows, total, page, pageSize }
})
