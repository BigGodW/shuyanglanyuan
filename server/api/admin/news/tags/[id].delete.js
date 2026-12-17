/** 删除标签 DELETE /api/admin/news/tags/:id（被引用时 409） */
export default defineEventHandler(async (event) => {
  requireStaff(event)
  const id = Number(getRouterParam(event, 'id'))
  if (!id) throw createError({ statusCode: 400, message: '无效的 id' })

  const { rows: cnt } = await dbQuery(
    `select count(*)::int as n from sym_news_tag_map where tag_id = $1`,
    [id]
  )
  const n = cnt[0]?.n || 0
  if (n > 0) {
    throw createError({
      statusCode: 409,
      message: `该标签被 ${n} 篇文章使用，无法删除`
    })
  }

  const res = await dbQuery(`delete from sym_news_tags where id = $1`, [id])
  if (!res.rowCount) throw createError({ statusCode: 404, message: '标签不存在' })
  return { ok: true }
})
