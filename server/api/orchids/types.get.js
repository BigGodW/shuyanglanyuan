/** 公共兰花类型列表（含已发布品种数） GET /api/orchids/types */
export default defineEventHandler(async () => {
  return { ok: true, types: await listOrchidTypes() }
})
