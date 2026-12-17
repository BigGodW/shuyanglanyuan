/**
 * 健康检查：同时探测服务、PostgreSQL、七牛云配置
 * GET /api/health
 */
export default defineEventHandler(async () => {
  const qiniuCfg = useRuntimeConfig().qiniu

  const result = {
    ok: true,
    service: 'shuyanglanyuan-web',
    time: new Date().toISOString(),
    db: { ok: false },
    qiniu: {
      ok: isQiniuConfigured(),
      bucket: qiniuCfg.bucket,
      domain: qiniuCfg.domain,
      zone: qiniuCfg.zone
    }
  }

  try {
    const info = await dbPing()
    result.db = {
      ok: true,
      database: info.database,
      serverTime: info.now,
      version: String(info.version).split(' ').slice(0, 2).join(' ')
    }
  } catch (error) {
    result.ok = false
    result.db = { ok: false, error: error.message }
  }

  return result
})
