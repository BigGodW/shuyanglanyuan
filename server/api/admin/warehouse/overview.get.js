/** 仓库总览：统计、大棚与排位、品种下拉 GET /api/admin/warehouse/overview */
export default defineEventHandler(async (event) => {
  requireStaff(event)

  const [overview, greenhouses, orchids] = await Promise.all([
    getWarehouseOverview(),
    listGreenhouses(),
    dbQuery(
      `select id, name, stock, dead_stock, cover from sym_orchids order by name asc`
    )
  ])

  return {
    ok: true,
    overview: {
      ...overview,
      deadLogs: Number(overview.deadLogs ?? overview.deadlogs ?? 0),
      deadTotal: Number(overview.deadTotal ?? overview.deadtotal ?? 0)
    },
    greenhouses,
    orchids: orchids.rows.map((row) => ({
      id: String(row.id),
      name: row.name,
      stock: Number(row.stock) || 0,
      deadStock: Number(row.dead_stock) || 0,
      cover: row.cover || ''
    }))
  }
})
