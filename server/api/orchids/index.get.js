/** 公共兰花列表（仅已发布） GET /api/orchids?category=&type=&q=&page=&pageSize= */
export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const result = await listOrchids(
    {
      category: query.category,
      type: query.type,
      recommended: query.recommended,
      q: query.q,
      page: query.page,
      pageSize: query.pageSize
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
