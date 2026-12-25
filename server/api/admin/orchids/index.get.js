/** 后台兰花列表（含草稿） GET /api/admin/orchids */
export default defineEventHandler(async (event) => {
  requireStaff(event)
  const query = getQuery(event)
  return {
    ok: true,
    ...(await listOrchids({
      category: query.category,
      type: query.type,
      status: query.status,
      recommended: query.recommended,
      q: query.q,
      page: query.page,
      pageSize: query.pageSize
    }))
  }
})
