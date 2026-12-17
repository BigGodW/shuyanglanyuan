/**
 * 重命名素材文件夹：七牛没有真实目录，需把该前缀下所有对象移动到新前缀。
 * PATCH /api/admin/media/folder { prefix, name }
 */
const ROOT_PREFIX = 'uploads/'

function parentOf(prefix) {
  const segments = prefix.split('/').filter(Boolean)
  segments.pop()
  return segments.length ? `${segments.join('/')}/` : ROOT_PREFIX
}

function validateName(name) {
  const value = String(name || '').trim()
  if (!value || value.length > 40 || /[\\/:*?"<>|]/.test(value) || value.startsWith('.')) {
    throw createError({ statusCode: 400, message: '文件夹名称不合法（1-40 字，不能含特殊字符）' })
  }
  return value
}

export default defineEventHandler(async (event) => {
  requireStaff(event)
  if (!isQiniuConfigured()) {
    throw createError({ statusCode: 500, message: '七牛云未配置，请检查 .env' })
  }

  const body = await readBody(event)
  const oldPrefix = normalizeMediaPrefix(body?.prefix || '')
  const newName = validateName(body?.name)

  if (!oldPrefix || oldPrefix === ROOT_PREFIX) {
    throw createError({ statusCode: 400, message: '不能重命名素材库根目录' })
  }

  const newPrefix = `${parentOf(oldPrefix)}${newName}/`
  if (newPrefix === oldPrefix) return { ok: true, prefix: oldPrefix, name: newName, moved: 0 }

  // 目标目录不能已存在
  const exists = await listQiniuObjects(newPrefix, { limit: 1 })
  if (exists.items?.length || exists.commonPrefixes?.length) {
    throw createError({ statusCode: 409, message: '目标文件夹已存在' })
  }

  // 递归取出旧目录下全部对象（含 .keep 与子目录文件）
  const { items } = await listAllQiniuObjects(oldPrefix, { delimiter: '' })
  const keys = items.map((item) => item.key).filter(Boolean)
  if (!keys.length) {
    throw createError({ statusCode: 404, message: '该文件夹为空或不存在' })
  }

  // 被业务引用的文件不能通过重命名绕过保护
  const refMap = await findMediaReferencesMap(keys)
  if (Object.keys(refMap).length) {
    throw createError({
      statusCode: 409,
      message: `文件夹内有 ${Object.keys(refMap).length} 个文件被引用，无法重命名`,
      data: { references: refMap }
    })
  }

  const bucket = getQiniuConfig().bucket
  const pairs = keys.map((key) => [key, `${newPrefix}${key.slice(oldPrefix.length)}`])

  for (let i = 0; i < pairs.length; i += 1000) {
    await batchMoveQiniuObjects(bucket, pairs.slice(i, i + 1000))
  }

  // 同步更新登记表 key / url / name（分批避免参数过多）
  for (let i = 0; i < pairs.length; i += 400) {
    const chunk = pairs.slice(i, i + 400)
    const values = []
    const params = []
    chunk.forEach(([oldKey, newKey], index) => {
      const base = index * 5
      values.push(`($${base + 1}, $${base + 2}, $${base + 3}, $${base + 4}, $${base + 5})`)
      params.push(
        oldKey,
        newKey,
        qiniuPublicUrl(newKey),
        oldKey.split('/').pop() || '',
        newKey.split('/').pop() || ''
      )
    })
    await dbQuery(
      `update sym_media m
          set key = v.new_key, url = v.new_url,
              name = case when m.name = v.old_name then v.new_name else m.name end
         from (values ${values.join(', ')}) as v(old_key, new_key, new_url, old_name, new_name)
        where m.key = v.old_key`,
      params
    )
  }

  return { ok: true, prefix: newPrefix, name: newName, moved: pairs.length }
})
