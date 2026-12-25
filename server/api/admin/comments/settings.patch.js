/**
 * 后台设置文章评论：是否开启审核 + 前台每次加载条数
 * PATCH /api/admin/comments/settings
 * body: { reviewEnabled?: boolean, pageSize?: number }
 * 配置存于站点设置的 comments，官网与小程序共用
 */
export default defineEventHandler(async (event) => {
  requireStaff(event)
  const body = await readBody(event)
  const patch = {}

  if (body?.reviewEnabled !== undefined) {
    if (typeof body.reviewEnabled !== 'boolean') {
      throw createError({ statusCode: 400, message: '审核开关参数不合法' })
    }
    patch.reviewEnabled = body.reviewEnabled
  }

  if (body?.pageSize !== undefined) {
    const n = Math.round(Number(body.pageSize))
    if (!Number.isFinite(n) || n < 1 || n > 50) {
      throw createError({ statusCode: 400, message: '每次加载条数需为 1~50 的整数' })
    }
    patch.pageSize = n
  }

  if (!Object.keys(patch).length) {
    throw createError({ statusCode: 400, message: '没有需要保存的设置' })
  }

  const settings = await getSiteSettings()
  settings.comments = { ...(settings.comments || {}), ...patch }
  await saveSiteSettings(settings)
  return { ok: true, ...settings.comments }
})
