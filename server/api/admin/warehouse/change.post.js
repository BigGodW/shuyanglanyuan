/** 库存变更（入库/出库/死草/迁移）POST /api/admin/warehouse/change */
export default defineEventHandler(async (event) => {
  const user = requireStaff(event)
  const body = await readBody(event)
  const result = await changeOrchidStock({
    action: body?.action,
    orchidId: body?.orchidId,
    fromGreenhouseId: body?.fromGreenhouseId,
    fromRowId: body?.fromRowId,
    toGreenhouseId: body?.toGreenhouseId,
    toRowId: body?.toRowId,
    quantity: body?.quantity,
    note: body?.note,
    operator: user?.nickname || user?.username || ''
  })
  return { ok: true, ...result }
})
