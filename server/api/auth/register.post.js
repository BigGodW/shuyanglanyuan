/** 前台注册（默认 user 角色） */
export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const username = String(body?.username || '').trim()
  const password = String(body?.password || '')
  const nickname = String(body?.nickname || '').trim()

  if (!/^[a-zA-Z0-9_]{3,20}$/.test(username)) {
    throw createError({ statusCode: 400, message: '账号需为 3-20 位字母、数字或下划线' })
  }
  if (password.length < 6) {
    throw createError({ statusCode: 400, message: '密码至少 6 位' })
  }

  const exists = await dbQuery('select 1 from sym_users where username = $1', [username])
  if (exists.rowCount) {
    throw createError({ statusCode: 409, message: '该账号已被注册' })
  }

  const { rows } = await dbQuery(
    `insert into sym_users (username, password_hash, nickname, role)
     values ($1, $2, $3, 'user')
     returning id, username, nickname, role`,
    [username, hashPassword(password), nickname || username]
  )

  const user = rows[0]
  await bindSessionToUser(event, user)

  return {
    ok: true,
    user: { id: String(user.id), username: user.username, nickname: user.nickname, role: user.role }
  }
})
