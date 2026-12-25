/** 公共资讯列表（仅已发布） GET /api/news?category=&tag=&q=&page=&pageSize= */
export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const result = await listNews(
    {
      category: query.category,
      tag: query.tag,
      recommended: query.recommended,
      q: query.q,
      page: query.page,
      pageSize: query.pageSize
    },
    { publishedOnly: true }
  )
  return { ok: true, ...result }
})
