/** 后台标签列表（含引用数，含草稿） GET /api/admin/news/tags */
export default defineEventHandler(async (event) => {
  requireStaff(event)
  const { rows } = await dbQuery(`
    select t.id, t.name, t.created_at,
           (select count(*) from sym_news_tag_map tm where tm.tag_id = t.id)::int as news_count
      from sym_news_tags t
     order by news_count desc, t.id asc
  `)
  return { ok: true, tags: rows }
})
