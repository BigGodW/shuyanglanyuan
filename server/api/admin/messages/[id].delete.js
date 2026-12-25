/** 后台删除留言 DELETE /api/admin/messages/:id */
export default defineEventHandler(async (event) => {
  requireStaff(event)
  await ensureMessagesTable()
  const id = Number(getRouterParam(event, 'id'))
  const res = await dbQuery(`delete from sym_messages where id = $1`, [id])
  if (!res.rowCount) throw createError({ statusCode: 404, message: '留言不存在' })
  return { ok: true }
})
