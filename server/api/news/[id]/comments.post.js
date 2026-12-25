/**
 * 发表文章评论 / 回复（昵称由服务端确定，不允许客户端自定义）
 * - 登录用户：取微信昵称（wx_nickname）或账号昵称
 * - 匿名用户：按 IP 地区生成「[地区]+兰友」
 * - 是否审核由后台 comments.reviewEnabled 决定
 * POST /api/news/:id/comments
 * body: { content, parent_id, source }
 */
const MIN_INTERVAL_MS = 30_000
const recent = new Map()

export default defineEventHandler(async (event) => {
  await ensureCommentsTable()
  const newsId = Number(getRouterParam(event, 'id'))
  if (!newsId) throw createError({ statusCode: 400, message: '无效的文章 id' })

  const { rows: newsRows } = await dbQuery(
    `select id, status, published_at from sym_news where id = $1`,
    [newsId]
  )
  const news = newsRows[0]
  if (!news || news.status !== 'published' || !news.published_at) {
    throw createError({ statusCode: 404, message: '文章不存在或未发布' })
  }

  const body = await readBody(event)
  const user = currentUser(event)
  const content = String(body?.content || '').trim().slice(0, 1000)
  const source = body?.source === 'miniprogram' ? 'miniprogram' : 'web'

  if (!content) throw createError({ statusCode: 400, message: '请填写评论内容' })
  if (content.length < 2) throw createError({ statusCode: 400, message: '评论内容太短' })

  let ip = ''
  try {
    ip = String(getRequestIP(event, { xForwardedFor: true }) || '').slice(0, 64)
  } catch {}

  // 简单限流：同 IP 30 秒内仅允许一条
  const now = Date.now()
  if (ip) {
    if (recent.size > 3000) {
      for (const [k, t] of recent) if (now - t > MIN_INTERVAL_MS) recent.delete(k)
    }
    const last = recent.get(ip)
    if (last && now - last < MIN_INTERVAL_MS) {
      throw createError({ statusCode: 429, message: '评论过于频繁，请稍后再试' })
    }
  }

  // 处理回复：统一挂到顶层评论下（两层结构），并记录被回复人
  let parentId = null
  let replyTo = ''
  if (body?.parent_id !== undefined && body?.parent_id !== null && body?.parent_id !== '') {
    const targetId = Number(body.parent_id)
    const { rows: targets } = await dbQuery(
      `select id, parent_id, author, status, news_id from sym_comments where id = $1`,
      [targetId]
    )
    const target = targets[0]
    if (!target || Number(target.news_id) !== newsId || target.status !== 'approved') {
      throw createError({ statusCode: 400, message: '回复的评论不存在或未通过审核' })
    }
    if (target.parent_id) {
      // 回复的是某条子回复 -> 挂到同一顶层评论下，并标注被回复人
      parentId = target.parent_id
      replyTo = target.author
    } else {
      parentId = target.id
      replyTo = ''
    }
  }

  // 昵称由服务端决定：登录用户取微信昵称/账号昵称，匿名用户按 IP 地区生成，忽略客户端传入的 author
  let author = ''
  if (user?.id) {
    const { rows: userRows } = await dbQuery(
      `select wx_nickname, nickname, username from sym_users where id = $1`,
      [user.id]
    )
    const u = userRows[0]
    author = String(u?.wx_nickname || u?.nickname || u?.username || '').trim().slice(0, 40)
  }
  if (!author) author = await anonymousCommentAuthor(ip)

  const settings = await getSiteSettings()
  const reviewEnabled = settings.comments?.reviewEnabled !== false
  const status = reviewEnabled ? 'pending' : 'approved'

  await dbQuery(
    `insert into sym_comments (news_id, parent_id, author, reply_to, content, status, source, user_id, ip)
     values ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
    [newsId, parentId, author, replyTo, content, status, source, user?.id || null, ip]
  )
  if (ip) recent.set(ip, now)

  return {
    ok: true,
    status,
    author,
    message: reviewEnabled ? '评论已提交，审核通过后显示' : '评论发布成功'
  }
})
