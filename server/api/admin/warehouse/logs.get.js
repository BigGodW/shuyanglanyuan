/** 操作流水 GET /api/admin/warehouse/logs */
export default defineEventHandler(async (event) => {
  requireStaff(event)
  const query = getQuery(event)
  return {
    ok: true,
    ...(await listStockLogs({
      action: query.action,
      orchid: query.orchid,
      greenhouse: query.greenhouse,
      page: query.page,
      pageSize: query.pageSize
    }))
  }
})
