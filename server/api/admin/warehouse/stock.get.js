/** 库存明细 GET /api/admin/warehouse/stock */
export default defineEventHandler(async (event) => {
  requireStaff(event)
  const query = getQuery(event)
  return {
    ok: true,
    ...(await listOrchidStock({
      orchid: query.orchid,
      greenhouse: query.greenhouse,
      row: query.row,
      q: query.q,
      page: query.page,
      pageSize: query.pageSize
    }))
  }
})
