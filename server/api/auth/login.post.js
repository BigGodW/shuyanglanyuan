/** 前台登录（普通用户 / 编辑 / 管理员均可） */
export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const username = String(body?.username || '').trim()
  const password = String(body?.password || '')

  if (!username || !password) {
    throw createError({ statusCode: 400, message: '请输入账号和密码' })
  }

  const { rows } = await dbQuery(
    `select id, username, nickname, password_hash, role, status from sym_users where username = $1`,
    [username]
  )
  const user = rows[0]

  if (!user || !verifyPassword(password, user.password_hash)) {
    throw createError({ statusCode: 401, message: '账号或密码错误' })
  }
  if (user.status !== 'active') {
    throw createError({ statusCode: 403, message: '账号已被禁用' })
  }

  await bindSessionToUser(event, user)
  return {
    ok: true,
    user: { id: String(user.id), username: user.username, nickname: user.nickname, role: user.role }
  }
})
