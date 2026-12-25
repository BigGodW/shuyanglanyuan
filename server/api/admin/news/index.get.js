/** 后台资讯列表（含草稿） GET /api/admin/news?category=&tag=&status=&q=&page=&pageSize= */
export default defineEventHandler(async (event) => {
  requireStaff(event)
  const query = getQuery(event)
  const result = await listNews(
    {
      category: query.category,
      tag: query.tag,
      status: query.status,
      recommended: query.recommended,
      q: query.q,
      page: query.page,
      pageSize: query.pageSize
    },
    { publishedOnly: false }
  )
  return { ok: true, ...result }
})
