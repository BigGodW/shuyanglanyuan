/** 后台文章详情 GET /api/admin/news/:id */
export default defineEventHandler(async (event) => {
  requireStaff(event)
  const id = Number(getRouterParam(event, 'id'))
  const news = await getNewsDetail(id)
  if (!news) throw createError({ statusCode: 404, message: '文章不存在' })
  return { ok: true, news }
})
