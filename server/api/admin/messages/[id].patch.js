/** 后台标记留言已读 / 回复 PATCH /api/admin/messages/:id */
export default defineEventHandler(async (event) => {
  requireStaff(event)
  await ensureMessagesTable()
  const id = Number(getRouterParam(event, 'id'))
  const { rows: found } = await dbQuery(`select * from sym_messages where id = $1`, [id])
  if (!found.length) throw createError({ statusCode: 404, message: '留言不存在' })
  const existing = found[0]

  const body = await readBody(event)
  const fields = []
  const params = []
  let idx = 1
  const set = (col, val) => {
    const at = fields.findIndex((f) => f.startsWith(`${col} = `))
    if (at >= 0) params[at] = val
    else {
      fields.push(`${col} = $${idx++}`)
      params.push(val)
    }
  }

  if (body?.reply !== undefined) {
    const reply = String(body.reply || '').trim().slice(0, 1000)
    set('reply', reply)
    if (reply) {
      set('replied_at', new Date().toISOString())
      set('status', 'replied')
    } else if (existing.status === 'replied') {
      set('status', 'read')
      set('replied_at', null)
    }
  } else if (body?.status !== undefined) {
    if (!['new', 'read', 'replied'].includes(body.status)) {
      throw createError({ statusCode: 400, message: '无效的留言状态' })
    }
    set('status', body.status)
  }

  if (!fields.length) return { ok: true, message: existing }
  params.push(id)
  const { rows } = await dbQuery(
    `update sym_messages set ${fields.join(', ')} where id = $${idx} returning *`,
    params
  )
  return { ok: true, message: rows[0] }
})
