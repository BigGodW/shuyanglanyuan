/**
 * 新闻模块共享查询工具（自动导入，无需在路由中显式 import）
 */

const PAGE_SIZE_DEFAULT = 12
const PAGE_SIZE_MAX = 100

export function parsePagination(query) {
  const page = Math.max(1, parseInt(query?.page, 10) || 1)
  let pageSize = parseInt(query?.pageSize, 10) || PAGE_SIZE_DEFAULT
  pageSize = Math.min(PAGE_SIZE_MAX, Math.max(1, pageSize))
  return { page, pageSize, offset: (page - 1) * pageSize }
}

function mapRow(r) {
  // pg bigint 默认序列化为字符串；而 jsonb_agg 内的 id 是数字。
  // 这里统一为字符串，保证文章对象内 id 与分类/标签接口返回的 id 类型一致，前端可直接 === 比较。
  return {
    id: String(r.id),
    title: r.title,
    summary: r.summary,
    content: r.content,
    cover: r.cover,
    status: r.status,
    author: r.author,
    is_recommended: Boolean(r.is_recommended),
    is_hidden: Boolean(r.is_hidden),
    view_count: Number(r.view_count) || 0,
    category: r.category_id ? { id: String(r.category_id), name: r.category_name } : null,
    tags: (r.tags || []).map((t) => ({ id: String(t.id), name: t.name })),
    published_at: r.published_at,
    created_at: r.created_at,
    updated_at: r.updated_at
  }
}

/**
 * 列表查询
 * @param {Object} filters  { category, tag, status, q, page, pageSize }
 * @param {Object} opts     { publishedOnly }
 */
export async function listNews(filters = {}, opts = {}) {
  await ensureContentFlags()
  const { publishedOnly = false } = opts
  const { page, pageSize, offset } = parsePagination(filters)
  const where = []
  const params = []
  let idx = 1

  if (publishedOnly) {
    where.push(`n.status = $${idx++}`)
    params.push('published')
    where.push(`n.published_at is not null`)
    where.push(`n.is_hidden = false`)
  } else if (filters.status) {
    where.push(`n.status = $${idx++}`)
    params.push(filters.status)
  }
  if (filters.category) {
    where.push(`n.category_id = $${idx++}`)
    params.push(Number(filters.category))
  }
  if (filters.tag) {
    where.push(
      `exists (select 1 from sym_news_tag_map tm where tm.news_id = n.id and tm.tag_id = $${idx++})`
    )
    params.push(Number(filters.tag))
  }
  if (filters.recommended === '1' || filters.recommended === true) {
    where.push(`n.is_recommended = true`)
  }
  if (filters.q) {
    where.push(`(n.title ilike $${idx} or n.summary ilike $${idx})`)
    params.push(`%${filters.q}%`)
    idx++
  }
  const whereSql = where.length ? `where ${where.join(' and ')}` : ''

  const { rows: countRows } = await dbQuery(
    `select count(distinct n.id)::int as total from sym_news n ${whereSql}`,
    params
  )
  const total = countRows[0]?.total || 0

  const order = publishedOnly
    ? 'n.is_recommended desc, n.published_at desc nulls last, n.id desc'
    : 'n.updated_at desc, n.id desc'
  const listSql = `
    select n.id, n.title, n.summary, n.cover, n.status, n.author, n.view_count,
           n.is_recommended, n.is_hidden,
           n.published_at, n.created_at, n.updated_at, n.category_id,
           c.name as category_name,
           coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'name', t.name))
                      filter (where t.id is not null), '[]') as tags
      from sym_news n
      left join sym_news_categories c on c.id = n.category_id
      left join sym_news_tag_map tm on tm.news_id = n.id
      left join sym_news_tags t on t.id = tm.tag_id
      ${whereSql}
      group by n.id, c.name
      order by ${order}
      limit $${idx++} offset $${idx++}
  `
  const { rows } = await dbQuery(listSql, [...params, pageSize, offset])
  return { items: rows.map(mapRow), total, page, pageSize }
}

/** 单条详情（含分类、标签），不存在返回 null */
export async function getNewsDetail(id) {
  await ensureContentFlags()
  const { rows } = await dbQuery(
    `select n.id, n.title, n.summary, n.content, n.cover, n.status, n.author, n.view_count,
            n.is_recommended, n.is_hidden,
            n.published_at, n.created_at, n.updated_at, n.category_id,
            c.name as category_name,
            coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'name', t.name))
                       filter (where t.id is not null), '[]') as tags
       from sym_news n
       left join sym_news_categories c on c.id = n.category_id
       left join sym_news_tag_map tm on tm.news_id = n.id
       left join sym_news_tags t on t.id = tm.tag_id
      where n.id = $1
      group by n.id, c.name`,
    [id]
  )
  return rows[0] ? mapRow(rows[0]) : null
}

/**
 * 相关内容：同标签优先，其次同分类；返回 limit 条已发布文章
 */
export async function getRelatedNews(news, limit = 6) {
  if (!news) return []
  await ensureContentFlags()
  const categoryId = news.category?.id ?? null
  const { rows } = await dbQuery(
    `select n.id, n.title, n.summary, n.cover, n.published_at, c.name as category_name,
            (select count(*) from sym_news_tag_map tm
               join sym_news_tag_map tm2 on tm2.tag_id = tm.tag_id and tm2.news_id = $1
              where tm.news_id = n.id) as shared_tags,
            case when n.category_id is not null and n.category_id = $2 then 1 else 0 end as same_cat
       from sym_news n
       left join sym_news_categories c on c.id = n.category_id
      where n.id <> $1
        and n.status = 'published'
        and n.published_at is not null
        and n.is_hidden = false
        and (
          n.category_id = $2
          or exists (select 1 from sym_news_tag_map tm
                       join sym_news_tag_map tm2 on tm2.tag_id = tm.tag_id
                      where tm.news_id = n.id and tm2.news_id = $1)
        )
      order by shared_tags desc, same_cat desc, n.published_at desc
      limit $3`,
    [news.id, categoryId, limit]
  )
  return rows.map((r) => ({
    id: r.id,
    title: r.title,
    summary: r.summary,
    cover: r.cover,
    category: r.category_name ? { name: r.category_name } : null,
    published_at: r.published_at,
    shared_tags: Number(r.shared_tags) || 0
  }))
}

/** 覆写某篇文章的标签关联 */
export async function writeNewsTagMap(newsId, tagIds = []) {
  await dbQuery(`delete from sym_news_tag_map where news_id = $1`, [newsId])
  const ids = [...new Set((tagIds || []).map((t) => Number(t)).filter(Boolean))]
  for (const tagId of ids) {
    await dbQuery(
      `insert into sym_news_tag_map (news_id, tag_id) values ($1, $2) on conflict do nothing`,
      [newsId, tagId]
    )
  }
}
