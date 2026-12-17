/**
 * 删除单个素材文件
 * 流程：存在性校验 → 引用校验（被引用则禁止删除）→ 删除七牛对象 → 清理 sym_media 记录
 * DELETE /api/admin/media { key }
 */
const ROOT_PREFIX = 'uploads/'

export default defineEventHandler(async (event) => {
  requireStaff(event)

  if (!isQiniuConfigured()) {
    throw createError({ statusCode: 500, message: '七牛云未配置，请检查 .env' })
  }

  const body = await readBody(event)
  const key = String(body?.key || '').trim()

  if (!key) {
    throw createError({ statusCode: 400, message: '缺少 key 参数' })
  }
  if (key.includes('..') || key.includes('\\')) {
    throw createError({ statusCode: 400, message: 'key 不合法' })
  }
  if (!key.startsWith(ROOT_PREFIX)) {
    throw createError({ statusCode: 400, message: '只能删除 uploads/ 下的文件' })
  }
  if (key.endsWith('/')) {
    throw createError({ statusCode: 400, message: '请指定文件而非目录' })
  }

  // 1. 存在性校验（以七牛为准；登记表可能缺漏）
  const stat = await statQiniuObject(key)
  if (!stat) {
    throw createError({ statusCode: 404, message: '文件不存在或已被删除' })
  }

  // 2. 引用校验：被业务引用则禁止删除
  const refs = await findMediaReferences(key)
  if (refs.length) {
    throw createError({
      statusCode: 409,
      message: `该文件被 ${refs.length} 处引用，无法删除`,
      data: { key, references: refs }
    })
  }

  // 3. 删除七牛对象
  await deleteQiniuObject(key)

  // 4. 同步清理登记表（可能不存在，忽略）
  let name = key.split('/').pop()
  const { rows } = await dbQuery(`select name from sym_media where key = $1`, [key])
  if (rows[0]?.name) name = rows[0].name
  await dbQuery(`delete from sym_media where key = $1`, [key])

  return { ok: true, key, name }
})
