const SKIP_PREFIXES = ['/_nuxt', '/__nuxt', '/_ipx', '/__nuxt_dev', '/@', '/api/_nuxt']
const SKIP_PATHS = new Set(['/favicon.svg', '/favicon.ico', '/robots.txt'])

function isAssetPath(path) {
  return /\.(?:js|mjs|css|map|png|jpe?g|gif|svg|ico|webp|avif|woff2?|ttf|otf|txt|xml|json)$/i.test(path)
}

/**
 * 统一会话与访问追踪：
 * - 所有请求（含 POST）：解析会话注入 event.context.auth，供接口鉴权使用
 * - GET 页面请求：刷新在线时间并写入访问记录（PV/UV）
 * - 游客首次访问页面时自动建会话
 * - 客户端路由切换由 app/plugins/track.client.js 上报 /api/track
 */
export default defineEventHandler(async (event) => {
  const url = getRequestURL(event)
  const path = url.pathname

  if (SKIP_PATHS.has(path) || SKIP_PREFIXES.some((prefix) => path.startsWith(prefix))) return

  const isRead = event.method === 'GET' || event.method === 'HEAD'
  const isApi = path.startsWith('/api')
  const isPage = !isApi && !isAssetPath(path)

  try {
    const auth = await loadSession(event)

    if (auth) {
      event.context.auth = auth
      if (isRead) {
        touchSession(auth.sid, path)
        if (isPage) recordVisit(event, auth.sid, auth.user, path)
      }
      return
    }

    event.context.auth = null
    if (isRead && isPage) {
      const sid = await createGuestSession(event, path)
      event.context.auth = { sid, user: null }
      recordVisit(event, sid, null, path)
    }
  } catch (error) {
    console.error('[session] 追踪失败', error.message)
  }
})
