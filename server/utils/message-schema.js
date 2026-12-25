/**
 * sym_messages 表幂等自迁移（Nitro 自动导入）。
 * 云函数部署环境无法方便地直连数据库跑脚本时，首次调用留言接口自动建表。
 * 与 scripts/migrate-messages.mjs 的 DDL 保持一致，可重复执行。
 */
let ensurePromise = null

export function ensureMessagesTable() {
  if (!ensurePromise) {
    ensurePromise = (async () => {
      await dbQuery(`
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
        )
      `)
      await dbQuery(`create index if not exists sym_messages_created_idx on sym_messages (created_at desc)`)
      await dbQuery(`create index if not exists sym_messages_status_idx on sym_messages (status, created_at desc)`)
    })().catch((err) => {
      ensurePromise = null
      throw err
    })
  }
  return ensurePromise
}
