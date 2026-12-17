/** 删除兰花分类（被引用时 409） DELETE /api/admin/orchids/categories/:id */
export default defineEventHandler(async (event) => {
  requireStaff(event)
  const id = Number(getRouterParam(event, 'id'))
  if (!id) throw createError({ statusCode: 400, message: '无效的 id' })
  await deleteOrchidTaxonomy('category', id)
  return { ok: true }
})
