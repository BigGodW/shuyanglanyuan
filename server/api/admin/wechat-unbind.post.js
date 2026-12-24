/** 管理员解除指定账号的微信绑定 POST /api/admin/wechat-unbind */
export default defineEventHandler(async (event) => {
  requireAdmin(event)
  await ensureWechatUserColumns()
  const body = await readBody(event)
  const id = String(body?.userId || '')

  if (!/^\d+$/.test(id)) {
    throw createError({ statusCode: 400, message: '用户 ID 不合法' })
  }

  const res = await dbQuery('update sym_users set openid = null where id = $1', [id])
  if (!res.rowCount) {
    throw createError({ statusCode: 404, message: '用户不存在' })
  }
  return { ok: true }
})
