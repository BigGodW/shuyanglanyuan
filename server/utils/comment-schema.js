/**
 * sym_comments 表幂等自迁移（Nitro 自动导入）。
 * 云函数部署环境无法方便地直连数据库跑脚本时，首次调用评论接口自动建表。
 * 与 scripts/migrate-comments.mjs 的 DDL 保持一致，可重复执行。
 */
let ensurePromise = null

export function ensureCommentsTable() {
  if (!ensurePromise) {
    ensurePromise = (async () => {
      await dbQuery(`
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
        )
      `)
      await dbQuery(`create index if not exists sym_comments_news_idx on sym_comments (news_id, status, created_at)`)
      await dbQuery(`create index if not exists sym_comments_parent_idx on sym_comments (parent_id)`)
      await dbQuery(`create index if not exists sym_comments_status_idx on sym_comments (status, created_at desc)`)
    })().catch((err) => {
      ensurePromise = null
      throw err
    })
  }
  return ensurePromise
}
