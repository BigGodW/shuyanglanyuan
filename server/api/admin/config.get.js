/** 后台读取当前运行配置（不含密码等敏感字段）GET /api/admin/config */
export default defineEventHandler((event) => {
  const user = requireAdmin(event)
  const cfg = useRuntimeConfig()

  return {
    ok: true,
    admin: { username: user.username, nickname: user.nickname, role: user.role },
    db: {
      host: cfg.db.host,
      port: Number(cfg.db.port),
      database: cfg.db.database
    },
    qiniu: {
      bucket: cfg.qiniu.bucket,
      domain: cfg.qiniu.domain,
      zone: cfg.qiniu.zone,
      accessKeyTail: String(cfg.qiniu.accessKey).slice(-4)
    },
    wechatMini: {
      appId: cfg.wechatMini?.appId || '',
      configured: Boolean(cfg.wechatMini?.appId && cfg.wechatMini?.appSecret)
    }
  }
})
