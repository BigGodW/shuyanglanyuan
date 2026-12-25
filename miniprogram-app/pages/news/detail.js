const { request, toastError, formatDate, getSession, loginByWechat } = require('../../utils/request.js')

function formatDateTime(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  if (isNaN(d.getTime())) return ''
  const p = (n) => String(n).padStart(2, '0')
  return `${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
}

function decorateComment(c) {
  return {
    ...c,
    timeText: formatDateTime(c.created_at),
    initial: String(c.author || '兰').slice(0, 1),
    replies: (c.replies || []).map((r) => ({
      ...r,
      timeText: formatDateTime(r.created_at)
    }))
  }
}

Page({
  data: {
    news: null,
    related: [],
    dateText: '',
    loading: true,
    comments: [],
    commentTotal: 0,
    commentLoading: true,
    commentLoadingMore: false,
    commentHasMore: false,
    commentPage: 1,
    commentPageSize: 5,
    commentTotalTop: 0,
    commentSubmitting: false,
    showCommentForm: false,
    showLoginTip: false,
    loginLoading: false,
    anonymousMode: false,
    loggedIn: false,
    displayName: '兰友',
    displayInitial: '兰',
    displayAvatar: '',
    anonymousName: '兰友',
    content: '',
    replyTarget: null,
    pendingReply: null,
    focusContent: false,
    commentReviewEnabled: true,
    commentPlaceholder: '说说您的看法，审核通过后显示',
    commentTip: '评论需审核通过后公开显示'
  },

  onLoad(options) {
    this.newsId = options.id
    if (!this.newsId) {
      this.setData({ loading: false, commentLoading: false })
      return
    }
    request('/api/news/' + this.newsId).then((res) => {
      const news = res.news || {}
      this.setData({
        news,
        related: (res.related || []).map((n) => ({ ...n, dateText: formatDate(n.published_at) })),
        dateText: formatDate(news.published_at),
        loading: false
      })
      wx.setNavigationBarTitle({ title: news.title || '资讯详情' })
    }).catch((err) => {
      this.setData({ loading: false })
      toastError(err, '资讯加载失败')
    })

    this.applySession()
    this.loadComments()
    request('/api/site').then((res) => {
      const reviewEnabled = !(res && res.settings && res.settings.comments && res.settings.comments.reviewEnabled === false)
      this.setData({
        commentReviewEnabled: reviewEnabled,
        commentPlaceholder: reviewEnabled ? '说说您的看法，审核通过后显示' : '说说您的看法…',
        commentTip: reviewEnabled ? '评论需审核通过后公开显示' : ''
      })
    }).catch(() => {})
  },

  onShow() {
    this.applySession()
  },

  applySession(sessionUser) {
    const user = sessionUser || getSession().user
    const loggedIn = !!user
    const displayName = loggedIn ? (user.nickname || user.username || '兰友') : this.data.anonymousName
    this.setData({
      loggedIn,
      displayName,
      displayInitial: String(displayName || '兰').slice(0, 1),
      displayAvatar: loggedIn ? (user.avatar || '') : '',
      anonymousMode: false
    })
  },

  loadComments(reset) {
    if (!this.newsId) return
    const isReset = reset !== false
    const page = isReset ? 1 : this.data.commentPage + 1
    if (isReset) this.setData({ commentLoading: true })
    else this.setData({ commentLoadingMore: true })
    request('/api/news/' + this.newsId + '/comments', { page: page }).then((res) => {
      const batch = (res.items || []).map(decorateComment)
      const items = isReset ? batch : (this.data.comments || []).concat(batch)
      const total = items.reduce((sum, c) => sum + 1 + (c.replies ? c.replies.length : 0), 0)
      const patch = {
        comments: items,
        commentTotal: total,
        commentLoading: false,
        commentLoadingMore: false,
        commentHasMore: !!(res && res.hasMore),
        commentPage: (res && res.page) || page,
        commentTotalTop: (res && res.total) || 0
      }
      if (res && res.pageSize) patch.commentPageSize = res.pageSize
      if (res && res.anonymousName) {
        patch.anonymousName = res.anonymousName
        if (!this.data.loggedIn) {
          patch.displayName = res.anonymousName
          patch.displayInitial = String(res.anonymousName || '兰').slice(0, 1)
        }
      }
      this.setData(patch)
    }).catch(() => {
      this.setData({
        comments: isReset ? [] : this.data.comments,
        commentTotal: isReset ? 0 : this.data.commentTotal,
        commentTotalTop: isReset ? 0 : this.data.commentTotalTop,
        commentLoading: false,
        commentLoadingMore: false,
        commentHasMore: false
      })
    })
  },

  loadMoreComments() {
    if (!this.data.commentHasMore || this.data.commentLoadingMore) return
    this.loadComments(false)
  },

  onContentInput(e) {
    this.setData({ content: e.detail.value })
  },

  onContentBlur() {
    this.setData({ focusContent: false })
  },

  requireIdentity(target) {
    if (!this.data.loggedIn && !this.data.anonymousMode) {
      this.setData({ showLoginTip: true, pendingReply: target })
      return
    }
    this.setData({
      showCommentForm: true,
      replyTarget: target,
      focusContent: !!target
    })
  },

  openCommentForm() {
    this.requireIdentity(null)
  },

  closeCommentForm() {
    this.setData({ showCommentForm: false, replyTarget: null, focusContent: false })
  },

  startReply(e) {
    const { targetId, label, replyTo } = e.currentTarget.dataset
    this.requireIdentity({ targetId, label: label || replyTo || '', replyTo: replyTo || '' })
  },

  cancelReply() {
    this.setData({ replyTarget: null, focusContent: false })
  },

  onWechatLogin() {
    if (this.data.loginLoading) return
    this.setData({ loginLoading: true })
    loginByWechat().then((res) => {
      this.applySession(res.user)
      this.setData({ showLoginTip: false })
      this.requireIdentity(this.data.pendingReply)
      wx.showToast({ title: '登录成功', icon: 'success' })
    }).catch((err) => {
      toastError(err, '微信授权失败')
    }).then(() => {
      this.setData({ loginLoading: false })
    })
  },

  skipLogin() {
    this.setData({ showLoginTip: false, anonymousMode: true })
    this.requireIdentity(this.data.pendingReply)
  },

  closeLoginTip() {
    this.setData({ showLoginTip: false, pendingReply: null })
  },

  noop() {},

  submitComment() {
    if (this.data.commentSubmitting) return
    const content = (this.data.content || '').trim()
    if (content.length < 2) {
      wx.showToast({ title: '请填写评论内容', icon: 'none' })
      return
    }
    this.setData({ commentSubmitting: true })
    request('/api/news/' + this.newsId + '/comments', {
      content,
      parent_id: this.data.replyTarget ? this.data.replyTarget.targetId : null,
      source: 'miniprogram'
    }, 'POST').then((res) => {
      const fallback = this.data.commentReviewEnabled ? '评论已提交，审核通过后显示' : '评论发布成功'
      wx.showToast({ title: (res && res.message) || fallback, icon: 'none', duration: 2400 })
      this.setData({ content: '', replyTarget: null, focusContent: false, showCommentForm: false })
      this.loadComments()
    }).catch((err) => {
      toastError(err, '提交失败，请稍后重试')
    }).then(() => {
      this.setData({ commentSubmitting: false })
    })
  },

  onShareAppMessage() {
    const n = this.data.news || {}
    return {
      title: n.title || '资讯动态 · 蜀杨兰园',
      path: '/pages/news/detail?id=' + n.id,
      imageUrl: n.cover || ''
    }
  },

  onShareTimeline() {
    const n = this.data.news || {}
    return {
      title: n.title || '资讯动态 · 蜀杨兰园',
      query: 'id=' + n.id,
      imageUrl: n.cover || ''
    }
  },

  goDetail(e) {
    wx.redirectTo({ url: '/pages/news/detail?id=' + e.currentTarget.dataset.id })
  },

  goList() {
    wx.navigateBack({ delta: 1 })
  }
})
