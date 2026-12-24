/**
 * 微信绑定后台账号 POST /api/auth/wechat-bind
 * body: { code, username, password }
 * - 校验官网账号密码后，把当前微信 openid 绑定到该账号
 * - 编辑 / 管理员绑定后，微信登录即获得对应角色，可查看库存与库位等数据
 * 返回 { ok, sid, user }
 */
export default defineEventHandler(async (event) => {
  const settings = await getSiteSettings()
  if (settings.miniProgram?.wechatLoginEnabled === false) {
    throw createError({ statusCode: 403, message: '微信登录已暂时关闭，请稍后再试' })
  }
  if (!isWechatMiniConfigured()) {
    throw createError({ statusCode: 503, message: '小程序微信登录尚未配置，请联系园主' })
  }

  const body = await readBody(event)
  const username = String(body?.username || '').trim()
  const password = String(body?.password || '')
  if (!username || !password) {
    throw createError({ statusCode: 400, message: '请输入官网账号和密码' })
  }

  const { rows } = await dbQuery(
    `select id, username, nickname, password_hash, role, status, openid
       from sym_users where username = $1`,
    [username]
  )
  const user = rows[0]
  if (!user || !verifyPassword(password, user.password_hash)) {
    throw createError({ statusCode: 401, message: '账号或密码错误' })
  }
  if (user.status !== 'active') {
    throw createError({ statusCode: 403, message: '账号已被禁用' })
  }

  const code = body?.code || getQuery(event)?.code
  const { openid } = await wechatMiniCode2Session(code)
  await ensureWechatUserColumns()
  try {
    const { rows: conflict } = await dbQuery(
      `select id from sym_users where openid = $1 and id <> $2`,
      [openid, user.id]
    )
    if (conflict.length) {
      throw createError({ statusCode: 409, message: '该微信已绑定其他账号，请先解除绑定' })
    }
    await dbQuery(`update sym_users set openid = $1 where id = $2`, [openid, user.id])
  } catch (err) {
    if (err?.statusCode === 409) throw err
    if (/openid/.test(String(err?.message || ''))) {
      throw createError({ statusCode: 503, message: '数据库未迁移，请先执行 npm run db:migrate:wechat' })
    }
    throw createError({ statusCode: 500, message: '绑定失败，请稍后重试' })
  }
  const sid = await bindSessionToUser(event, user)
  return {
    ok: true,
    sid,
    user: {
      id: String(user.id),
      username: user.username,
      nickname: user.nickname || user.username,
      role: user.role
    }
  }
})
