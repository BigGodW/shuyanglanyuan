/**
 * 兰花模块共享查询工具（自动导入，无需在路由中显式 import）
 */

const PAGE_SIZE_DEFAULT = 12
const PAGE_SIZE_MAX = 100
const MAX_IMAGES = 12

export function parseOrchidPagination(query) {
  const page = Math.max(1, parseInt(query?.page, 10) || 1)
  let pageSize = parseInt(query?.pageSize, 10) || PAGE_SIZE_DEFAULT
  pageSize = Math.min(PAGE_SIZE_MAX, Math.max(1, pageSize))
  return { page, pageSize, offset: (page - 1) * pageSize }
}

export function normalizeOrchidImages(value) {
  if (Array.isArray(value)) {
    return value
      .map((x) => (typeof x === 'string' ? x : x?.url || ''))
      .filter((x) => x)
      .slice(0, MAX_IMAGES)
  }
  if (!value || typeof value !== 'object') return []
  const arr = Array.isArray(value.images) ? value.images : Array.isArray(value.url) ? value.url : []
  return arr
    .map((x) => (typeof x === 'string' ? x : x?.url || ''))
    .filter((x) => x)
    .slice(0, MAX_IMAGES)
}

/** 统一为字符串 id / 数字价格，供前后端一致使用 */
function mapRow(r) {
  const cover = r.cover || normalizeOrchidImages(r.images)[0] || ''
  return {
    id: String(r.id),
    name: r.name,
    summary: r.summary,
    content: r.content,
    cover,
    images: normalizeOrchidImages(r.images),
    category: r.category_id ? { id: String(r.category_id), name: r.category_name } : null,
    type: r.type_id ? { id: String(r.type_id), name: r.type_name } : null,
    price: r.price === null || r.price === undefined ? null : Number(r.price),
    price_text: r.price_text || '',
    stock: Number(r.stock) || 0,
    is_recommended: Boolean(r.is_recommended),
    status: r.status,
    view_count: Number(r.view_count) || 0,
    published_at: r.published_at,
    created_at: r.created_at,
    updated_at: r.updated_at
  }
}

const SELECT_FIELDS = `
  o.id, o.name, o.summary, o.content, o.cover, o.images, o.category_id, o.type_id,
  o.price, o.price_text, o.stock, o.is_recommended, o.status, o.view_count,
  o.published_at, o.created_at, o.updated_at,
  c.name as category_name, t.name as type_name
`

const FROM_SQL = `
  from sym_orchids o
  left join sym_orchid_categories c on c.id = o.category_id
  left join sym_orchid_types t on t.id = o.type_id
`

/**
 * 列表查询
 * @param {Object} filters { category, type, status, q, page, pageSize }
 * @param {Object} opts    { publishedOnly }
 */
export async function listOrchids(filters = {}, opts = {}) {
  await ensureContentFlags()
  const { publishedOnly = false } = opts
  const { page, pageSize, offset } = parseOrchidPagination(filters)
  const where = []
  const params = []
  let idx = 1

  if (publishedOnly) {
    where.push(`o.status = $${idx++}`)
    params.push('published')
    where.push(`o.published_at is not null`)
  } else if (filters.status) {
    where.push(`o.status = $${idx++}`)
    params.push(filters.status)
  }
  if (filters.category) {
    where.push(`o.category_id = $${idx++}`)
    params.push(Number(filters.category))
  }
  if (filters.type) {
    where.push(`o.type_id = $${idx++}`)
    params.push(Number(filters.type))
  }
  if (filters.recommended === '1' || filters.recommended === true) {
    where.push(`o.is_recommended = true`)
  }
  if (filters.q) {
    where.push(`(o.name ilike $${idx} or o.summary ilike $${idx})`)
    params.push(`%${filters.q}%`)
    idx++
  }
  const whereSql = where.length ? `where ${where.join(' and ')}` : ''

  const { rows: countRows } = await dbQuery(
    `select count(*)::int as total ${FROM_SQL} ${whereSql}`,
    params
  )
  const total = countRows[0]?.total || 0

  const order = publishedOnly
    ? 'o.is_recommended desc, o.published_at desc nulls last, o.id desc'
    : 'o.updated_at desc, o.id desc'
  const { rows } = await dbQuery(
    `select ${SELECT_FIELDS} ${FROM_SQL} ${whereSql} order by ${order} limit $${idx++} offset $${idx++}`,
    [...params, pageSize, offset]
  )
  return { items: rows.map(mapRow), total, page, pageSize }
}

/** 单条详情（含分类、类型），不存在返回 null */
export async function getOrchidDetail(id) {
  await ensureContentFlags()
  const { rows } = await dbQuery(
    `select ${SELECT_FIELDS} ${FROM_SQL} where o.id = $1`,
    [id]
  )
  return rows[0] ? mapRow(rows[0]) : null
}

/** 公共接口：剥离库存字段，仅向后台人员返回库存信息 */
export function stripOrchidStock(orchid) {
  if (!orchid) return orchid
  const { stock, ...rest } = orchid
  return rest
}

/** 相似品种：同分类或同类型优先，返回 limit 条已发布兰花 */
export async function getRelatedOrchids(orchid, limit = 6) {
  if (!orchid) return []
  await ensureContentFlags()
  const categoryId = orchid.category?.id ?? null
  const typeId = orchid.type?.id ?? null
  const { rows } = await dbQuery(
    `select ${SELECT_FIELDS},
            (case when o.category_id = $1 then 1 else 0 end +
             case when o.type_id = $2 then 1 else 0 end) as affinity
       ${FROM_SQL}
      where o.id <> $3
        and o.status = 'published'
        and o.published_at is not null
        and (o.category_id = $1 or o.type_id = $2)
      order by affinity desc, o.published_at desc nulls last, o.id desc
      limit $4`,
    [categoryId, typeId, orchid.id, limit]
  )
  return rows.map(mapRow)
}

/** 公共分类列表（含已发布兰花数） */
export async function listOrchidCategories() {
  const { rows } = await dbQuery(`
    select c.id, c.name, c.sort,
           (select count(*) from sym_orchids o
             where o.category_id = c.id
               and o.status = 'published'
               and o.published_at is not null)::int as count
      from sym_orchid_categories c
     order by c.sort asc, c.id asc
  `)
  return rows
}

/** 公共类型列表（含已发布兰花数） */
export async function listOrchidTypes() {
  const { rows } = await dbQuery(`
    select t.id, t.name, t.sort,
           (select count(*) from sym_orchids o
             where o.type_id = t.id
               and o.status = 'published'
               and o.published_at is not null)::int as count
      from sym_orchid_types t
     order by t.sort asc, t.id asc
  `)
  return rows
}

// ---- 后台分类 / 类型管理（kind: 'category' | 'type'） ----

const TAXONOMY = {
  category: { table: 'sym_orchid_categories', column: 'category_id', label: '分类' },
  type: { table: 'sym_orchid_types', column: 'type_id', label: '类型' }
}

function taxonomy(kind) {
  const t = TAXONOMY[kind]
  if (!t) throw createError({ statusCode: 400, message: '无效的类别参数' })
  return t
}

/** 后台分类/类型列表（含全部品种数） */
export async function listAdminOrchidTaxonomy(kind) {
  const t = taxonomy(kind)
  const { rows } = await dbQuery(`
    select x.id, x.name, x.sort, x.created_at,
           (select count(*) from sym_orchids o where o.${t.column} = x.id)::int as orchid_count
      from ${t.table} x
     order by x.sort asc, x.id asc
  `)
  return rows
}

/** 新建分类/类型 */
export async function createOrchidTaxonomy(kind, body) {
  const t = taxonomy(kind)
  const name = String(body?.name || '').trim()
  if (!name) throw createError({ statusCode: 400, message: `${t.label}名称不能为空` })
  if (name.length > 30) throw createError({ statusCode: 400, message: `${t.label}名称不能超过 30 字` })

  const dup = await dbQuery(`select id from ${t.table} where name = $1`, [name])
  if (dup.rows.length) throw createError({ statusCode: 409, message: `该${t.label}已存在` })

  const sort = Number.isFinite(Number(body?.sort)) ? Number(body.sort) : 0
  const { rows } = await dbQuery(
    `insert into ${t.table} (name, sort) values ($1, $2) returning id, name, sort`,
    [name, sort]
  )
  return rows[0]
}

/** 更新分类/类型 */
export async function updateOrchidTaxonomy(kind, id, body) {
  const t = taxonomy(kind)
  const exists = await dbQuery(`select id from ${t.table} where id = $1`, [id])
  if (!exists.rows.length) throw createError({ statusCode: 404, message: `${t.label}不存在` })

  const fields = []
  const params = []
  let idx = 1
  if (body?.name !== undefined) {
    const name = String(body.name).trim()
    if (!name) throw createError({ statusCode: 400, message: `${t.label}名称不能为空` })
    if (name.length > 30) throw createError({ statusCode: 400, message: `${t.label}名称不能超过 30 字` })
    const dup = await dbQuery(`select id from ${t.table} where name = $1 and id <> $2`, [name, id])
    if (dup.rows.length) throw createError({ statusCode: 409, message: `该${t.label}已存在` })
    fields.push(`name = $${idx++}`)
    params.push(name)
  }
  if (body?.sort !== undefined) {
    fields.push(`sort = $${idx++}`)
    params.push(Number(body.sort) || 0)
  }
  if (fields.length) {
    params.push(id)
    await dbQuery(`update ${t.table} set ${fields.join(', ')} where id = $${idx}`, params)
  }
  const { rows } = await dbQuery(`select id, name, sort from ${t.table} where id = $1`, [id])
  return rows[0]
}

/** 删除分类/类型（被引用时抛 409） */
export async function deleteOrchidTaxonomy(kind, id) {
  const t = taxonomy(kind)
  const { rows: cnt } = await dbQuery(
    `select count(*)::int as n from sym_orchids where ${t.column} = $1`,
    [id]
  )
  const n = cnt[0]?.n || 0
  if (n > 0) {
    throw createError({
      statusCode: 409,
      message: `该${t.label}下有 ${n} 个品种，无法删除（可先将品种移至其他${t.label}）`
    })
  }
  const res = await dbQuery(`delete from ${t.table} where id = $1`, [id])
  if (!res.rowCount) throw createError({ statusCode: 404, message: `${t.label}不存在` })
}
