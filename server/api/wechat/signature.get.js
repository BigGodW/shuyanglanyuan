/**
 * 微信 JS-SDK 签名 GET /api/wechat/signature?url=<当前页面完整地址，不含 #>
 * 未配置公众号信息时返回 configured:false，前端降级为普通分享。
 */
export default defineEventHandler(async (event) => {
  if (!isWechatConfigured()) {
    return { ok: true, configured: false }
  }

  const rawUrl = String(getQuery(event).url || '')
  if (!rawUrl) throw createError({ statusCode: 400, message: '缺少 url 参数' })

  let target
  try {
    target = new URL(rawUrl)
  } catch {
    throw createError({ statusCode: 400, message: 'url 格式不正确' })
  }

  // 只允许为当前站点域名签名，避免接口被滥用
  if (target.host !== getRequestURL(event).host) {
    throw createError({ statusCode: 400, message: 'url 与当前站点不一致' })
  }

  try {
    return { ok: true, configured: true, ...(await createWechatSignature(rawUrl)) }
  } catch (error) {
    return { ok: false, configured: true, message: error?.message || '签名失败' }
  }
})
