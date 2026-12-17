/** 删除分类 DELETE /api/admin/news/categories/:id（被引用时 409） */
export default defineEventHandler(async (event) => {
  requireStaff(event)
  const id = Number(getRouterParam(event, 'id'))
  if (!id) throw createError({ statusCode: 400, message: '无效的 id' })

  const { rows: cnt } = await dbQuery(
    `select count(*)::int as n from sym_news where category_id = $1`,
    [id]
  )
  const n = cnt[0]?.n || 0
  if (n > 0) {
    throw createError({
      statusCode: 409,
      message: `该分类下有 ${n} 篇文章，无法删除（可先将文章移至其他分类）`
    })
  }

  const res = await dbQuery(`delete from sym_news_categories where id = $1`, [id])
  if (!res.rowCount) throw createError({ statusCode: 404, message: '分类不存在' })
  return { ok: true }
})
