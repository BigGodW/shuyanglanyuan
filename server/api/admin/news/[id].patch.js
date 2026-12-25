/** 更新文章 PATCH /api/admin/news/:id */
export default defineEventHandler(async (event) => {
  requireStaff(event)
  await ensureContentFlags()
  const id = Number(getRouterParam(event, 'id'))
  const existing = await getNewsDetail(id)
  if (!existing) throw createError({ statusCode: 404, message: '文章不存在' })

  const body = await readBody(event)
  const fields = []
  const params = []
  let idx = 1
  const set = (col, val) => {
    fields.push(`${col} = $${idx++}`)
    params.push(val)
  }

  if (body?.title !== undefined) {
    const t = String(body.title).trim()
    if (!t) throw createError({ statusCode: 400, message: '标题不能为空' })
    set('title', t)
  }
  if (body?.summary !== undefined) set('summary', body.summary || '')
  if (body?.content !== undefined) set('content', body.content || '')
  if (body?.cover !== undefined) set('cover', body.cover || '')
  if (body?.category_id !== undefined) {
    set('category_id', body.category_id ? Number(body.category_id) : null)
  }
  if (body?.author !== undefined) set('author', body.author || '')
  if (body?.is_recommended !== undefined) set('is_recommended', Boolean(body.is_recommended))
  if (body?.is_hidden !== undefined) set('is_hidden', Boolean(body.is_hidden))

  if (body?.status !== undefined) {
    const status = body.status === 'published' ? 'published' : 'draft'
    set('status', status)
    if (status === 'published') {
      set('published_at', body.published_at || existing.published_at || new Date().toISOString())
    } else {
      set('published_at', null)
    }
  } else if (body?.published_at !== undefined) {
    set('published_at', body.published_at || null)
  }

  set('updated_at', new Date().toISOString())
  params.push(id)
  await dbQuery(`update sym_news set ${fields.join(', ')} where id = $${idx}`, params)

  if (body?.tag_ids !== undefined) await writeNewsTagMap(id, body.tag_ids)

  return { ok: true, news: await getNewsDetail(id) }
})
