/** 新建标签 POST /api/admin/news/tags { name } */
export default defineEventHandler(async (event) => {
  requireStaff(event)
  const body = await readBody(event)
  const name = String(body?.name || '').trim()
  if (!name) throw createError({ statusCode: 400, message: '标签名称不能为空' })
  if (name.length > 20) throw createError({ statusCode: 400, message: '标签名称不能超过 20 字' })

  const dup = await dbQuery(`select id from sym_news_tags where name = $1`, [name])
  if (dup.rows.length) {
    return { ok: true, tag: { id: dup.rows[0].id, name }, existed: true }
  }

  const { rows } = await dbQuery(
    `insert into sym_news_tags (name) values ($1) returning id, name`,
    [name]
  )
  return { ok: true, tag: rows[0] }
})
