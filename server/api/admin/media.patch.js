/**
 * 重命名素材文件：移动七牛对象并同步登记表与业务引用中的 key。
 * PATCH /api/admin/media { key, name }
 */
const ROOT_PREFIX = 'uploads/'

export default defineEventHandler(async (event) => {
  requireStaff(event)
  if (!isQiniuConfigured()) {
    throw createError({ statusCode: 500, message: '七牛云未配置，请检查 .env' })
  }

  const body = await readBody(event)
  const key = String(body?.key || '').trim()
  if (!key) throw createError({ statusCode: 400, message: '缺少 key 参数' })
  if (key.includes('..') || key.includes('\\')) {
    throw createError({ statusCode: 400, message: 'key 不合法' })
  }
  if (!key.startsWith(ROOT_PREFIX) || key.endsWith('/')) {
    throw createError({ statusCode: 400, message: '只能重命名 uploads/ 下的文件' })
  }

  const stat = await statQiniuObject(key)
  if (!stat) throw createError({ statusCode: 404, message: '文件不存在或已被删除' })

  const oldName = key.split('/').pop() || ''
  const extMatch = oldName.match(/\.[^.]+$/)
  const ext = extMatch ? extMatch[0] : ''
  const inputName = String(body?.name || '').trim()
  if (!inputName || inputName.length > 100 || /[\\/:*?"<>|]/.test(inputName) || inputName.startsWith('.')) {
    throw createError({ statusCode: 400, message: '文件名称不合法（1-100 字，不能含特殊字符）' })
  }

  // 保持原扩展名，保证 mime / 预览方式不变
  const baseName = inputName.replace(/\.[^.]+$/, '')
  const name = ext ? `${baseName}${ext}` : baseName
  const parent = key.slice(0, key.lastIndexOf('/') + 1)
  const newKey = `${parent}${name}`
  if (newKey === key) return { ok: true, key, name, changed: 0 }

  const exists = await statQiniuObject(newKey)
  if (exists) throw createError({ statusCode: 409, message: '同名文件已存在' })

  await batchMoveQiniuObjects(getQiniuConfig().bucket, [[key, newKey]])

  const url = qiniuPublicUrl(newKey)
  const size = Number(stat.fsize) || 0
  const mime = String(stat.mimeType || '').slice(0, 100)

  await dbQuery(`delete from sym_media where key = $1`, [key])
  await dbQuery(
    `insert into sym_media (key, url, name, size, mime)
     values ($1, $2, $3, $4, $5)
     on conflict (key) do update
        set url = excluded.url, name = excluded.name, size = excluded.size, mime = excluded.mime`,
    [newKey, url, name, size, mime]
  )

  const references = await replaceMediaReferences(key, newKey)

  return { ok: true, key: newKey, name, references }
})
