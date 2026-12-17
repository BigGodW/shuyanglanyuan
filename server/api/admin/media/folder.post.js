/**
 * 新建素材文件夹
 * 七牛没有真实目录，这里用 `<prefix>/<name>/` 前缀 + 一个 .keep 占位对象表示，
 * 创建后可在七牛云控制台看到同名「目录」。
 * POST /api/admin/media/folder { prefix, name }
 */
export default defineEventHandler(async (event) => {
  requireStaff(event)

  if (!isQiniuConfigured()) {
    throw createError({ statusCode: 500, message: '七牛云未配置，请检查 .env' })
  }

  const body = await readBody(event)
  const prefix = normalizeMediaPrefix(body?.prefix || 'uploads/')
  const name = String(body?.name || '').trim()

  if (!name || name.length > 40 || /[\\/:*?"<>|]/.test(name) || name.startsWith('.')) {
    throw createError({ statusCode: 400, message: '文件夹名称不合法（1-40 字，不能含特殊字符）' })
  }

  const folderPrefix = `${prefix}${name}/`
  const existing = await listQiniuObjects(folderPrefix, { limit: 1 })
  if (existing.items?.length || existing.commonPrefixes?.length) {
    throw createError({ statusCode: 409, message: '该文件夹已存在' })
  }

  await uploadToQiniu(`${folderPrefix}.keep`, Buffer.from('shuyanglanyuan folder placeholder'))

  return { ok: true, prefix: folderPrefix, name }
})
