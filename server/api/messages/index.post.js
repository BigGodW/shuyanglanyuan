/**
 * 访客提交留言（公开）POST /api/messages
 * 仅后台可见，不公开展示；含字段校验与简单频率限制。
 */
const MIN_INTERVAL_MS = 60_000
const recentSubmissions = new Map()

export default defineEventHandler(async (event) => {
  await ensureMessagesTable()
  const body = await readBody(event)

  const name = String(body?.name || '').trim().slice(0, 40)
  const phone = String(body?.phone || '').trim().slice(0, 40)
  const message = String(body?.message || '').trim().slice(0, 1000)
  const orchidName = String(body?.orchid_name || '').trim().slice(0, 80)
  const source = body?.source === 'miniprogram' ? 'miniprogram' : 'web'

  if (!name) throw createError({ statusCode: 400, message: '请填写称呼' })
  if (!message) throw createError({ statusCode: 400, message: '请填写留言内容' })
  if (message.length < 2) throw createError({ statusCode: 400, message: '留言内容太短' })
  if (phone && !/^[\d+\-\s()*#,;]{5,40}$/.test(phone)) {
    throw createError({ statusCode: 400, message: '联系电话格式不正确' })
  }

  let ip = ''
  try {
    ip = String(getRequestIP(event, { xForwardedFor: true }) || '').slice(0, 64)
  } catch {}

  // 简单限流：同一 IP 60 秒内仅允许提交一条，防止灌水
  const now = Date.now()
  if (ip) {
    if (recentSubmissions.size > 2000) {
      for (const [k, t] of recentSubmissions) {
        if (now - t > MIN_INTERVAL_MS) recentSubmissions.delete(k)
      }
    }
    const last = recentSubmissions.get(ip)
    if (last && now - last < MIN_INTERVAL_MS) {
      throw createError({ statusCode: 429, message: '提交过于频繁，请稍后再试' })
    }
  }

  await dbQuery(
    `insert into sym_messages (name, phone, message, source, orchid_name, ip)
     values ($1, $2, $3, $4, $5, $6)`,
    [name, phone, message, source, orchidName, ip]
  )
  if (ip) recentSubmissions.set(ip, now)

  return { ok: true, message: '留言已提交，园主会尽快查看' }
})
