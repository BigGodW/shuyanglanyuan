/**
 * 素材引用检测：扫描业务表中是否引用了指定的七牛 key
 *
 * 引用可能以两种形式存储：
 *   1. 完整 URL：https://img.shuyanglanyuan.cn/<key>  （含 ?imageView2 缩略参数）
 *   2. 裸 key：<key>
 * 两者都包含 <key>，因此用「带边界的 key」正则统一匹配，避免
 * uploads/a.webp 误匹配到 uploads/ab.webp 这类前缀碰撞。
 *
 * 覆盖字段：
 *   - sym_news.cover      新闻封面
 *   - sym_news.content    新闻正文富文本（<img src=...>）
 *   - sym_orchids.cover / images / content  兰花封面 / 相册 / 正文
 *   - sym_site_settings.value  站点设置（jsonb，logo/banner 等）
 */

/** 构造 Postgres ERE 正则：key 前后必须是非路径字符（或行首行尾） */
function keyRegex(key) {
  const escaped = String(key).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return `(^|[^A-Za-z0-9._-])${escaped}($|[^A-Za-z0-9._/-])`
}

/**
 * 查询单个 key 的引用列表
 * @returns {Array<{table, field, id, label}>}
 */
export async function findMediaReferences(key) {
  if (!key) return []

  const re = keyRegex(key)
  const refs = []

  // 新闻：封面 + 正文（同时查出命中字段，避免一条新闻重复推两次之外的误判）
  const { rows: newsRows } = await dbQuery(
    `select id, title,
            (cover ~ $1)::boolean   as cover_ref,
            (content ~ $1)::boolean as content_ref
       from sym_news
      where cover ~ $1 or content ~ $1`,
    [re]
  )
  for (const r of newsRows) {
    const label = `新闻「${r.title || '#' + r.id}」`
    if (r.cover_ref) refs.push({ table: 'sym_news', field: 'cover', id: r.id, label: `${label}封面` })
    if (r.content_ref) refs.push({ table: 'sym_news', field: 'content', id: r.id, label: `${label}正文` })
  }

  // 兰花：封面 + 相册（jsonb）+ 正文，同一品种同一字段只记一次
  const { rows: orchidRows } = await dbQuery(
    `select id, name,
            (cover ~ $1)::boolean    as cover_ref,
            (images::text ~ $1)::boolean as images_ref,
            (content ~ $1)::boolean  as content_ref
       from sym_orchids
      where cover ~ $1 or images::text ~ $1 or content ~ $1`,
    [re]
  )
  for (const r of orchidRows) {
    const label = `兰花「${r.name || '#' + r.id}」`
    if (r.cover_ref) refs.push({ table: 'sym_orchids', field: 'cover', id: r.id, label: `${label}封面` })
    if (r.images_ref) refs.push({ table: 'sym_orchids', field: 'images', id: r.id, label: `${label}相册` })
    if (r.content_ref) refs.push({ table: 'sym_orchids', field: 'content', id: r.id, label: `${label}正文` })
  }

  // 站点设置：jsonb 整体转文本匹配
  const { rows: settingRows } = await dbQuery(
    `select key from sym_site_settings where value::text ~ $1`,
    [re]
  )
  for (const r of settingRows) {
    refs.push({ table: 'sym_site_settings', field: 'value', id: r.key, label: `站点设置「${r.key}」` })
  }

  return refs
}

/**
 * 批量查询多个 key 的引用，返回 { [key]: refs }
 * 用于文件夹删除前的整体引用校验
 */
export async function findMediaReferencesMap(keys) {
  const map = {}
  for (const key of keys || []) {
    const refs = await findMediaReferences(key)
    if (refs.length) map[key] = refs
  }
  return map
}

/**
 * 素材重命名后同步替换业务表中的旧 key。
 * 返回被修改的记录数，便于接口日志观察。
 */
export async function replaceMediaReferences(oldKey, newKey) {
  if (!oldKey || !newKey || oldKey === newKey) return 0

  const targets = [
    { table: 'sym_news', field: 'cover', jsonb: false },
    { table: 'sym_news', field: 'content', jsonb: false },
    { table: 'sym_orchids', field: 'cover', jsonb: false },
    { table: 'sym_orchids', field: 'images', jsonb: true },
    { table: 'sym_orchids', field: 'content', jsonb: false },
    { table: 'sym_site_settings', field: 'value', jsonb: true }
  ]

  let changed = 0
  for (const { table, field, jsonb } of targets) {
    const column = jsonb ? `${field}::text` : field
    const assignment = jsonb
      ? `${field} = replace(${column}, $1, $2)::jsonb`
      : `${field} = replace(${column}, $1, $2)`
    const { rowCount } = await dbQuery(
      `update ${table} set ${assignment} where position($1 in ${column}) > 0`,
      [oldKey, newKey]
    )
    changed += rowCount || 0
  }
  return changed
}
