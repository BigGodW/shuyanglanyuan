/**
 * 推荐 / 隐藏属性数据库迁移（幂等，可重复执行）
 * 运行：npm run db:migrate:recommend  或  node --env-file=.env scripts/migrate-recommend.mjs
 *
 * sym_orchids 增加 is_recommended（是否推荐）
 * sym_news    增加 is_recommended（是否推荐）、is_hidden（是否隐藏显示）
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
alter table sym_orchids add column if not exists is_recommended boolean not null default false;
alter table sym_news add column if not exists is_recommended boolean not null default false;
alter table sym_news add column if not exists is_hidden boolean not null default false;
create index if not exists sym_orchids_recommended_idx on sym_orchids (is_recommended) where is_recommended;
create index if not exists sym_news_recommended_idx on sym_news (is_recommended) where is_recommended;
`

try {
  await client.connect()
  await client.query(ddl)
  console.log('[migrate-recommend] 已增加 is_recommended / is_hidden 字段')
} catch (err) {
  console.error('[migrate-recommend] 失败：', err.message)
  process.exitCode = 1
} finally {
  await client.end()
}
