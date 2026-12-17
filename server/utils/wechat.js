/**
 * 微信 JS-SDK 签名工具（Nitro 自动导入）。
 * access_token / jsapi_ticket 在进程内缓存，避免每次请求都调用微信接口。
 */
import crypto from 'node:crypto'

const cache =
  globalThis.__symWechatCache ||
  (globalThis.__symWechatCache = {
    token: { value: '', expireAt: 0 },
    ticket: { value: '', expireAt: 0 }
  })

export function isWechatConfigured() {
  const config = useRuntimeConfig()
  return Boolean(config.wechat?.appId && config.wechat?.appSecret)
}

async function getAccessToken() {
  const config = useRuntimeConfig()
  const { appId, appSecret } = config.wechat || {}
  if (!appId || !appSecret) return ''

  if (cache.token.value && Date.now() < cache.token.expireAt) return cache.token.value

  const url = `https://api.weixin.qq.com/cgi-bin/token?grant_type=client_credential&appid=${encodeURIComponent(
    appId
  )}&secret=${encodeURIComponent(appSecret)}`
  const data = await (await fetch(url)).json()
  if (data.errcode) throw new Error(`获取 access_token 失败：${data.errcode} ${data.errmsg || ''}`)
  if (!data.access_token) throw new Error('获取 access_token 失败：响应缺少 access_token')

  cache.token.value = data.access_token
  // 提前 5 分钟过期，避免临界失效
  cache.token.expireAt = Date.now() + Math.max(60, Number(data.expires_in || 7200) - 300) * 1000
  return cache.token.value
}

async function getJsapiTicket() {
  if (cache.ticket.value && Date.now() < cache.ticket.expireAt) return cache.ticket.value

  const accessToken = await getAccessToken()
  if (!accessToken) return ''

  const url = `https://api.weixin.qq.com/cgi-bin/ticket/getticket?access_token=${encodeURIComponent(
    accessToken
  )}&type=jsapi`
  const data = await (await fetch(url)).json()
  if (data.errcode) throw new Error(`获取 jsapi_ticket 失败：${data.errcode} ${data.errmsg || ''}`)
  if (!data.ticket) throw new Error('获取 jsapi_ticket 失败：响应缺少 ticket')

  cache.ticket.value = data.ticket
  cache.ticket.expireAt = Date.now() + Math.max(60, Number(data.expires_in || 7200) - 300) * 1000
  return cache.ticket.value
}

/** 生成 JS-SDK config 所需的签名参数 */
export async function createWechatSignature(url) {
  if (!isWechatConfigured() || !url) return null

  const ticket = await getJsapiTicket()
  if (!ticket) return null

  const nonceStr = crypto.randomBytes(8).toString('hex')
  const timestamp = Math.floor(Date.now() / 1000)
  const raw = [
    `jsapi_ticket=${ticket}`,
    `noncestr=${nonceStr}`,
    `timestamp=${timestamp}`,
    `url=${url}`
  ]
    .sort()
    .join('&')
  const signature = crypto.createHash('sha1').update(raw).digest('hex')

  return {
    appId: useRuntimeConfig().wechat.appId,
    timestamp,
    nonceStr,
    signature
  }
}
