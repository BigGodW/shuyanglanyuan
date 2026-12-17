/** 后台分类列表（含各分类文章总数，含草稿） GET /api/admin/news/categories */
export default defineEventHandler(async (event) => {
  requireStaff(event)
  const { rows } = await dbQuery(`
    select c.id, c.name, c.sort, c.created_at,
           (select count(*) from sym_news n where n.category_id = c.id)::int as news_count
      from sym_news_categories c
     order by c.sort asc, c.id asc
  `)
  return { ok: true, categories: rows }
})
