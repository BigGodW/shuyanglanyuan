/** 修改大棚名称 / 状态 PATCH /api/admin/warehouse/greenhouses/:id */
export default defineEventHandler(async (event) => {
  requireStaff(event)
  const id = Number(getRouterParam(event, 'id'))
  if (!id) throw createError({ statusCode: 400, message: '无效的 id' })

  const { rows: existing } = await dbQuery(`select id from sym_greenhouses where id = $1`, [id])
  if (!existing.length) throw createError({ statusCode: 404, message: '大棚不存在' })

  const body = await readBody(event)
  const fields = []
  const params = []
  let idx = 1

  if (body?.name !== undefined) {
    const name = String(body.name).trim()
    if (!name || name.length > 30 || /[\\/:*?"<>|]/.test(name)) {
      throw createError({ statusCode: 400, message: '大棚名称不合法（1-30 字）' })
    }
    const dup = await dbQuery(`select id from sym_greenhouses where name = $1 and id <> $2`, [name, id])
    if (dup.rows.length) throw createError({ statusCode: 409, message: '该大棚已存在' })
    fields.push(`name = $${idx++}`)
    params.push(name)
  }
  if (body?.status !== undefined) {
    const status = body.status === 'disabled' ? 'disabled' : 'active'
    fields.push(`status = $${idx++}`)
    params.push(status)
  }

  if (fields.length) {
    params.push(id)
    await dbQuery(`update sym_greenhouses set ${fields.join(', ')} where id = $${idx}`, params)
  }

  const { rows } = await dbQuery(
    `select id, name, code, sort, status from sym_greenhouses where id = $1`,
    [id]
  )
  return { ok: true, greenhouse: { ...rows[0], id: String(rows[0].id) } }
})
