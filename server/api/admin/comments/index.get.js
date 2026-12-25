/** 后台评论列表（分页 + 状态/来源/关键词筛选）GET /api/admin/comments */
export default defineEventHandler(async (event) => {
  requireStaff(event)
  await ensureCommentsTable()
  const query = getQuery(event)

  const page = Math.max(1, parseInt(query.page, 10) || 1)
  const pageSize = Math.min(100, Math.max(1, parseInt(query.pageSize, 10) || 12))
  const offset = (page - 1) * pageSize

  const where = []
  const params = []
  let idx = 1

  if (query.status && ['pending', 'approved', 'hidden'].includes(query.status)) {
    where.push(`c.status = $${idx++}`)
    params.push(query.status)
  }
  if (query.source && ['web', 'miniprogram'].includes(query.source)) {
    where.push(`c.source = $${idx++}`)
    params.push(query.source)
  }
  if (query.news) {
    where.push(`c.news_id = $${idx++}`)
    params.push(Number(query.news))
  }
  if (query.q) {
    where.push(`(c.author ilike $${idx} or c.content ilike $${idx} or n.title ilike $${idx})`)
    params.push(`%${query.q}%`)
    idx++
  }
  const whereSql = where.length ? `where ${where.join(' and ')}` : ''

  const { rows: countRows } = await dbQuery(
    `select count(*)::int as total
       from sym_comments c
       left join sym_news n on n.id = c.news_id
       ${whereSql}`,
    params
  )
  const total = countRows[0]?.total || 0

  const { rows } = await dbQuery(
    `select c.id, c.news_id, c.parent_id, c.author, c.reply_to, c.content,
            c.status, c.source, c.ip, c.created_at,
            n.title as news_title
       from sym_comments c
       left join sym_news n on n.id = c.news_id
       ${whereSql}
      order by c.created_at desc, c.id desc
      limit $${idx++} offset $${idx++}`,
    [...params, pageSize, offset]
  )

  const settings = await getSiteSettings()
  const loadPageSize = Math.min(50, Math.max(1, Math.round(Number(settings.comments?.pageSize)) || 5))
  return {
    ok: true,
    items: rows,
    total,
    page,
    pageSize,
    reviewEnabled: settings.comments?.reviewEnabled !== false,
    loadPageSize
  }
})
