/** 管理员保存站点设置 PUT /api/admin/site */
export default defineEventHandler(async (event) => {
  requireAdmin(event)
  const body = await readBody(event)

  const incoming = body?.settings || body
  if (!incoming || typeof incoming !== 'object' || Array.isArray(incoming)) {
    throw createError({ statusCode: 400, message: '设置内容不合法' })
  }

  // 与默认配置合并，保证结构完整；主题值做白名单校验
  const merged = deepMergeSettings(defaultSiteSettings(), incoming)
  if (!THEMES[merged.theme]) {
    throw createError({ statusCode: 400, message: '主题不合法' })
  }

  // 首页推荐展示数量限制为 1~24 的整数
  for (const key of ['featuredOrchids', 'featuredNews']) {
    const n = Math.round(Number(merged.homepage?.[key]))
    merged.homepage[key] = Number.isFinite(n) ? Math.min(24, Math.max(1, n)) : defaultSiteSettings().homepage[key]
  }

  // 评论审核开关统一为布尔值；每次加载条数限制为 1~50 的整数
  merged.comments.reviewEnabled = merged.comments?.reviewEnabled !== false && merged.comments?.reviewEnabled !== 'false'
  const commentPageSize = Math.round(Number(merged.comments?.pageSize))
  merged.comments.pageSize = Number.isFinite(commentPageSize)
    ? Math.min(50, Math.max(1, commentPageSize))
    : defaultSiteSettings().comments.pageSize

  // 兰花页与新闻页每次加载条数限制为 1~50 的整数
  for (const key of ['products', 'news']) {
    const n = Math.round(Number(merged[key]?.pageSize))
    merged[key].pageSize = Number.isFinite(n)
      ? Math.min(50, Math.max(1, n))
      : defaultSiteSettings()[key].pageSize
  }

  // 高德地图 POI 文本字段：去除首尾空白并限制长度
  for (const [key, maxLen] of [['amapPoiId', 64], ['amapName', 120], ['amapAddress', 200]]) {
    merged.contact[key] = String(merged.contact?.[key] ?? '').trim().slice(0, maxLen)
  }

  // 高德地图经纬度：有值则校验为合法数值范围，留空则保持空字符串
  for (const [key, min, max] of [['longitude', -180, 180], ['latitude', -90, 90]]) {
    const raw = String(merged.contact?.[key] ?? '').trim()
    if (!raw) {
      merged.contact[key] = ''
    } else {
      const n = Number(raw)
      merged.contact[key] = Number.isFinite(n) && n >= min && n <= max ? String(n) : ''
    }
  }

  await saveSiteSettings(merged)
  return { ok: true, settings: merged }
})

function deepMergeSettings(base, extra) {
  const out = { ...base }
  for (const key of Object.keys(base)) {
    const value = extra[key]
    if (value === undefined) continue
    if (Array.isArray(base[key])) {
      out[key] = Array.isArray(value) ? value : base[key]
    } else if (base[key] && typeof base[key] === 'object') {
      out[key] = deepMergeSettings(base[key], value && typeof value === 'object' ? value : {})
    } else {
      out[key] = value
    }
  }
  return out
}
