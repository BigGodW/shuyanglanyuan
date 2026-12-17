/** 公共兰花详情：浏览量 +1，返回分类/类型/多图 + 相似品种 GET /api/orchids/:id */
export default defineEventHandler(async (event) => {
  const id = Number(getRouterParam(event, 'id'))
  if (!id) throw createError({ statusCode: 400, message: '无效的 id' })

  const orchid = await getOrchidDetail(id)
  if (!orchid || orchid.status !== 'published' || !orchid.published_at) {
    throw createError({ statusCode: 404, message: '品种不存在或未发布' })
  }

  await dbQuery(`update sym_orchids set view_count = view_count + 1 where id = $1`, [id])

  const related = await getRelatedOrchids(orchid, 6)
  return { ok: true, orchid: { ...orchid, view_count: orchid.view_count + 1 }, related }
})
