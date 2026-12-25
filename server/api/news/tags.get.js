/** 公共标签云（含已发布文章数） GET /api/news/tags */
export default defineEventHandler(async () => {
  await ensureContentFlags()
  const { rows } = await dbQuery(`
    select t.id, t.name,
           (select count(*) from sym_news_tag_map tm
              join sym_news n on n.id = tm.news_id
             where tm.tag_id = t.id
               and n.status = 'published'
               and n.published_at is not null
               and n.is_hidden = false)::int as count
      from sym_news_tags t
     order by count desc, t.id asc
  `)
  return { ok: true, tags: rows }
})
