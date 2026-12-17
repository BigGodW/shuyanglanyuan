/** 直传完成后登记素材（保存原始文件名，便于素材库展示）POST /api/admin/media */
export default defineEventHandler(async (event) => {
  requireStaff(event)

  const body = await readBody(event)
  const key = String(body?.key || '')

  if (!key || key.includes('..')) {
    throw createError({ statusCode: 400, message: '缺少合法的 key' })
  }

  const url = qiniuPublicUrl(key)
  const name = String(body?.name || key.split('/').pop())
  const size = Number(body?.size) || 0
  const mime = String(body?.mime || '').slice(0, 100)

  const { rows } = await dbQuery(
    `insert into sym_media (key, url, name, size, mime)
     values ($1, $2, $3, $4, $5)
     on conflict (key) do update
        set name = excluded.name, size = excluded.size, mime = excluded.mime
     returning id, key, url, name, size, mime, created_at`,
    [key, url, name, size, mime]
  )

  return { ok: true, item: rows[0] }
})
