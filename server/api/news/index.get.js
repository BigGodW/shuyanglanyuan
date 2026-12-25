/** 公共资讯列表（仅已发布） GET /api/news?category=&tag=&q=&page=&pageSize= */
export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const settings = await getSiteSettings()
  const defaultPageSize = Math.min(50, Math.max(1, Math.round(Number(settings.news?.pageSize)) || 9))
  const result = await listNews(
    {
      category: query.category,
      tag: query.tag,
      recommended: query.recommended,
      q: query.q,
      page: query.page,
      pageSize: query.pageSize ?? defaultPageSize
    },
    { publishedOnly: true }
  )
  return { ok: true, ...result }
})
