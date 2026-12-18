/** 公开读取站点设置（前台渲染用）GET /api/site */
export default defineEventHandler(async () => {
  const settings = await getSiteSettings()
  return { ok: true, settings }
})
