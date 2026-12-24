/**
 * 微信登录所需的 sym_users 列幂等自迁移（Nitro 自动导入）。
 * 云函数部署环境无法方便地直连数据库跑脚本时，首次调用微信相关接口自动补列。
 * 与 scripts/migrate-wechat.mjs 的 DDL 保持一致，可重复执行。
 */
let ensurePromise = null

async function runIgnoreDuplicate(sql) {
  try {
    await dbQuery(sql)
  } catch (err) {
    // 42701 duplicate_column / 42P07 duplicate_table：并发下重复执行，忽略即可
    if (err?.code !== '42701' && err?.code !== '42P07') throw err
  }
}

export function ensureWechatUserColumns() {
  if (!ensurePromise) {
    ensurePromise = (async () => {
      await runIgnoreDuplicate(`alter table sym_users add column if not exists openid text`)
      await runIgnoreDuplicate(`alter table sym_users add column if not exists wx_nickname text not null default ''`)
      await runIgnoreDuplicate(`alter table sym_users add column if not exists wx_avatar text not null default ''`)
      await runIgnoreDuplicate(
        `create unique index if not exists sym_users_openid_uidx on sym_users (openid) where openid is not null`
      )
    })().catch((err) => {
      ensurePromise = null // 失败允许下次重试
      throw err
    })
  }
  return ensurePromise
}
