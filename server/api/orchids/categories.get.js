/** 公共兰花分类列表（含已发布品种数） GET /api/orchids/categories */
export default defineEventHandler(async () => {
  return { ok: true, categories: await listOrchidCategories() }
})
