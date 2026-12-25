const { request, toastError, formatDate } = require('../../utils/request.js')

Page({
  data: {
    categories: [],
    tags: [],
    category: '',
    tag: '',
    keyword: '',
    appliedKeyword: '',
    items: [],
    total: 0,
    page: 1,
    totalPages: 1,
    loading: true,
    loadingMore: false
  },

  onLoad(options) {
    Promise.all([
      request('/api/news/categories'),
      request('/api/news/tags')
    ]).then(([c, t]) => {
      this.setData({ categories: c.categories || [], tags: t.tags || [] })
    }).catch(() => {})
    this.setData({
      category: options.category || '',
      tag: options.tag || ''
    })
    this.loadList(1)
  },

  onPullDownRefresh() {
    this.loadList(1).finally(() => wx.stopPullDownRefresh())
  },

  onReachBottom() {
    if (this.data.page < this.data.totalPages && !this.data.loadingMore) {
      this.loadList(this.data.page + 1)
    }
  },

  onShareAppMessage() {
    return { title: '资讯动态 · 蜀杨兰园', path: '/pages/news/index' }
  },

  async loadList(page) {
    if (page === 1) this.setData({ loading: true })
    else this.setData({ loadingMore: true })
    try {
      // 每页条数由后台 news.pageSize 控制，不传 pageSize 即使用后台设置
      const res = await request('/api/news', {
        page,
        category: this.data.category || undefined,
        tag: this.data.tag || undefined,
        q: this.data.appliedKeyword || undefined
      })
      const pageSize = res.pageSize || 9
      const totalPages = Math.max(1, Math.ceil((res.total || 0) / pageSize))
      const incoming = (res.items || []).map((n) => ({ ...n, dateText: formatDate(n.published_at) }))
      this.setData({
        items: page === 1 ? incoming : this.data.items.concat(incoming),
        total: res.total || 0,
        page,
        totalPages,
        loading: false,
        loadingMore: false
      })
    } catch (err) {
      this.setData({ loading: false, loadingMore: false })
      toastError(err, '列表加载失败')
    }
  },

  onKeywordInput(e) {
    this.setData({ keyword: e.detail.value })
  },

  applySearch() {
    this.setData({ appliedKeyword: this.data.keyword.trim() })
    this.loadList(1)
  },

  selectCategory(e) {
    const id = e.currentTarget.dataset.id || ''
    this.setData({ category: this.data.category === id && id ? '' : id })
    this.loadList(1)
  },

  selectTag(e) {
    const id = e.currentTarget.dataset.id || ''
    this.setData({ tag: this.data.tag === id ? '' : id })
    this.loadList(1)
  },

  clearFilters() {
    this.setData({ category: '', tag: '', keyword: '', appliedKeyword: '' })
    this.loadList(1)
  },

  goDetail(e) {
    wx.navigateTo({ url: '/pages/news/detail?id=' + e.currentTarget.dataset.id })
  }
})
