/** 后台兰花类型列表 GET /api/admin/orchids/types */
export default defineEventHandler(async (event) => {
  requireStaff(event)
  return { ok: true, types: await listAdminOrchidTaxonomy('type') }
})
