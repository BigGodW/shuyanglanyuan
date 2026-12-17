/** 公共兰花列表（仅已发布） GET /api/orchids?category=&type=&q=&page=&pageSize= */
export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const result = await listOrchids(
    {
      category: query.category,
      type: query.type,
      q: query.q,
      page: query.page,
      pageSize: query.pageSize
    },
    { publishedOnly: true }
  )
  return { ok: true, ...result }
})
