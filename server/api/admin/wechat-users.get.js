/** 微信绑定用户列表（管理员）GET /api/admin/wechat-users */
export default defineEventHandler(async (event) => {
  requireAdmin(event)
  await ensureWechatUserColumns()

  const { rows } = await dbQuery(
    `select id, username, nickname, role, status, openid, wx_nickname, wx_avatar, created_at, last_login_at
       from sym_users
      order by (openid is null) asc,
        case role when 'admin' then 0 when 'editor' then 1 else 2 end,
        id
      limit 300`
  )

  const items = rows.map((row) => ({ ...row, id: String(row.id) }))
  return {
    ok: true,
    items,
    summary: {
      total: items.length,
      bound: items.filter((u) => u.openid).length,
      staff: items.filter((u) => u.role === 'admin' || u.role === 'editor').length
    }
  }
})
