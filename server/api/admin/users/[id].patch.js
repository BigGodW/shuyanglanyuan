/** 修改用户（角色 / 状态 / 昵称 / 重置密码），仅管理员 */
export default defineEventHandler(async (event) => {
  const operator = requireAdmin(event)
  const id = String(getRouterParam(event, 'id') || '')
  const body = await readBody(event)

  if (!/^\d+$/.test(id)) {
    throw createError({ statusCode: 400, message: '用户 ID 不合法' })
  }

  const patches = []
  const values = []
  let index = 1

  if (body?.nickname !== undefined) {
    patches.push(`nickname = $${index++}`)
    values.push(String(body.nickname).trim() || '未命名')
  }

  if (body?.role !== undefined) {
    const role = String(body.role)
    if (!['admin', 'editor', 'user'].includes(role)) {
      throw createError({ statusCode: 400, message: '角色不合法' })
    }
    if (String(operator.id) === id && role !== 'admin') {
      throw createError({ statusCode: 400, message: '不能降低自己的权限' })
    }
    patches.push(`role = $${index++}`)
    values.push(role)
  }

  if (body?.status !== undefined) {
    const status = String(body.status)
    if (!['active', 'disabled'].includes(status)) {
      throw createError({ statusCode: 400, message: '状态不合法' })
    }
    if (String(operator.id) === id && status === 'disabled') {
      throw createError({ statusCode: 400, message: '不能禁用自己的账号' })
    }
    patches.push(`status = $${index++}`)
    values.push(status)
    if (status === 'disabled') {
      // 立即踢下线
      await dbQuery(`update sym_sessions set user_id = null, role = 'guest' where user_id = $1`, [id])
    }
  }

  if (body?.password !== undefined && body?.password !== '') {
    const password = String(body.password)
    if (password.length < 6) {
      throw createError({ statusCode: 400, message: '密码长度至少 6 位' })
    }
    patches.push(`password_hash = $${index++}`)
    values.push(hashPassword(password))
    // 改密后使该用户其它会话失效
    await dbQuery(`update sym_sessions set user_id = null, role = 'guest' where user_id = $1`, [id])
  }

  if (!patches.length) {
    throw createError({ statusCode: 400, message: '没有需要更新的字段' })
  }

  values.push(id)
  const { rows } = await dbQuery(
    `update sym_users set ${patches.join(', ')} where id = $${index}
     returning id, username, nickname, role, status, created_at, last_login_at`,
    values
  )

  if (!rows[0]) {
    throw createError({ statusCode: 404, message: '用户不存在' })
  }

  return { ok: true, item: { ...rows[0], id: String(rows[0].id) } }
})
