/**
 * 删除素材文件夹
 * 七牛没有真实目录，删除即递归列出该前缀下所有对象（含子目录），
 * 批量从七牛云删除，并同步清理 sym_media 登记表。
 * DELETE /api/admin/media/folder { prefix }
 */
const ROOT_PREFIX = 'uploads/'

export default defineEventHandler(async (event) => {
  requireStaff(event)

  if (!isQiniuConfigured()) {
    throw createError({ statusCode: 500, message: '七牛云未配置，请检查 .env' })
  }

  const body = await readBody(event)
  const prefix = normalizeMediaPrefix(body?.prefix || '')

  if (!prefix) {
    throw createError({ statusCode: 400, message: '缺少 prefix 参数' })
  }
  if (!prefix.startsWith(ROOT_PREFIX)) {
    throw createError({ statusCode: 400, message: '只能删除 uploads/ 下的目录' })
  }
  if (prefix === ROOT_PREFIX) {
    throw createError({ statusCode: 400, message: '不能删除素材库根目录' })
  }

  // 递归列出该前缀下所有对象（delimiter 为空则不分层、返回全部）
  const keys = []
  let marker = ''
  do {
    const data = await listQiniuObjects(prefix, { delimiter: '', limit: 1000, marker })
    for (const item of data.items || []) keys.push(item.key)
    marker = data.marker || ''
  } while (marker)

  // 引用校验：目录内任一文件被业务引用则禁止整目录删除，避免绕过单文件保护
  const refMap = await findMediaReferencesMap(keys)
  const refKeys = Object.keys(refMap)
  if (refKeys.length) {
    throw createError({
      statusCode: 409,
      message: `目录内有 ${refKeys.length} 个文件被引用，无法删除`,
      data: { prefix, references: refMap }
    })
  }

  const bucket = getQiniuConfig().bucket

  // 七牛单次 batch 最多 1000 条，分批删除
  for (let i = 0; i < keys.length; i += 1000) {
    await batchDeleteQiniuObjects(bucket, keys.slice(i, i + 1000))
  }

  // 同步清理本地登记表
  let deletedDb = 0
  if (keys.length) {
    const res = await dbQuery(`delete from sym_media where key = any($1::text[])`, [keys])
    deletedDb = res.rowCount || 0
  }

  return { ok: true, prefix, deleted: keys.length, deletedDb }
})
