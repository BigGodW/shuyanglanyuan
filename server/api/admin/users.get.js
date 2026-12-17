/** 用户列表（管理员）GET /api/admin/users */
export default defineEventHandler(async (event) => {
  requireAdmin(event)

  const { rows } = await dbQuery(
    `select id, username, nickname, role, status, created_at, last_login_at
       from sym_users
      order by
        case role when 'admin' then 0 when 'editor' then 1 else 2 end,
        id
      limit 200`
  )

  return {
    ok: true,
    items: rows.map((row) => ({ ...row, id: String(row.id) }))
  }
})
