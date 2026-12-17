/** 删除文章 DELETE /api/admin/news/:id（标签关联级联清除） */
export default defineEventHandler(async (event) => {
  requireStaff(event)
  const id = Number(getRouterParam(event, 'id'))
  const { rowCount } = await dbQuery(`delete from sym_news where id = $1`, [id])
  if (!rowCount) throw createError({ statusCode: 404, message: '文章不存在' })
  return { ok: true, id }
})
