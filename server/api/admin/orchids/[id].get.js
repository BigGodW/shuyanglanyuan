/** 后台兰花详情 GET /api/admin/orchids/:id */
export default defineEventHandler(async (event) => {
  requireStaff(event)
  const id = Number(getRouterParam(event, 'id'))
  if (!id) throw createError({ statusCode: 400, message: '无效的 id' })
  const orchid = await getOrchidDetail(id)
  if (!orchid) throw createError({ statusCode: 404, message: '品种不存在' })
  return { ok: true, orchid }
})
