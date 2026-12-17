/**
 * 兰花仓库管理迁移（幂等，可重复执行）
 * 运行：npm run db:migrate:warehouse
 *
 * 新增：
 *   sym_greenhouses        大棚（1号大棚 … 22号大棚，后续可继续增加）
 *   sym_greenhouse_rows    每个大棚的排位（默认每棚 4 排）
 *   sym_orchid_stock       品种在某棚某排的库存数量
 *   sym_orchid_stock_logs  入库 / 出库 / 死草 / 迁移 流水
 *
 * 同时把 sym_orchids.stock 中已有的库存初始化到 1号大棚第1排。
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
alter table sym_orchids add column if not exists dead_stock integer not null default 0;

create table if not exists sym_greenhouses (
  id         bigserial primary key,
  name       text not null unique,
  code       text not null unique,
  sort       integer not null default 0,
  status     text not null default 'active' check (status in ('active', 'disabled')),
  created_at timestamptz not null default now()
);

create table if not exists sym_greenhouse_rows (
  id            bigserial primary key,
  greenhouse_id bigint not null references sym_greenhouses(id) on delete cascade,
  name          text not null,
  row_no        integer not null,
  sort          integer not null default 0,
  created_at    timestamptz not null default now(),
  unique (greenhouse_id, row_no)
);

create table if not exists sym_orchid_stock (
  id            bigserial primary key,
  orchid_id     bigint not null references sym_orchids(id) on delete cascade,
  greenhouse_id bigint not null references sym_greenhouses(id) on delete restrict,
  row_id        bigint not null references sym_greenhouse_rows(id) on delete restrict,
  quantity      integer not null default 0 check (quantity >= 0),
  updated_at    timestamptz not null default now(),
  unique (orchid_id, greenhouse_id, row_id)
);

create table if not exists sym_orchid_stock_logs (
  id                 bigserial primary key,
  orchid_id          bigint references sym_orchids(id) on delete set null,
  action             text not null check (action in ('in', 'out', 'dead', 'transfer')),
  from_greenhouse_id bigint references sym_greenhouses(id) on delete set null,
  from_row_id        bigint references sym_greenhouse_rows(id) on delete set null,
  to_greenhouse_id   bigint references sym_greenhouses(id) on delete set null,
  to_row_id          bigint references sym_greenhouse_rows(id) on delete set null,
  quantity           integer not null check (quantity > 0),
  note               text not null default '',
  operator_id        bigint references sym_users(id) on delete set null,
  operator           text not null default '',
  created_at         timestamptz not null default now()
);

create index if not exists sym_greenhouse_rows_gh_idx on sym_greenhouse_rows (greenhouse_id);
create index if not exists sym_orchid_stock_orchid_idx on sym_orchid_stock (orchid_id);
create index if not exists sym_orchid_stock_location_idx on sym_orchid_stock (greenhouse_id, row_id);
create index if not exists sym_stock_logs_created_idx on sym_orchid_stock_logs (created_at desc);
create index if not exists sym_stock_logs_orchid_idx on sym_orchid_stock_logs (orchid_id);
`

const GREENHOUSE_COUNT = 22
const ROWS_PER_GREENHOUSE = 4

try {
  await client.connect()
  const { rows } = await client.query('select current_database() as db')
  console.log(`[migrate-warehouse] 已连接：${rows[0].db}`)

  await client.query(ddl)
  console.log('[migrate-warehouse] 表结构已就绪')

  let createdHouses = 0
  let createdRows = 0
  for (let i = 1; i <= GREENHOUSE_COUNT; i++) {
    const name = `${i}号大棚`
    const code = `GH${String(i).padStart(2, '0')}`
    const { rows: houseRows } = await client.query(
      `insert into sym_greenhouses (name, code, sort)
       values ($1, $2, $3)
       on conflict (name) do update set name = excluded.name returning id`,
      [name, code, i]
    )
    const houseId = houseRows[0].id
    createdHouses++

    for (let r = 1; r <= ROWS_PER_GREENHOUSE; r++) {
      const result = await client.query(
        `insert into sym_greenhouse_rows (greenhouse_id, name, row_no, sort)
         values ($1, $2, $3, $3)
         on conflict (greenhouse_id, row_no) do nothing`,
        [houseId, `第${r}排`, r]
      )
      createdRows += result.rowCount || 0
    }
  }
  console.log(`[migrate-warehouse] 大棚已就绪：${GREENHOUSE_COUNT} 个 · 排位 ${createdRows} 个（新建 ${createdHouses}）`)

  // 把原有 orchid.stock 初始化到 1号大棚第1排（仅对尚无库存记录的品种）
  const { rows: seed } = await client.query(`
    select o.id as orchid_id, o.stock
      from sym_orchids o
     where o.stock > 0
       and not exists (select 1 from sym_orchid_stock s where s.orchid_id = o.id)
  `)
  if (seed.length) {
    const target = await client.query(`
      select g.id as greenhouse_id, r.id as row_id
        from sym_greenhouses g
        join sym_greenhouse_rows r on r.greenhouse_id = g.id and r.row_no = 1
       where g.sort = 1
       limit 1
    `)
    const { greenhouse_id, row_id } = target.rows[0]
    for (const item of seed) {
      await client.query(
        `insert into sym_orchid_stock (orchid_id, greenhouse_id, row_id, quantity)
         values ($1, $2, $3, $4)
         on conflict (orchid_id, greenhouse_id, row_id) do nothing`,
        [item.orchid_id, greenhouse_id, row_id, item.stock]
      )
      await client.query(
        `insert into sym_orchid_stock_logs
           (orchid_id, action, to_greenhouse_id, to_row_id, quantity, note)
         values ($1, 'in', $2, $3, $4, '初始化：由兰花原有库存迁移')`,
        [item.orchid_id, greenhouse_id, row_id, item.stock]
      )
    }
    console.log(`[migrate-warehouse] 已迁移原有库存：${seed.length} 个品种`)
  }

  // 死草累计数以流水为准回写，保证总览与品种数据一致
  const syncResult = await client.query(`
    update sym_orchids o
       set dead_stock = coalesce(
             (select sum(l.quantity) from sym_orchid_stock_logs l where l.orchid_id = o.id and l.action = 'dead'),
             0
           )
  `)
  console.log(`[migrate-warehouse] 死草累计已同步：${syncResult.rowCount} 个品种`)

  const { rows: stats } = await client.query(`
    select
      (select count(*) from sym_greenhouses) as greenhouses,
      (select count(*) from sym_greenhouse_rows) as rows,
      (select count(*) from sym_orchid_stock) as stocks,
      (select coalesce(sum(quantity), 0) from sym_orchid_stock) as quantity,
      (select coalesce(sum(dead_stock), 0) from sym_orchids) as dead_total
  `)
  console.log(
    `[migrate-warehouse] 完成：大棚 ${stats[0].greenhouses} · 排位 ${stats[0].rows} · 库位 ${stats[0].stocks} · 总盆数 ${stats[0].quantity} · 累计死草 ${stats[0].dead_total} 盆`
  )
} catch (error) {
  console.error('[migrate-warehouse] 失败：', error.message)
  process.exitCode = 1
} finally {
  await client.end()
}
