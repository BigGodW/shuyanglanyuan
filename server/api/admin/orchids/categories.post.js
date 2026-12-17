/** 新建兰花分类 POST /api/admin/orchids/categories */
export default defineEventHandler(async (event) => {
  requireStaff(event)
  const body = await readBody(event)
  return { ok: true, category: await createOrchidTaxonomy('category', body) }
})
