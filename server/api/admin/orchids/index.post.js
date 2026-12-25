/** 新建兰花 POST /api/admin/orchids */
export default defineEventHandler(async (event) => {
  requireStaff(event)
  await ensureContentFlags()
  const body = await readBody(event)
  const name = String(body?.name || '').trim()
  if (!name) throw createError({ statusCode: 400, message: '品种名称不能为空' })

  const status = body?.status === 'published' ? 'published' : 'draft'
  const publishedAt = status === 'published' ? body?.published_at || new Date().toISOString() : null
  const images = normalizeOrchidImages(body?.images)

  const { rows } = await dbQuery(
    `insert into sym_orchids
       (name, summary, content, cover, images, category_id, type_id, price, price_text, stock, is_recommended, status, published_at, updated_at)
     values ($1, $2, $3, $4, $5::jsonb, $6, $7, $8, $9, $10, $11, $12, $13, now())
     returning id`,
    [
      name,
      body?.summary || '',
      body?.content || '',
      body?.cover || images[0] || '',
      JSON.stringify(images),
      body?.category_id ? Number(body.category_id) : null,
      body?.type_id ? Number(body.type_id) : null,
      body?.price === '' || body?.price === null || body?.price === undefined
        ? null
        : Number(body.price),
      body?.price_text || '',
      Number(body?.stock) || 0,
      Boolean(body?.is_recommended),
      status,
      publishedAt
    ]
  )

  return { ok: true, orchid: await getOrchidDetail(rows[0].id) }
})
