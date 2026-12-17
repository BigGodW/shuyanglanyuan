import pg from 'pg'

const { Pool } = pg

let pool = null

/**
 * 获取（惰性创建）PostgreSQL 连接池，开发环境热更新时可复用。
 */
export function getDbPool() {
  if (pool) return pool

  const cfg = useRuntimeConfig().db

  pool = new Pool({
    host: cfg.host,
    port: Number(cfg.port) || 5432,
    user: cfg.user,
    password: cfg.password,
    database: cfg.database,
    max: Number(cfg.max) || 10,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 10_000
  })

  pool.on('error', (err) => {
    console.error('[pg] idle client error', err)
  })

  return pool
}

export function dbQuery(sql, params = []) {
  return getDbPool().query(sql, params)
}

/** 在同一连接上执行事务，保证库存扣减与流水记录原子性 */
export async function withDbTransaction(handler) {
  const client = await getDbPool().connect()
  try {
    await client.query('begin')
    const result = await handler(client)
    await client.query('commit')
    return result
  } catch (error) {
    await client.query('rollback')
    throw error
  } finally {
    client.release()
  }
}

/** 连通性探测，返回数据库版本与当前库名 */
export async function dbPing() {
  const { rows } = await dbQuery(
    'select version() as version, current_database() as database, now() as now'
  )
  return rows[0]
}
