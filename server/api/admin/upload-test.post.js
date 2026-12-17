/**
 * 服务端直传验证：上传一个探针文件 → 查询信息 → 删除
 * POST /api/admin/upload-test
 */
export default defineEventHandler(async (event) => {
  requireStaff(event)

  if (!isQiniuConfigured()) {
    throw createError({ statusCode: 500, message: '七牛云未配置，请检查 .env' })
  }

  const key = `uploads/_probe/${Date.now()}-probe.txt`
  const content = Buffer.from(`shuyanglanyuan probe ${new Date().toISOString()}`)

  try {
    const uploaded = await uploadToQiniu(key, content)
    const deleted = await deleteQiniuObject(key)
    return {
      ok: true,
      bucket: useRuntimeConfig().qiniu.bucket,
      key: uploaded.key,
      hash: uploaded.hash,
      url: uploaded.url,
      deleted
    }
  } catch (error) {
    throw createError({
      statusCode: 502,
      message: `七牛云上传失败：${error.message}`
    })
  }
})
