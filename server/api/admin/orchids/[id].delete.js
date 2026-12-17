/** 删除兰花 DELETE /api/admin/orchids/:id */
export default defineEventHandler(async (event) => {
  requireStaff(event)
  const id = Number(getRouterParam(event, 'id'))
  const { rowCount } = await dbQuery(`delete from sym_orchids where id = $1`, [id])
  if (!rowCount) throw createError({ statusCode: 404, message: '品种不存在' })
  return { ok: true, id }
})
