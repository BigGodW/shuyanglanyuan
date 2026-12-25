/** 公共资讯详情：浏览量 +1，返回正文 + 分类 + 标签 + 相关内容 GET /api/news/:id */
export default defineEventHandler(async (event) => {
  const id = Number(getRouterParam(event, 'id'))
  if (!id) throw createError({ statusCode: 400, message: '无效的 id' })

  const news = await getNewsDetail(id)
  if (!news || news.status !== 'published' || !news.published_at || news.is_hidden) {
    throw createError({ statusCode: 404, message: '文章不存在或未发布' })
  }

  // 浏览量 +1（近似统计，允许轻微并发误差）
  await dbQuery(`update sym_news set view_count = view_count + 1 where id = $1`, [id])

  const related = await getRelatedNews(news, 6)

  return { ok: true, news: { ...news, view_count: news.view_count + 1 }, related }
})
