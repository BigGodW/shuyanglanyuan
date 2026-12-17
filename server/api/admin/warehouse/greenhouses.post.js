/** 新建大棚（自动创建 4 个排位）POST /api/admin/warehouse/greenhouses */
const ROWS_PER_GREENHOUSE = 4

export default defineEventHandler(async (event) => {
  requireStaff(event)
  const body = await readBody(event)
  const name = String(body?.name || '').trim()
  if (!name || name.length > 30 || /[\\/:*?"<>|]/.test(name)) {
    throw createError({ statusCode: 400, message: '大棚名称不合法（1-30 字）' })
  }

  const dup = await dbQuery(`select id from sym_greenhouses where name = $1`, [name])
  if (dup.rows.length) throw createError({ statusCode: 409, message: '该大棚已存在' })

  return withDbTransaction(async (client) => {
    const { rows: nextRows } = await client.query(
      `select coalesce(max(sort), 0) + 1 as sort from sym_greenhouses`
    )
    const sort = nextRows[0].sort
    const code = `GH${String(sort).padStart(2, '0')}`

    const { rows } = await client.query(
      `insert into sym_greenhouses (name, code, sort) values ($1, $2, $3) returning id, name, code, sort`,
      [name, code, sort]
    )
    const greenhouseId = rows[0].id

    const rowResult = []
    for (let i = 1; i <= ROWS_PER_GREENHOUSE; i++) {
      const r = await client.query(
        `insert into sym_greenhouse_rows (greenhouse_id, name, row_no, sort)
         values ($1, $2, $3, $3) returning id, name, row_no`,
        [greenhouseId, `第${i}排`, i]
      )
      rowResult.push(r.rows[0])
    }

    return {
      ok: true,
      greenhouse: { ...rows[0], id: String(rows[0].id), rows: rowResult.map((r) => ({ ...r, id: String(r.id) })) }
    }
  })
})
