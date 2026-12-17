/**
 * 生成七牛直传凭证（浏览器直传，服务端只签名，不转发文件流量）
 * GET /api/admin/upload-token?filename=xxx.jpg&dir=uploads/短视频/
 */
import { randomUUID } from 'node:crypto'

export default defineEventHandler((event) => {
  requireStaff(event)

  if (!isQiniuConfigured()) {
    throw createError({ statusCode: 500, message: '七牛云未配置，请检查 .env' })
  }

  const query = getQuery(event)
  const filename = String(query.filename || 'file')
  const prefix = normalizeMediaPrefix(query.dir || 'uploads/')

  const ext = filename.includes('.') ? filename.split('.').pop().toLowerCase().slice(0, 8) : 'jpg'
  const key = `${prefix}${Date.now()}-${randomUUID().slice(0, 8)}.${ext}`

  return {
    key,
    token: createUploadToken(key),
    uploadUrl: QINIU_UPLOAD_HOST,
    domain: getQiniuConfig().domain,
    publicUrl: qiniuPublicUrl(key),
    thumbUrl: qiniuThumbUrl(key),
    expiresIn: 3600
  }
})
