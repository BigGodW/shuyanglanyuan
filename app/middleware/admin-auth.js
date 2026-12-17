/**
 * 后台页面路由守卫：会话失效或非后台人员时跳转登录页。
 * 客户端校验只负责跳转体验，接口权限由服务端 requireStaff / requireAdmin 兜底。
 */
export default defineNuxtRouteMiddleware(async (to) => {
  if (import.meta.server) return

  try {
    const res = await $fetch('/api/admin/me')
    useState('staffUser', () => null).value = res?.user || null
  } catch {
    useState('staffUser', () => null).value = null
    return navigateTo(`/admin/login?redirect=${encodeURIComponent(to.fullPath)}`)
  }
})
