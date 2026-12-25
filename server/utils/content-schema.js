/**
 * 推荐 / 隐藏字段幂等自迁移（Nitro 自动导入）。
 * 云函数部署环境无法方便地直连数据库跑脚本时，首次调用内容接口自动补列。
 * 与 scripts/migrate-recommend.mjs 的 DDL 保持一致，可重复执行。
 */
let ensurePromise = null

async function runIgnoreDuplicate(sql) {
  try {
    await dbQuery(sql)
  } catch (err) {
    if (err?.code !== '42701' && err?.code !== '42P07') throw err
  }
}

export function ensureContentFlags() {
  if (!ensurePromise) {
    ensurePromise = (async () => {
      await runIgnoreDuplicate(`alter table sym_orchids add column if not exists is_recommended boolean not null default false`)
      await runIgnoreDuplicate(`alter table sym_news add column if not exists is_recommended boolean not null default false`)
      await runIgnoreDuplicate(`alter table sym_news add column if not exists is_hidden boolean not null default false`)
    })().catch((err) => {
      ensurePromise = null
      throw err
    })
  }
  return ensurePromise
}
