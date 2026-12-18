/** 删除用户，仅管理员 DELETE /api/admin/users/:id */
export default defineEventHandler(async (event) => {
  const operator = requireAdmin(event)
  const id = String(getRouterParam(event, 'id') || '')

  if (!/^\d+$/.test(id)) {
    throw createError({ statusCode: 400, message: '用户 ID 不合法' })
  }
  if (String(operator.id) === id) {
    throw createError({ statusCode: 400, message: '不能删除自己的账号' })
  }

  const target = await dbQuery('select id, role, username from sym_users where id = $1', [id])
  if (!target.rowCount) {
    throw createError({ statusCode: 404, message: '用户不存在' })
  }

  // 保留至少一名管理员，避免把后台锁死
  if (target.rows[0].role === 'admin') {
    const admins = await dbQuery(`select count(*)::int as n from sym_users where role = 'admin' and status = 'active'`)
    if (admins.rows[0].n <= 1) {
      throw createError({ statusCode: 400, message: '不能删除最后一名管理员' })
    }
  }

  // sym_sessions.user_id 外键为 on delete set null，会话会自动转为游客
  await dbQuery('delete from sym_users where id = $1', [id])
  return { ok: true }
})
