/** 更新兰花类型 PATCH /api/admin/orchids/types/:id */
export default defineEventHandler(async (event) => {
  requireStaff(event)
  const id = Number(getRouterParam(event, 'id'))
  if (!id) throw createError({ statusCode: 400, message: '无效的 id' })
  const body = await readBody(event)
  return { ok: true, type: await updateOrchidTaxonomy('type', id, body) }
})
