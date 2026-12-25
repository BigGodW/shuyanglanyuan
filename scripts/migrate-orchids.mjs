/**
 * 兰花模块数据库迁移（幂等，可重复执行）
 * 运行：npm run db:migrate:orchids 或 node --env-file=.env scripts/migrate-orchids.mjs
 *
 * 新增：
 *   sym_orchid_categories  兰花分类（兰种：春兰 / 蕙兰 / 建兰 …）
 *   sym_orchid_types       兰花类型（花型：梅瓣 / 荷瓣 / 水仙瓣 …）
 *   sym_orchids            兰花主表（商品式展示：价格 / 库存 / 多图 / 上架时间 …）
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
create table if not exists sym_orchid_categories (
  id         bigserial primary key,
  name       text not null unique,
  sort       integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists sym_orchid_types (
  id         bigserial primary key,
  name       text not null unique,
  sort       integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists sym_orchids (
  id           bigserial primary key,
  name         text not null,
  summary      text not null default '',
  content      text not null default '',
  cover        text not null default '',
  images       jsonb not null default '[]'::jsonb,
  category_id  bigint references sym_orchid_categories(id) on delete set null,
  type_id      bigint references sym_orchid_types(id) on delete set null,
  price        numeric(12, 2),
  price_text   text not null default '',
  stock        integer not null default 0,
  is_recommended boolean not null default false,
  status       text not null default 'draft' check (status in ('draft', 'published')),
  view_count   integer not null default 0,
  published_at timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index if not exists sym_orchids_status_idx on sym_orchids (status, published_at desc);
create index if not exists sym_orchids_category_idx on sym_orchids (category_id);
create index if not exists sym_orchids_type_idx on sym_orchids (type_id);
`

const defaultCategories = [
  { name: '春兰', sort: 0 },
  { name: '蕙兰', sort: 1 },
  { name: '建兰', sort: 2 },
  { name: '寒兰', sort: 3 },
  { name: '墨兰', sort: 4 },
  { name: '莲瓣兰', sort: 5 }
]

const defaultTypes = [
  { name: '梅瓣', sort: 0 },
  { name: '荷瓣', sort: 1 },
  { name: '水仙瓣', sort: 2 },
  { name: '蝶花', sort: 3 },
  { name: '素心', sort: 4 },
  { name: '奇花', sort: 5 },
  { name: '普通花', sort: 6 }
]

const samples = [
  {
    name: '宋梅',
    summary: '春兰传统名品，梅瓣代表，花型端正、香气清雅。',
    content:
      '<p>宋梅是春兰梅瓣的经典代表，历史悠久，花型端正稳重。外三瓣紧边起兜，捧瓣合抱，舌圆而短，花色翠绿带黄。</p><p>性喜凉爽通风，栽培宜用疏松透气的颗粒植料，花期冬末春初，香气清远悠长。</p>',
    category: '春兰',
    type: '梅瓣',
    price: null,
    price_text: '价格面议',
    stock: 3,
    images: []
  },
  {
    name: '大一品',
    summary: '蕙兰绿壳类梅瓣经典，株型挺拔，花守极佳。',
    content:
      '<p>大一品为蕙兰传统名品，属绿壳梅瓣。花茎细长挺拔，着花整齐，外瓣宽阔紧边，捧瓣软蚕蛾捧，花守好。</p><p>宜深厚疏松的植料，生长期需充足水肥，花期注意保持湿度。</p>',
    category: '蕙兰',
    type: '梅瓣',
    price: null,
    price_text: '价格面议',
    stock: 2,
    images: []
  },
  {
    name: '西神梅',
    summary: '春兰梅瓣名品，花型小巧精致，叶姿优美。',
    content:
      '<p>西神梅是春兰名品，花型小巧，外三瓣圆紧，捧瓣起兜，舌大圆。叶姿半垂，株型清秀，观赏价值高。</p>',
    category: '春兰',
    type: '梅瓣',
    price: null,
    price_text: '价格面议',
    stock: 0,
    images: []
  },
  {
    name: '素心建兰',
    summary: '花香清远，适合家庭养植，四季可赏。',
    content:
      '<p>素心建兰花色清雅，唇瓣素净无斑，香气浓郁。适应性较强，适合家庭阳台养植，管理得当可一年多次开花。</p>',
    category: '建兰',
    type: '素心',
    price: 280,
    price_text: '',
    stock: 12,
    images: []
  }
]

try {
  await client.connect()
  const { rows } = await client.query('select current_database() as db')
  console.log(`[migrate-orchids] 已连接：${rows[0].db}`)

  await client.query(ddl)
  console.log('[migrate-orchids] 表结构已就绪')

  for (const c of defaultCategories) {
    const { rowCount } = await client.query(
      `insert into sym_orchid_categories (name, sort) values ($1, $2) on conflict (name) do nothing`,
      [c.name, c.sort]
    )
    if (rowCount) console.log(`[migrate-orchids] 新建分类：${c.name}`)
  }

  for (const t of defaultTypes) {
    const { rowCount } = await client.query(
      `insert into sym_orchid_types (name, sort) values ($1, $2) on conflict (name) do nothing`,
      [t.name, t.sort]
    )
    if (rowCount) console.log(`[migrate-orchids] 新建类型：${t.name}`)
  }

  const { rows: catRows } = await client.query(`select id, name from sym_orchid_categories`)
  const catMap = new Map(catRows.map((r) => [r.name, r.id]))
  const { rows: typeRows } = await client.query(`select id, name from sym_orchid_types`)
  const typeMap = new Map(typeRows.map((r) => [r.name, r.id]))

  for (const s of samples) {
    const exists = await client.query(`select id from sym_orchids where name = $1`, [s.name])
    if (exists.rows.length) continue
    await client.query(
      `insert into sym_orchids
         (name, summary, content, cover, images, category_id, type_id, price, price_text, stock, status, published_at)
       values ($1, $2, $3, '', $4::jsonb, $5, $6, $7, $8, $9, 'published', now() - interval '3 days')`,
      [
        s.name,
        s.summary,
        s.content,
        JSON.stringify(s.images),
        catMap.get(s.category) || null,
        typeMap.get(s.type) || null,
        s.price,
        s.price_text,
        s.stock
      ]
    )
    console.log(`[migrate-orchids] 示例品种：${s.name}`)
  }

  const t = await client.query(
    `select (select count(*) from sym_orchid_categories) as cats,
            (select count(*) from sym_orchid_types) as types,
            (select count(*) from sym_orchids) as orchids`
  )
  console.log(
    `[migrate-orchids] 完成：分类 ${t.rows[0].cats} · 类型 ${t.rows[0].types} · 兰花 ${t.rows[0].orchids}`
  )
} catch (error) {
  console.error('[migrate-orchids] 失败：', error.message)
  process.exitCode = 1
} finally {
  await client.end()
}
