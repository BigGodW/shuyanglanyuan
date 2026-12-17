/** 指定品种的可选出库/迁移来源库位 GET /api/admin/warehouse/locations?orchid= */
export default defineEventHandler(async (event) => {
  requireStaff(event)
  const query = getQuery(event)
  const locations = await listOrchidLocations(query.orchid)
  return { ok: true, orchidId: query.orchid ? String(query.orchid) : '', locations }
})
