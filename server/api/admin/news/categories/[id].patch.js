/** 更新分类 PATCH /api/admin/news/categories/:id { name?, sort? } */
export default defineEventHandler(async (event) => {
  requireStaff(event)
  const id = Number(getRouterParam(event, 'id'))
  if (!id) throw createError({ statusCode: 400, message: '无效的 id' })

  const exists = await dbQuery(`select id from sym_news_categories where id = $1`, [id])
  if (!exists.rows.length) throw createError({ statusCode: 404, message: '分类不存在' })

  const body = await readBody(event)
  const fields = []
  const params = []
  let idx = 1

  if (body?.name !== undefined) {
    const name = String(body.name).trim()
    if (!name) throw createError({ statusCode: 400, message: '分类名称不能为空' })
    if (name.length > 30) throw createError({ statusCode: 400, message: '分类名称不能超过 30 字' })
    const dup = await dbQuery(
      `select id from sym_news_categories where name = $1 and id <> $2`,
      [name, id]
    )
    if (dup.rows.length) throw createError({ statusCode: 409, message: '该分类已存在' })
    fields.push(`name = $${idx++}`)
    params.push(name)
  }
  if (body?.sort !== undefined) {
    fields.push(`sort = $${idx++}`)
    params.push(Number(body.sort) || 0)
  }

  if (fields.length) {
    params.push(id)
    await dbQuery(
      `update sym_news_categories set ${fields.join(', ')} where id = $${idx}`,
      params
    )
  }

  const { rows } = await dbQuery(
    `select id, name, sort from sym_news_categories where id = $1`,
    [id]
  )
  return { ok: true, category: rows[0] }
})
