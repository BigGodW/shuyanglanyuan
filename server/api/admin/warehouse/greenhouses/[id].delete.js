/** 删除大棚 DELETE /api/admin/warehouse/greenhouses/:id（有库存时禁止） */
export default defineEventHandler(async (event) => {
  requireStaff(event)
  const id = Number(getRouterParam(event, 'id'))
  if (!id) throw createError({ statusCode: 400, message: '无效的 id' })

  const { rows: stockRows } = await dbQuery(
    `select count(*)::int as n from sym_orchid_stock where greenhouse_id = $1`,
    [id]
  )
  if (stockRows[0]?.n) {
    throw createError({ statusCode: 409, message: `该大棚仍有 ${stockRows[0].n} 个库存库位，请先迁出` })
  }

  const res = await dbQuery(`delete from sym_greenhouses where id = $1`, [id])
  if (!res.rowCount) throw createError({ statusCode: 404, message: '大棚不存在' })
  return { ok: true, id }
})
