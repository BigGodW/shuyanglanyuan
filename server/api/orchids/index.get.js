/** 公共兰花列表（仅已发布） GET /api/orchids?category=&type=&q=&page=&pageSize= */
export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const settings = await getSiteSettings()
  const defaultPageSize = Math.min(50, Math.max(1, Math.round(Number(settings.products?.pageSize)) || 12))
  const result = await listOrchids(
    {
      category: query.category,
      type: query.type,
      recommended: query.recommended,
      q: query.q,
      page: query.page,
      pageSize: query.pageSize ?? defaultPageSize
    },
    { publishedOnly: true }
  )
  const user = currentUser(event)
  const canViewStock = !!(user && STAFF_ROLES.includes(user.role))
  return {
    ok: true,
    ...result,
    items: canViewStock ? result.items : result.items.map(stripOrchidStock)
  }
})
