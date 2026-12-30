/**
 * 用户手册分流 GET /manual
 * 按 User-Agent 直接 302 跳转到对应平台的用户手册，不渲染页面：
 * - 微信 → 微信手册链接
 * - 抖音 / 其他浏览器 → 抖音手册链接
 */
const MANUAL_URL = {
  wechat: 'https://weixin.qq.com/sph/A2E6AkjsND',
  douyin: 'https://v.douyin.com/kb_WxhYYcGQ'
}

export default defineEventHandler((event) => {
  const ua = String(getHeader(event, 'user-agent') || '')
  const target = /MicroMessenger/i.test(ua) ? MANUAL_URL.wechat : MANUAL_URL.douyin
  return sendRedirect(event, target, 302)
})
