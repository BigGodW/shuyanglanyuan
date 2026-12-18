/** 管理员读取完整站点设置 GET /api/admin/site */
export default defineEventHandler(async (event) => {
  requireAdmin(event)
  const settings = await getSiteSettings()
  return { ok: true, settings }
})
