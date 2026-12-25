/**
 * 文章评论列表（仅已审核通过，按顶层评论分页）GET /api/news/:id/comments
 * query: page（默认 1）；每批条数由后台 comments.pageSize 决定
 * 返回两层结构：items 为本页顶层评论 + 各自 replies，hasMore 表示是否还有下一批
 */
export default defineEventHandler(async (event) => {
  await ensureCommentsTable()
  const newsId = Number(getRouterParam(event, 'id'))
  if (!newsId) throw createError({ statusCode: 400, message: '无效的文章 id' })

  const settings = await getSiteSettings()
  const configured = Math.round(Number(settings.comments?.pageSize))
  const pageSize = Number.isFinite(configured) ? Math.min(50, Math.max(1, configured)) : 5
  const query = getQuery(event)
  const page = Math.max(1, parseInt(query.page, 10) || 1)
  const offset = (page - 1) * pageSize

  const { rows: countRows } = await dbQuery(
    `select count(*)::int as total
       from sym_comments
      where news_id = $1 and status = 'approved' and parent_id is null`,
    [newsId]
  )
  const total = countRows[0]?.total || 0

  const { rows: topRows } = await dbQuery(
    `select c.id, c.news_id, c.parent_id, c.author, c.reply_to, c.content, c.status, c.source, c.created_at,
            u.wx_avatar as avatar
       from sym_comments c
       left join sym_users u on u.id = c.user_id
      where c.news_id = $1 and c.status = 'approved' and c.parent_id is null
      order by c.created_at asc, c.id asc
      limit $2 offset $3`,
    [newsId, pageSize, offset]
  )

  const topIds = topRows.map((r) => r.id)
  let replyRows = []
  if (topIds.length) {
    const res = await dbQuery(
      `select c.id, c.news_id, c.parent_id, c.author, c.reply_to, c.content, c.status, c.source, c.created_at,
              u.wx_avatar as avatar
         from sym_comments c
         left join sym_users u on u.id = c.user_id
        where c.parent_id = any($1::bigint[]) and c.status = 'approved'
        order by c.created_at asc, c.id asc`,
      [topIds]
    )
    replyRows = res.rows
  }

  const map = (r) => ({
    id: String(r.id),
    news_id: String(r.news_id),
    parent_id: r.parent_id ? String(r.parent_id) : null,
    author: r.author,
    avatar: r.avatar || '',
    reply_to: r.reply_to || '',
    content: r.content,
    source: r.source,
    created_at: r.created_at
  })

  const tops = topRows.map((r) => ({ ...map(r), replies: [] }))
  const byId = new Map(tops.map((t) => [t.id, t]))
  for (const r of replyRows) {
    const parent = byId.get(String(r.parent_id))
    if (parent) parent.replies.push(map(r))
    // 若父评论未审核通过/被隐藏，则子回复不展示
  }

  let ip = ''
  try {
    ip = String(getRequestIP(event, { xForwardedFor: true }) || '').slice(0, 64)
  } catch {}
  const anonymousName = await anonymousCommentAuthor(ip)

  return {
    ok: true,
    items: tops,
    total,
    page,
    pageSize,
    hasMore: offset + tops.length < total,
    anonymousName
  }
})
