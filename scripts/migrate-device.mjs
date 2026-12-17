/**
 * 设备 / 客户端识别字段迁移（幂等，可重复执行）
 * 运行：npm run db:migrate:device 或 node --env-file=.env scripts/migrate-device.mjs
 *
 * 为 sym_visits / sym_sessions 增加：
 *   device_type  android / ios / desktop
 *   client_type  wechat / douyin / web
 * 并按已有 ua 回填历史记录。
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
alter table sym_visits add column if not exists device_type text not null default 'desktop';
alter table sym_visits add column if not exists client_type text not null default 'web';
alter table sym_sessions add column if not exists device_type text not null default 'desktop';
alter table sym_sessions add column if not exists client_type text not null default 'web';
create index if not exists sym_visits_device_idx on sym_visits (device_type);
create index if not exists sym_visits_client_idx on sym_visits (client_type);
`

const backfill = `
update sym_visits set
  device_type = case
    when ua ~* 'iPhone|iPad|iPod' then 'ios'
    when ua ~* 'Android' then 'android'
    else 'desktop' end,
  client_type = case
    when ua ~* 'MicroMessenger' then 'wechat'
    when ua ~* 'aweme|bytedance' then 'douyin'
    else 'web' end;

update sym_sessions set
  device_type = case
    when ua ~* 'iPhone|iPad|iPod' then 'ios'
    when ua ~* 'Android' then 'android'
    else 'desktop' end,
  client_type = case
    when ua ~* 'MicroMessenger' then 'wechat'
    when ua ~* 'aweme|bytedance' then 'douyin'
    else 'web' end;
`

try {
  await client.connect()
  const { rows } = await client.query('select current_database() as db')
  console.log(`[migrate-device] 已连接：${rows[0].db}`)

  await client.query(ddl)
  console.log('[migrate-device] 字段已就绪')

  await client.query(backfill)
  console.log('[migrate-device] 历史记录已回填')

  const { rows: stats } = await client.query(`
    select
      (select count(*) from sym_visits) as visits,
      (select count(*) from sym_sessions) as sessions
  `)
  console.log(`[migrate-device] 完成：访问 ${stats[0].visits} · 会话 ${stats[0].sessions}`)
} catch (error) {
  console.error('[migrate-device] 失败：', error.message)
  process.exitCode = 1
} finally {
  await client.end()
}
