/** 后台删除评论（级联删除其回复）DELETE /api/admin/comments/:id */
export default defineEventHandler(async (event) => {
  requireStaff(event)
  await ensureCommentsTable()
  const id = Number(getRouterParam(event, 'id'))
  const res = await dbQuery(`delete from sym_comments where id = $1`, [id])
  if (!res.rowCount) throw createError({ statusCode: 404, message: '评论不存在' })
  return { ok: true }
})
