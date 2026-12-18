/** 新增用户，仅管理员 POST /api/admin/users */
export default defineEventHandler(async (event) => {
  requireAdmin(event)
  const body = await readBody(event)

  const username = String(body?.username || '').trim()
  const nickname = String(body?.nickname || '').trim() || '未命名'
  const role = String(body?.role || 'user')
  const status = String(body?.status || 'active')
  const password = String(body?.password || '')

  if (!/^[a-zA-Z0-9_-]{3,32}$/.test(username)) {
    throw createError({ statusCode: 400, message: '账号需为 3-32 位字母、数字、下划线或连字符' })
  }
  if (!['admin', 'editor', 'user'].includes(role)) {
    throw createError({ statusCode: 400, message: '角色不合法' })
  }
  if (!['active', 'disabled'].includes(status)) {
    throw createError({ statusCode: 400, message: '状态不合法' })
  }
  if (password.length < 6) {
    throw createError({ statusCode: 400, message: '密码长度至少 6 位' })
  }

  // 用户名唯一性（数据库也有唯一约束，这里给出友好提示）
  const exists = await dbQuery('select 1 from sym_users where username = $1', [username])
  if (exists.rowCount) {
    throw createError({ statusCode: 409, message: '该账号已存在' })
  }

  try {
    const { rows } = await dbQuery(
      `insert into sym_users (username, password_hash, nickname, role, status)
       values ($1, $2, $3, $4, $5)
       returning id, username, nickname, role, status, created_at, last_login_at`,
      [username, hashPassword(password), nickname, role, status]
    )
    return { ok: true, item: { ...rows[0], id: String(rows[0].id) } }
  } catch (error) {
    if (String(error?.code) === '23505') {
      throw createError({ statusCode: 409, message: '该账号已存在' })
    }
    throw error
  }
})
