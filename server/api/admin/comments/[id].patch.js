/** 后台审核 / 隐藏评论 PATCH /api/admin/comments/:id */
export default defineEventHandler(async (event) => {
  requireStaff(event)
  await ensureCommentsTable()
  const id = Number(getRouterParam(event, 'id'))
  const body = await readBody(event)
  if (!['pending', 'approved', 'hidden'].includes(body?.status)) {
    throw createError({ statusCode: 400, message: '无效的评论状态' })
  }

  const { rows } = await dbQuery(
    `update sym_comments set status = $1 where id = $2 returning *`,
    [body.status, id]
  )
  if (!rows.length) throw createError({ statusCode: 404, message: '评论不存在' })
  return { ok: true, comment: rows[0] }
})
