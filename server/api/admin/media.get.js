/**
 * 素材目录浏览：以七牛空间为准，delimiter='/' 返回子目录与当前层文件
 * GET /api/admin/media?prefix=uploads/
 */
const IMAGE_RE = /\.(?:jpe?g|png|gif|webp|bmp|avif)$/i
const ROOT_PREFIX = 'uploads/'

function parentPrefix(prefix) {
  if (prefix === ROOT_PREFIX || prefix === '') return null
  const clean = normalizeMediaPrefix(prefix)
  const segments = clean.split('/').filter(Boolean)
  segments.pop()
  const parent = normalizeMediaPrefix(segments.join('/'))
  return parent === '' ? ROOT_PREFIX : parent
}

export default defineEventHandler(async (event) => {
  requireStaff(event)

  if (!isQiniuConfigured()) {
    throw createError({ statusCode: 500, message: '七牛云未配置，请检查 .env' })
  }

  const query = getQuery(event)
  const prefix = normalizeMediaPrefix(query.prefix || ROOT_PREFIX)
  const page = Math.max(1, parseInt(query.page, 10) || 1)
  const pageSize = Math.min(100, Math.max(1, parseInt(query.pageSize, 10) || 20))

  const data = await listAllQiniuObjects(prefix)

  const folders = [...new Set((data.commonPrefixes || []).map((item) => normalizeMediaPrefix(item)))]
    .filter((item) => item && item !== prefix)
    .map((item) => ({ name: item.slice(prefix.length).replace(/\/$/, ''), prefix: item }))

  const items = (data.items || []).filter((item) => !item.key.endsWith('/.keep'))

  let nameMap = new Map()
  if (items.length) {
    const { rows } = await dbQuery(
      `select key, name from sym_media where key = any($1::text[])`,
      [items.map((item) => item.key)]
    )
    nameMap = new Map(rows.map((row) => [row.key, row.name]))
  }

  const files = items
    .map((item) => {
      const isImage = IMAGE_RE.test(item.key)
      return {
        key: item.key,
        name: nameMap.get(item.key) || item.key.slice(prefix.length),
        size: Number(item.fsize) || 0,
        mime: item.mimeType || '',
        putTime: Number(item.putTime) || 0,
        isImage,
        url: qiniuPublicUrl(item.key),
        thumb: isImage ? qiniuThumbUrl(item.key) : null
      }
    })
    .sort((a, b) => b.putTime - a.putTime)

  folders.sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'))

  const total = files.length
  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  const pagedFiles = files.slice((page - 1) * pageSize, page * pageSize)

  return {
    ok: true,
    bucket: getQiniuConfig().bucket,
    prefix,
    parent: parentPrefix(prefix),
    folders,
    files: pagedFiles,
    total,
    page,
    pageSize,
    totalPages
  }
})
