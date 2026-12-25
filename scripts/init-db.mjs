/**
 * 初始化基础表结构 + 初始账号
 * 运行：npm run db:init
 */
import pg from 'pg'
import crypto from 'node:crypto'

const { Client } = pg

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex')
  const hash = crypto.scryptSync(password, salt, 64).toString('hex')
  return `scrypt$${salt}$${hash}`
}

const client = new Client({
  host: process.env.NUXT_DB_HOST,
  port: Number(process.env.NUXT_DB_PORT || 5432),
  user: process.env.NUXT_DB_USER,
  password: process.env.NUXT_DB_PASSWORD,
  database: process.env.NUXT_DB_DATABASE,
  connectionTimeoutMillis: 10_000
})

const schema = `
create table if not exists sym_users (
  id            bigserial primary key,
  username      text not null unique,
  password_hash text not null,
  nickname      text not null default '',
  role          text not null default 'user' check (role in ('admin', 'editor', 'user')),
  status        text not null default 'active' check (status in ('active', 'disabled')),
  openid        text,
  wx_nickname   text not null default '',
  wx_avatar     text not null default '',
  created_at    timestamptz not null default now(),
  last_login_at timestamptz
);
create unique index if not exists sym_users_openid_uidx on sym_users (openid) where openid is not null;

create table if not exists sym_sessions (
  sid           text primary key,
  user_id       bigint references sym_users(id) on delete set null,
  role          text not null default 'guest',
  ip            text not null default '',
  ua            text not null default '',
  last_path     text not null default '',
  pv            integer not null default 0,
  first_seen_at timestamptz not null default now(),
  last_seen_at  timestamptz not null default now()
);

create index if not exists sym_sessions_last_seen_idx on sym_sessions (last_seen_at desc);

create table if not exists sym_visits (
  id         bigserial primary key,
  sid        text not null,
  user_id    bigint,
  role       text not null default 'guest',
  path       text not null default '/',
  referer    text not null default '',
  ip         text not null default '',
  ua         text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists sym_visits_created_idx on sym_visits (created_at desc);
create index if not exists sym_visits_sid_idx on sym_visits (sid);

create table if not exists sym_site_settings (
  key         text primary key,
  value       jsonb not null default '{}'::jsonb,
  updated_at  timestamptz not null default now()
);

create table if not exists sym_media (
  id          bigserial primary key,
  key         text not null unique,
  url         text not null,
  name        text,
  size        bigint not null default 0,
  mime        text not null default '',
  created_at  timestamptz not null default now()
);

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

create table if not exists sym_news (
  id           bigserial primary key,
  title        text not null,
  summary      text not null default '',
  content      text not null default '',
  cover        text not null default '',
  category_id  bigint references sym_news_categories(id) on delete set null,
  author       text not null default '',
  is_recommended boolean not null default false,
  is_hidden    boolean not null default false,
  status       text not null default 'draft',
  view_count   integer not null default 0,
  published_at timestamptz,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create index if not exists sym_news_status_idx on sym_news (status, published_at desc);
create index if not exists sym_news_category_idx on sym_news (category_id);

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
create index if not exists sym_messages_created_idx on sym_messages (created_at desc);

create table if not exists sym_news_tag_map (
  news_id bigint not null references sym_news(id) on delete cascade,
  tag_id  bigint not null references sym_news_tags(id) on delete cascade,
  primary key (news_id, tag_id)
);
create index if not exists sym_news_tag_map_tag_idx on sym_news_tag_map (tag_id);

insert into sym_site_settings (key, value)
values ('site', '{"name":"蜀杨兰园","slogan":"蜀中兰韵 · 一叶知春"}'::jsonb)
on conflict (key) do nothing;
`

const seeds = [
  {
    username: process.env.NUXT_ADMIN_USERNAME || 'admin',
    password: process.env.NUXT_ADMIN_PASSWORD || 'admin123',
    nickname: '园主',
    role: 'admin'
  },
  {
    username: process.env.NUXT_EDITOR_USERNAME || 'editor',
    password: process.env.NUXT_EDITOR_PASSWORD || 'editor123',
    nickname: '内容编辑',
    role: 'editor'
  },
  {
    username: process.env.NUXT_USER_USERNAME || 'user',
    password: process.env.NUXT_USER_PASSWORD || 'user123',
    nickname: '兰友',
    role: 'user'
  }
]

try {
  await client.connect()
  const { rows } = await client.query('select current_database() as db, version() as v')
  console.log(`[db] 已连接：${rows[0].db}`)
  console.log(`[db] ${String(rows[0].v).split(' ').slice(0, 2).join(' ')}`)

  await client.query(schema)

  for (const seed of seeds) {
    const { rowCount } = await client.query(
      `insert into sym_users (username, password_hash, nickname, role)
       values ($1, $2, $3, $4)
       on conflict (username) do nothing`,
      [seed.username, hashPassword(seed.password), seed.nickname, seed.role]
    )
    console.log(`[db] 账号 ${seed.username}（${seed.role}）${rowCount ? '已创建' : '已存在，跳过'}`)
  }

  const tables = await client.query(
    `select table_name from information_schema.tables
      where table_schema = 'public' and table_name like 'sym_%'
      order by table_name`
  )
  console.log('[db] 表结构就绪：', tables.rows.map((r) => r.table_name).join(', '))
} catch (error) {
  console.error('[db] 初始化失败：', error.message)
  process.exitCode = 1
} finally {
  await client.end()
}
