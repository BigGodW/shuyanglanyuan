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
