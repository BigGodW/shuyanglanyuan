/** 后台兰花分类列表 GET /api/admin/orchids/categories */
export default defineEventHandler(async (event) => {
  requireStaff(event)
  return { ok: true, categories: await listAdminOrchidTaxonomy('category') }
})
