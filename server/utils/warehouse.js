/**
 * 兰花仓库共享逻辑（Nitro 自动导入）。
 * 库存变更统一走事务：先校验库位与数量，再写流水，最后回写品种总库存。
 */

const ACTIONS = new Set(['in', 'out', 'dead', 'transfer'])

function toInt(value) {
  const n = Number(value)
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0
}

/** 大棚列表（含每排库存汇总） */
export async function listGreenhouses() {
  const { rows } = await dbQuery(`
    select g.id, g.name, g.code, g.sort, g.status,
           coalesce((select sum(s.quantity) from sym_orchid_stock s where s.greenhouse_id = g.id), 0)::int as quantity,
           (select count(distinct s.orchid_id) from sym_orchid_stock s where s.greenhouse_id = g.id)::int as varieties,
           coalesce(
             (
               select jsonb_agg(
                        jsonb_build_object(
                          'id', r.id,
                          'name', r.name,
                          'rowNo', r.row_no,
                          'quantity', (select coalesce(sum(s.quantity), 0) from sym_orchid_stock s where s.greenhouse_id = g.id and s.row_id = r.id),
                          'varieties', (select count(distinct s.orchid_id) from sym_orchid_stock s where s.greenhouse_id = g.id and s.row_id = r.id)
                        ) order by r.row_no
                      )
                 from sym_greenhouse_rows r
                where r.greenhouse_id = g.id
             ),
             '[]'::jsonb
           ) as rows
      from sym_greenhouses g
     order by g.sort asc, g.id asc
  `)
  return rows.map((row) => ({
    ...row,
    id: String(row.id),
    rows: (row.rows || []).map((item) => ({ ...item, id: String(item.id) }))
  }))
}

/** 仓库总览数字 */
export async function getWarehouseOverview() {
  const { rows } = await dbQuery(`
    select
      (select count(*)::int from sym_greenhouses) as greenhouses,
      (select count(*)::int from sym_greenhouse_rows) as rows,
      (select count(*)::int from sym_orchid_stock where quantity > 0) as locations,
      (select coalesce(sum(quantity), 0)::int from sym_orchid_stock) as quantity,
      (select count(*)::int from sym_orchid_stock_logs where action = 'dead') as "deadLogs",
      (select coalesce(sum(dead_stock), 0)::int from sym_orchids) as "deadTotal"
  `)
  return rows[0]
}

/** 指定品种当前实际存放的启用库位（供出库/迁移来源选择） */
export async function listOrchidLocations(orchidId) {
  const id = Number(orchidId)
  if (!id) return []
  const { rows } = await dbQuery(
    `
      select g.id, g.name, g.sort,
             coalesce(
               jsonb_agg(
                 jsonb_build_object(
                   'id', r.id,
                   'name', r.name,
                   'rowNo', r.row_no,
                   'quantity', s.quantity
                 ) order by r.row_no
               ),
               '[]'::jsonb
             ) as rows
        from sym_orchid_stock s
        join sym_greenhouses g on g.id = s.greenhouse_id
        join sym_greenhouse_rows r on r.id = s.row_id
       where s.orchid_id = $1 and s.quantity > 0 and g.status = 'active'
       group by g.id, g.name, g.sort
       order by g.sort asc, g.id asc
    `,
    [id]
  )
  return rows.map((row) => ({
    ...row,
    id: String(row.id),
    rows: (row.rows || []).map((item) => ({ ...item, id: String(item.id) }))
  }))
}

/** 库存明细（分页） */
export async function listOrchidStock(filters = {}) {
  const page = Math.max(1, parseInt(filters.page, 10) || 1)
  const pageSize = Math.min(100, Math.max(1, parseInt(filters.pageSize, 10) || 20))
  const where = []
  const params = []
  let idx = 1

  if (filters.orchid) {
    where.push(`s.orchid_id = $${idx++}`)
    params.push(Number(filters.orchid))
  }
  if (filters.greenhouse) {
    where.push(`s.greenhouse_id = $${idx++}`)
    params.push(Number(filters.greenhouse))
  }
  if (filters.row) {
    where.push(`s.row_id = $${idx++}`)
    params.push(Number(filters.row))
  }
  if (filters.q) {
    where.push(`(o.name ilike $${idx} or g.name ilike $${idx} or r.name ilike $${idx})`)
    params.push(`%${filters.q}%`)
    idx++
  }
  const whereSql = where.length ? `where ${where.join(' and ')}` : ''
  const fromSql = `
    from sym_orchid_stock s
    join sym_orchids o on o.id = s.orchid_id
    join sym_greenhouses g on g.id = s.greenhouse_id
    join sym_greenhouse_rows r on r.id = s.row_id
    left join sym_orchid_categories c on c.id = o.category_id
    left join sym_orchid_types t on t.id = o.type_id
  `
  const cteSql = `
    with matched as (
      select o.id as orchid_id, o.name as orchid_name, o.cover as orchid_cover,
             coalesce(c.name, '') as category_name, coalesce(t.name, '') as type_name,
             g.id as greenhouse_id, g.name as greenhouse_name, g.sort as greenhouse_sort,
             r.id as row_id, r.name as row_name, r.row_no,
             s.quantity, s.updated_at
      ${fromSql} ${whereSql}
    ), location_totals as (
      select category_name, type_name, orchid_name,
             greenhouse_id, greenhouse_name, greenhouse_sort,
             row_id, row_name, row_no,
             sum(quantity)::int as quantity, max(updated_at) as updated_at
        from matched
       group by category_name, type_name, orchid_name, greenhouse_id,
                greenhouse_name, greenhouse_sort, row_id, row_name, row_no
    )
  `
  const representativeSql = `
    m.orchid_name = lt.orchid_name
    and m.category_name = lt.category_name
    and m.type_name = lt.type_name
  `
  const selectSql = `
    select lt.category_name, lt.type_name, lt.orchid_name,
           (select min(m.orchid_id) from matched m where ${representativeSql}) as orchid_id,
           (select m.orchid_cover from matched m where ${representativeSql} order by m.orchid_id limit 1) as orchid_cover,
           sum(lt.quantity)::int as quantity,
           count(*)::int as location_count,
           max(lt.updated_at) as updated_at,
           coalesce(
             jsonb_agg(
               jsonb_build_object(
                 'greenhouseId', lt.greenhouse_id,
                 'greenhouseName', lt.greenhouse_name,
                 'rowId', lt.row_id,
                 'rowName', lt.row_name,
                 'quantity', lt.quantity
               ) order by lt.greenhouse_sort asc, lt.row_no asc, lt.greenhouse_id asc, lt.row_id asc
             ),
             '[]'::jsonb
           ) as locations
      from location_totals lt
     group by lt.category_name, lt.type_name, lt.orchid_name
  `

  const { rows: countRows } = await dbQuery(
    `select count(distinct coalesce(c.name, '') || '|' || coalesce(t.name, '') || '|' || o.name)::int as total ${fromSql} ${whereSql}`,
    params
  )
  const total = countRows[0]?.total || 0
  const { rows } = await dbQuery(
    `${cteSql} ${selectSql}
      order by lt.category_name asc, lt.orchid_name asc, lt.type_name asc
      limit $${idx++} offset $${idx++}`,
    [...params, pageSize, (page - 1) * pageSize]
  )

  return {
    items: rows.map((row) => ({
      id: String(row.orchid_id),
      quantity: Number(row.quantity) || 0,
      locationCount: Number(row.location_count) || 0,
      updated_at: row.updated_at,
      orchid: {
        id: String(row.orchid_id),
        name: row.orchid_name,
        cover: row.orchid_cover,
        category: row.category_name || '',
        type: row.type_name || ''
      },
      locations: (row.locations || []).map((location) => ({
        greenhouse: { id: String(location.greenhouseId), name: location.greenhouseName },
        row: { id: String(location.rowId), name: location.rowName },
        quantity: Number(location.quantity) || 0
      }))
    })),
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize))
  }
}

/** 操作流水（分页） */
export async function listStockLogs(filters = {}) {
  const page = Math.max(1, parseInt(filters.page, 10) || 1)
  const pageSize = Math.min(100, Math.max(1, parseInt(filters.pageSize, 10) || 20))
  const where = []
  const params = []
  let idx = 1

  if (filters.action) {
    where.push(`l.action = $${idx++}`)
    params.push(filters.action)
  }
  if (filters.orchid) {
    where.push(`l.orchid_id = $${idx++}`)
    params.push(Number(filters.orchid))
  }
  if (filters.greenhouse) {
    where.push(
      `(l.from_greenhouse_id = $${idx} or l.to_greenhouse_id = $${idx})`
    )
    params.push(Number(filters.greenhouse))
    idx++
  }
  const whereSql = where.length ? `where ${where.join(' and ')}` : ''
  const fromSql = `
    from sym_orchid_stock_logs l
    left join sym_orchids o on o.id = l.orchid_id
    left join sym_greenhouses fg on fg.id = l.from_greenhouse_id
    left join sym_greenhouse_rows fr on fr.id = l.from_row_id
    left join sym_greenhouses tg on tg.id = l.to_greenhouse_id
    left join sym_greenhouse_rows tr on tr.id = l.to_row_id
  `
  const selectSql = `
    select l.id, l.action, l.quantity, l.note, l.operator, l.created_at,
           o.id as orchid_id, o.name as orchid_name,
           fg.name as from_greenhouse, fr.name as from_row,
           tg.name as to_greenhouse, tr.name as to_row
  `
  const { rows: countRows } = await dbQuery(
    `select count(*)::int as total ${fromSql} ${whereSql}`,
    params
  )
  const total = countRows[0]?.total || 0
  const { rows } = await dbQuery(
    `${selectSql} ${fromSql} ${whereSql}
      order by l.created_at desc, l.id desc
      limit $${idx++} offset $${idx++}`,
    [...params, pageSize, (page - 1) * pageSize]
  )
  return {
    items: rows.map((row) => ({
      id: String(row.id),
      action: row.action,
      quantity: Number(row.quantity) || 0,
      note: row.note || '',
      operator: row.operator || '',
      created_at: row.created_at,
      orchid: row.orchid_id ? { id: String(row.orchid_id), name: row.orchid_name } : null,
      from: row.from_greenhouse ? `${row.from_greenhouse} ${row.from_row || ''}`.trim() : '',
      to: row.to_greenhouse ? `${row.to_greenhouse} ${row.to_row || ''}`.trim() : ''
    })),
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize))
  }
}

async function assertLocation(client, greenhouseId, rowId) {
  const { rows } = await client.query(
    `select r.id
       from sym_greenhouse_rows r
       join sym_greenhouses g on g.id = r.greenhouse_id
      where r.id = $1 and r.greenhouse_id = $2 and g.status = 'active'`,
    [rowId, greenhouseId]
  )
  if (!rows.length) throw createError({ statusCode: 400, message: '大棚或排位不存在/已停用' })
}

async function syncOrchidStock(client, orchidId) {
  await client.query(
    `update sym_orchids
        set stock = coalesce((select sum(quantity) from sym_orchid_stock where orchid_id = $1), 0),
            dead_stock = coalesce(
              (select sum(quantity) from sym_orchid_stock_logs where orchid_id = $1 and action = 'dead'),
              0
            ),
            updated_at = now()
      where id = $1`,
    [orchidId]
  )
}

/**
 * 库存变更（事务）
 * payload: { action, orchidId, fromGreenhouseId, fromRowId, toGreenhouseId, toRowId, quantity, note, operator }
 */
export async function changeOrchidStock(payload) {
  const action = String(payload.action || '')
  if (!ACTIONS.has(action)) throw createError({ statusCode: 400, message: '无效的操作类型' })

  const quantity = toInt(payload.quantity)
  if (!quantity) throw createError({ statusCode: 400, message: '数量必须为正整数' })

  const orchidId = Number(payload.orchidId)
  const { rows: orchidRows } = await dbQuery(`select id from sym_orchids where id = $1`, [orchidId])
  if (!orchidRows.length) throw createError({ statusCode: 400, message: '兰花品种不存在' })

  const fromGH = Number(payload.fromGreenhouseId) || 0
  const fromRow = Number(payload.fromRowId) || 0
  const toGH = Number(payload.toGreenhouseId) || 0
  const toRow = Number(payload.toRowId) || 0
  const note = String(payload.note || '').slice(0, 200)
  const operator = String(payload.operator || '').slice(0, 60)

  if (action === 'in' || action === 'transfer') {
    if (!toGH || !toRow) throw createError({ statusCode: 400, message: '请选择目标大棚和排位' })
  }
  if (action === 'out' || action === 'dead' || action === 'transfer') {
    if (!fromGH || !fromRow) throw createError({ statusCode: 400, message: '请选择来源大棚和排位' })
  }

  return withDbTransaction(async (client) => {
    if (action === 'in') {
      await assertLocation(client, toGH, toRow)
      await client.query(
        `insert into sym_orchid_stock (orchid_id, greenhouse_id, row_id, quantity)
         values ($1, $2, $3, $4)
         on conflict (orchid_id, greenhouse_id, row_id)
         do update set quantity = sym_orchid_stock.quantity + excluded.quantity, updated_at = now()`,
        [orchidId, toGH, toRow, quantity]
      )
    } else if (action === 'out' || action === 'dead') {
      await assertLocation(client, fromGH, fromRow)
      const { rowCount } = await client.query(
        `update sym_orchid_stock
            set quantity = quantity - $4, updated_at = now()
          where orchid_id = $1 and greenhouse_id = $2 and row_id = $3 and quantity >= $4`,
        [orchidId, fromGH, fromRow, quantity]
      )
      if (!rowCount) throw createError({ statusCode: 409, message: '该库位库存不足' })
    } else {
      if (fromGH === toGH && fromRow === toRow) {
        throw createError({ statusCode: 400, message: '来源与目标库位不能相同' })
      }
      await assertLocation(client, fromGH, fromRow)
      await assertLocation(client, toGH, toRow)
      const { rowCount } = await client.query(
        `update sym_orchid_stock
            set quantity = quantity - $4, updated_at = now()
          where orchid_id = $1 and greenhouse_id = $2 and row_id = $3 and quantity >= $4`,
        [orchidId, fromGH, fromRow, quantity]
      )
      if (!rowCount) throw createError({ statusCode: 409, message: '来源库位库存不足' })
      await client.query(
        `insert into sym_orchid_stock (orchid_id, greenhouse_id, row_id, quantity)
         values ($1, $2, $3, $4)
         on conflict (orchid_id, greenhouse_id, row_id)
         do update set quantity = sym_orchid_stock.quantity + excluded.quantity, updated_at = now()`,
        [orchidId, toGH, toRow, quantity]
      )
    }

    await client.query(
      `insert into sym_orchid_stock_logs
         (orchid_id, action, from_greenhouse_id, from_row_id, to_greenhouse_id, to_row_id,
          quantity, note, operator)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [
        orchidId,
        action,
        action === 'in' ? null : fromGH || null,
        action === 'in' ? null : fromRow || null,
        action === 'out' || action === 'dead' ? null : toGH || null,
        action === 'out' || action === 'dead' ? null : toRow || null,
        quantity,
        note,
        operator
      ]
    )

    await syncOrchidStock(client, orchidId)

    const { rows } = await client.query(
      `select stock::int as total, dead_stock::int as deadTotal from sym_orchids where id = $1`,
      [orchidId]
    )
    return { ok: true, action, quantity, total: rows[0].total, deadTotal: rows[0].deadTotal }
  })
}
