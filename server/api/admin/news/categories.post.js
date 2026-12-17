/** 新建分类 POST /api/admin/news/categories { name, sort } */
export default defineEventHandler(async (event) => {
  requireStaff(event)
  const body = await readBody(event)
  const name = String(body?.name || '').trim()
  if (!name) throw createError({ statusCode: 400, message: '分类名称不能为空' })
  if (name.length > 30) throw createError({ statusCode: 400, message: '分类名称不能超过 30 字' })

  const dup = await dbQuery(`select id from sym_news_categories where name = $1`, [name])
  if (dup.rows.length) throw createError({ statusCode: 409, message: '该分类已存在' })

  const sort = Number.isFinite(Number(body?.sort)) ? Number(body.sort) : 0
  const { rows } = await dbQuery(
    `insert into sym_news_categories (name, sort) values ($1, $2) returning id, name, sort`,
    [name, sort]
  )
  return { ok: true, category: rows[0] }
})
