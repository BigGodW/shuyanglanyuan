/** 公共分类列表（含已发布文章数） GET /api/news/categories */
export default defineEventHandler(async () => {
  await ensureContentFlags()
  const { rows } = await dbQuery(`
    select c.id, c.name, c.sort,
           (select count(*) from sym_news n
             where n.category_id = c.id
               and n.status = 'published'
               and n.published_at is not null
               and n.is_hidden = false)::int as count
      from sym_news_categories c
     order by c.sort asc, c.id asc
  `)
  return { ok: true, categories: rows }
})
