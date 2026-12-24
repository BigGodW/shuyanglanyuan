/**
 * 微信小程序登录数据库迁移（幂等，可重复执行）
 * 运行：node --env-file=.env scripts/migrate-wechat.mjs
 *
 * sym_users 增加：
 *   openid        微信小程序 openid（唯一，可空；绑定后可用于免密登录）
 *   wx_nickname   微信昵称
 *   wx_avatar     微信头像
 */
import pg from 'pg'

const { Client } = pg

const client = new Client({
  host: process.env.NUXT_DB_HOST,
  port: Number(process.env.NUXT_DB_PORT || 5432),
  user: process.env.NUXT_DB_USER,
  password: process.env.NUXT_DB_PASSWORD,
  database: process.env.NUXT_DB_DATABASE,
  connectionTimeoutMillis: 10_000
})

const ddl = `
alter table sym_users add column if not exists openid text;
alter table sym_users add column if not exists wx_nickname text not null default '';
alter table sym_users add column if not exists wx_avatar text not null default '';
create unique index if not exists sym_users_openid_uidx on sym_users (openid) where openid is not null;
`

try {
  await client.connect()
  await client.query(ddl)
  console.log('[migrate-wechat] sym_users 已增加 openid / wx_nickname / wx_avatar 字段')
} catch (err) {
  console.error('[migrate-wechat] 失败：', err.message)
  process.exitCode = 1
} finally {
  await client.end()
}
