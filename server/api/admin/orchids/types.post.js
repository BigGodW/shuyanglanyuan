/** 新建兰花类型 POST /api/admin/orchids/types */
export default defineEventHandler(async (event) => {
  requireStaff(event)
  const body = await readBody(event)
  return { ok: true, type: await createOrchidTaxonomy('type', body) }
})
