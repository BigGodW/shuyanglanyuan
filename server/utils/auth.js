export const STAFF_ROLES = ['admin', 'editor']

/** 当前登录用户（由 server/middleware/session.global.js 注入），未登录为 null */
export function currentUser(event) {
  return event.context.auth?.user || null
}

/** 任意已登录用户（含普通用户） */
export function requireUser(event) {
  const user = currentUser(event)
  if (!user) {
    throw createError({ statusCode: 401, message: '请先登录' })
  }
  return user
}

/** 后台人员：管理员或编辑 */
export function requireStaff(event) {
  const user = currentUser(event)
  if (!user || !STAFF_ROLES.includes(user.role)) {
    throw createError({ statusCode: 401, message: '无后台访问权限' })
  }
  return user
}

/** 管理员 */
export function requireAdmin(event) {
  const user = currentUser(event)
  if (!user || user.role !== 'admin') {
    throw createError({ statusCode: 403, message: '需要管理员权限' })
  }
  return user
}
