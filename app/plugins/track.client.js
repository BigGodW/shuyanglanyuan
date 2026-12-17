/**
 * 访问埋点：
 * - 首次 SSR 访问由 server/middleware/session.global.js 记录
 * - 客户端路由切换上报 /api/track
 * - 页面可见时每分钟心跳，保证后台「实时在线」准确
 */
export default defineNuxtPlugin(() => {
  const router = useRouter()

  let current = ''
  let primed = false

  const report = (path) => {
    if (!path || path.startsWith('/_') || path.startsWith('/api')) return
    $fetch('/api/track', { method: 'POST', body: { path } }).catch(() => {})
  }

  router.afterEach((to) => {
    current = to.path
    if (!primed) {
      // 首屏已经由服务端记录，跳过重复计数
      primed = true
      return
    }
    report(to.path)
  })

  const timer = setInterval(() => {
    if (document.visibilityState === 'visible') {
      report(current || router.currentRoute.value.path)
    }
  }, 60_000)

  if (import.meta.hot) {
    import.meta.hot.dispose(() => clearInterval(timer))
  }
})
