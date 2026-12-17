/**
 * 客户端路由切换上报（SSR 之外的访问由前端插件触发）
 * POST /api/track { path }
 */
export default defineEventHandler(async (event) => {
  const body = await readBody(event)
  const auth = event.context.auth || (await loadSession(event))

  if (!auth?.sid) {
    return { ok: false }
  }

  const path = String(body?.path || '/').slice(0, 300)
  event.context.auth = auth
  recordVisit(event, auth.sid, auth.user, path)

  return { ok: true }
})
