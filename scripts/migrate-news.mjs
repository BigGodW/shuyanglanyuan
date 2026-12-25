/**
 * 新闻模块数据库迁移（幂等，可重复执行）
 * 运行：npm run db:migrate  或  node --env-file=.env scripts/migrate-news.mjs
 *
 * 新增：
 *   sym_news_categories  资讯分类
 *   sym_news_tags        资讯标签
 *   sym_news_tag_map     资讯-标签多对多
 *   sym_news 增加 category_id / author / view_count / is_recommended / is_hidden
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
create table if not exists sym_news_categories (
  id         bigserial primary key,
  name       text not null unique,
  sort       integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists sym_news_tags (
  id         bigserial primary key,
  name       text not null unique,
  created_at timestamptz not null default now()
);

alter table sym_news add column if not exists category_id bigint references sym_news_categories(id) on delete set null;
alter table sym_news add column if not exists author text not null default '';
alter table sym_news add column if not exists view_count integer not null default 0;
alter table sym_news add column if not exists is_recommended boolean not null default false;
alter table sym_news add column if not exists is_hidden boolean not null default false;

create table if not exists sym_news_tag_map (
  news_id bigint not null references sym_news(id) on delete cascade,
  tag_id  bigint not null references sym_news_tags(id) on delete cascade,
  primary key (news_id, tag_id)
);
create index if not exists sym_news_tag_map_tag_idx on sym_news_tag_map (tag_id);
create index if not exists sym_news_category_idx on sym_news (category_id);
`

const defaultCategories = [
  { name: '养护札记', sort: 0 },
  { name: '园内动态', sort: 1 },
  { name: '兰界见闻', sort: 2 },
  { name: '品种介绍', sort: 3 }
]

const defaultTags = ['春兰', '蕙兰', '建兰', '墨兰', '寒兰', '莲瓣兰', '养护', '翻盆']

const samples = [
  {
    title: '春兰花期管理要点：控水与通风',
    summary: '春季是春兰生长的关键期，合理控水与加强通风是开好花、防病害的基础。',
    content:
      '<p>春季气温回升，春兰结束休眠进入生长期。此时浇水应遵循"见干见湿"的原则，避免盆内长期积水导致烂根。</p><p>通风是另一关键。白天可适当开窗，让空气流通，既能降低叶面湿度减少病害，又能帮助植株积累养分。</p><p>花后及时剪除花梗，补充一次稀薄液肥，为新苗生长蓄力。</p>',
    category: '养护札记',
    tags: ['春兰', '养护'],
    author: '园主'
  },
  {
    title: '兰园春季翻盆记录',
    summary: '一年一度的翻盆季，检查根系、更换植料，为全年生长打好基础。',
    content:
      '<p>翻盆最好在气温稳定在 15℃ 左右时进行。脱盆后轻轻清理旧植料，检查根系，剪去空根与烂根。</p><p>新植料可选用颗粒植金石、仙土与树皮的混合配方，透气排水俱佳。上盆后置于阴凉通风处缓苗一周，再逐渐增加光照。</p>',
    category: '园内动态',
    tags: ['翻盆', '养护'],
    author: '园主'
  }
]

try {
  await client.connect()
  const { rows } = await client.query('select current_database() as db')
  console.log(`[migrate] 已连接：${rows[0].db}`)

  await client.query(ddl)
  console.log('[migrate] 表结构已就绪')

  // 分类种子
  for (const c of defaultCategories) {
    const { rowCount } = await client.query(
      `insert into sym_news_categories (name, sort) values ($1, $2) on conflict (name) do nothing`,
      [c.name, c.sort]
    )
    if (rowCount) console.log(`[migrate] 新建分类：${c.name}`)
  }

  // 标签种子
  const tagIdMap = new Map()
  for (const name of defaultTags) {
    const { rows: r } = await client.query(
      `insert into sym_news_tags (name) values ($1) on conflict (name) do update set name = excluded.name returning id, name`,
      [name]
    )
    tagIdMap.set(r[0].name, r[0].id)
  }
  console.log(`[migrate] 标签就绪：${defaultTags.length} 个`)

  // 示例文章（幂等：按标题去重）
  const { rows: catRows } = await client.query(`select id, name from sym_news_categories`)
  const catMap = new Map(catRows.map((r) => [r.name, r.id]))

  for (const s of samples) {
    const exists = await client.query(`select id from sym_news where title = $1`, [s.title])
    if (exists.rows.length) continue
    const { rows: ins } = await client.query(
      `insert into sym_news (title, summary, content, cover, category_id, author, status, published_at)
       values ($1, $2, $3, '', $4, $5, 'published', now() - interval '2 days')
       returning id`,
      [s.title, s.summary, s.content, catMap.get(s.category), s.author]
    )
    const newsId = ins[0].id
    for (const t of s.tags) {
      if (tagIdMap.has(t)) {
        await client.query(
          `insert into sym_news_tag_map (news_id, tag_id) values ($1, $2) on conflict do nothing`,
          [newsId, tagIdMap.get(t)]
        )
      }
    }
    console.log(`[migrate] 示例文章：${s.title}`)
  }

  const t = await client.query(
    `select (select count(*) from sym_news_categories) as cats,
            (select count(*) from sym_news_tags) as tags,
            (select count(*) from sym_news) as news`
  )
  console.log(`[migrate] 完成：分类 ${t.rows[0].cats} · 标签 ${t.rows[0].tags} · 资讯 ${t.rows[0].news}`)
} catch (error) {
  console.error('[migrate] 失败：', error.message)
  process.exitCode = 1
} finally {
  await client.end()
}
