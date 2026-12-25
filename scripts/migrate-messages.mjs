/**
 * 留言模块数据库迁移（幂等，可重复执行）
 * 运行：npm run db:migrate:messages 或 node --env-file=.env scripts/migrate-messages.mjs
 *
 * 新增 sym_messages：访客留言（仅后台可见，不公开展示）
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
create table if not exists sym_messages (
  id           bigserial primary key,
  name         text not null,
  phone        text not null default '',
  message      text not null,
  source       text not null default 'web',
  orchid_name  text not null default '',
  status       text not null default 'new' check (status in ('new', 'read', 'replied')),
  reply        text not null default '',
  replied_at   timestamptz,
  ip           text not null default '',
  created_at   timestamptz not null default now()
);

create index if not exists sym_messages_status_idx on sym_messages (status, created_at desc);
create index if not exists sym_messages_created_idx on sym_messages (created_at desc);
`

try {
  await client.connect()
  await client.query(ddl)
  // 更新旧的「留言功能开发中」提示文案
  await client.query(
    `update sym_site_settings
        set value = jsonb_set(value, '{contact,notice}', to_jsonb($1::text), true)
      where key = 'site'
        and value #>> '{contact,notice}' = '留言功能开发中，如需咨询请电话联系园主。'`,
    ['欢迎留言，园主会尽快查看并回复；如需即时沟通请直接电话联系。']
  )
  console.log('[migrate-messages] sym_messages 表已就绪')
} catch (err) {
  console.error('[migrate-messages] 失败：', err.message)
  process.exitCode = 1
} finally {
  await client.end()
}
