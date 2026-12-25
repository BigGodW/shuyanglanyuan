/**
 * 文章评论模块数据库迁移（幂等，可重复执行）
 * 运行：npm run db:migrate:comments 或 node --env-file=.env scripts/migrate-comments.mjs
 *
 * 新增 sym_comments：文章评论与回复（两层结构：顶层评论 + 回复 parent_id）
 * status: pending 待审核 / approved 已通过 / hidden 已隐藏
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
create table if not exists sym_comments (
  id         bigserial primary key,
  news_id    bigint not null references sym_news(id) on delete cascade,
  parent_id  bigint references sym_comments(id) on delete cascade,
  author     text not null,
  reply_to   text not null default '',
  content    text not null,
  status     text not null default 'pending' check (status in ('pending', 'approved', 'hidden')),
  source     text not null default 'web',
  user_id    bigint,
  ip         text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists sym_comments_news_idx on sym_comments (news_id, status, created_at);
create index if not exists sym_comments_parent_idx on sym_comments (parent_id);
create index if not exists sym_comments_status_idx on sym_comments (status, created_at desc);
`

try {
  await client.connect()
  await client.query(ddl)
  console.log('[migrate-comments] sym_comments 表已就绪')
} catch (err) {
  console.error('[migrate-comments] 失败：', err.message)
  process.exitCode = 1
} finally {
  await client.end()
}
