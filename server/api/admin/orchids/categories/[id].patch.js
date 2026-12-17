/** 更新兰花分类 PATCH /api/admin/orchids/categories/:id */
export default defineEventHandler(async (event) => {
  requireStaff(event)
  const id = Number(getRouterParam(event, 'id'))
  if (!id) throw createError({ statusCode: 400, message: '无效的 id' })
  const body = await readBody(event)
  return { ok: true, category: await updateOrchidTaxonomy('category', id, body) }
})
