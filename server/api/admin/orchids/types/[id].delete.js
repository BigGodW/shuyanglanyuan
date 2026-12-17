/** 删除兰花类型（被引用时 409） DELETE /api/admin/orchids/types/:id */
export default defineEventHandler(async (event) => {
  requireStaff(event)
  const id = Number(getRouterParam(event, 'id'))
  if (!id) throw createError({ statusCode: 400, message: '无效的 id' })
  await deleteOrchidTaxonomy('type', id)
  return { ok: true }
})
