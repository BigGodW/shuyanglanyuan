/**
 * 管理员为指定账号绑定微信 openid POST /api/admin/wechat-bind
 * body: { userId, openid }
 * 用于编辑 / 管理员绑定自己的微信，小程序端即可获得对应角色，无需在小程序里输密码
 */
export default defineEventHandler(async (event) => {
  requireAdmin(event)
  await ensureWechatUserColumns()
  const body = await readBody(event)
  const id = String(body?.userId || '')
  const openid = String(body?.openid || '').trim()

  if (!/^\d+$/.test(id)) {
    throw createError({ statusCode: 400, message: '用户 ID 不合法' })
  }
  if (!/^[a-zA-Z0-9_-]{10,64}$/.test(openid)) {
    throw createError({ statusCode: 400, message: 'openid 格式不正确（10-64 位字母、数字、下划线或连字符）' })
  }

  const { rows: exists } = await dbQuery('select id from sym_users where id = $1', [id])
  if (!exists.length) {
    throw createError({ statusCode: 404, message: '用户不存在' })
  }

  const { rows: conflict } = await dbQuery(
    'select id, username from sym_users where openid = $1 and id <> $2',
    [openid, id]
  )
  if (conflict.length) {
    throw createError({ statusCode: 409, message: `该微信已绑定账号「${conflict[0].username}」` })
  }

  await dbQuery('update sym_users set openid = $1 where id = $2', [openid, id])
  return { ok: true }
})
