/** 更新兰花 PATCH /api/admin/orchids/:id */
export default defineEventHandler(async (event) => {
  requireStaff(event)
  await ensureContentFlags()
  const id = Number(getRouterParam(event, 'id'))
  const existing = await getOrchidDetail(id)
  if (!existing) throw createError({ statusCode: 404, message: '品种不存在' })

  const body = await readBody(event)
  const fields = []
  const params = []
  let idx = 1
  const set = (col, val) => {
    fields.push(`${col} = $${idx++}`)
    params.push(val)
  }

  if (body?.name !== undefined) {
    const name = String(body.name).trim()
    if (!name) throw createError({ statusCode: 400, message: '品种名称不能为空' })
    set('name', name)
  }
  if (body?.summary !== undefined) set('summary', body.summary || '')
  if (body?.content !== undefined) set('content', body.content || '')
  if (body?.category_id !== undefined) {
    set('category_id', body.category_id ? Number(body.category_id) : null)
  }
  if (body?.type_id !== undefined) set('type_id', body.type_id ? Number(body.type_id) : null)
  if (body?.price !== undefined) {
    set('price', body.price === '' || body.price === null ? null : Number(body.price))
  }
  if (body?.price_text !== undefined) set('price_text', body.price_text || '')
  if (body?.stock !== undefined) set('stock', Number(body.stock) || 0)
  if (body?.is_recommended !== undefined) set('is_recommended', Boolean(body.is_recommended))
  if (body?.images !== undefined) {
    const images = normalizeOrchidImages(body.images)
    set('images', JSON.stringify(images))
    // jsonb 参数需显式转换类型
    fields[fields.length - 1] = `images = $${idx - 1}::jsonb`
    if (body?.cover === undefined) set('cover', images[0] || '')
  }
  if (body?.cover !== undefined) set('cover', body.cover || '')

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
  await dbQuery(`update sym_orchids set ${fields.join(', ')} where id = $${idx}`, params)

  return { ok: true, orchid: await getOrchidDetail(id) }
})
