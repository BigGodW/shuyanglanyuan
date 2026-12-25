/** 新建文章 POST /api/admin/news */
export default defineEventHandler(async (event) => {
  requireStaff(event)
  await ensureContentFlags()
  const body = await readBody(event)
  const title = String(body?.title || '').trim()
  if (!title) throw createError({ statusCode: 400, message: '标题不能为空' })

  const user = currentUser(event)
  const status = body?.status === 'published' ? 'published' : 'draft'
  const publishedAt =
    status === 'published' ? body?.published_at || new Date().toISOString() : null

  const { rows } = await dbQuery(
    `insert into sym_news
       (title, summary, content, cover, category_id, author, is_recommended, is_hidden, status, published_at, updated_at)
     values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, now())
     returning id`,
    [
      title,
      body?.summary || '',
      body?.content || '',
      body?.cover || '',
      body?.category_id ? Number(body.category_id) : null,
      body?.author || user?.nickname || user?.username || '',
      Boolean(body?.is_recommended),
      Boolean(body?.is_hidden),
      status,
      publishedAt
    ]
  )
  const id = rows[0].id
  await writeNewsTagMap(id, body?.tag_ids)

  return { ok: true, news: await getNewsDetail(id) }
})
