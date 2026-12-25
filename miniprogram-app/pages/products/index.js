const { request, toastError, priceLabel, getSession } = require('../../utils/request.js')

Page({
  data: {
    categories: [],
    types: [],
    category: '',
    type: '',
    keyword: '',
    appliedKeyword: '',
    items: [],
    total: 0,
    page: 1,
    totalPages: 1,
    loading: true,
    loadingMore: false,
    showStock: true
  },

  onShow() {
    const { sid, user } = getSession()
    const role = (user && user.role) || ''
    if (sid !== this._lastSid || role !== this._lastRole) {
      this._lastSid = sid
      this._lastRole = role
      if (this.data.items) this.loadList(1)
    }
  },

  onLoad(options) {
    const { sid, user } = getSession()
    this._lastSid = sid
    this._lastRole = (user && user.role) || ''
    const mini = getApp().getMiniSettings()
    if (mini.showStock !== undefined) this.setData({ showStock: mini.showStock !== false })
    Promise.all([
      request('/api/orchids/categories'),
      request('/api/orchids/types')
    ]).then(([c, t]) => {
      this.setData({ categories: c.categories || [], types: t.types || [] })
    }).catch(() => {})
    this.setData({
      category: options.category || '',
      type: options.type || ''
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
    return { title: '兰花品种 · 蜀杨兰园', path: '/pages/products/index' }
  },

  async loadList(page) {
    if (page === 1) this.setData({ loading: true })
    else this.setData({ loadingMore: true })
    try {
      const mini = getApp().getMiniSettings()
      if (mini.showStock !== undefined) this.setData({ showStock: mini.showStock !== false })
      // 每页条数由后台 products.pageSize 控制，不传 pageSize 即使用后台设置
      const res = await request('/api/orchids', {
        page,
        category: this.data.category || undefined,
        type: this.data.type || undefined,
        q: this.data.appliedKeyword || undefined
      })
      const incoming = (res.items || []).map((o) => ({ ...o, priceLabel: priceLabel(o) }))
      const pageSize = res.pageSize || 12
      const totalPages = Math.max(1, Math.ceil((res.total || 0) / pageSize))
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

  clearSearch() {
    this.setData({ keyword: '', appliedKeyword: '' })
    this.loadList(1)
  },

  selectCategory(e) {
    const id = e.currentTarget.dataset.id || ''
    this.setData({ category: this.data.category === id && id ? '' : id })
    this.loadList(1)
  },

  selectType(e) {
    const id = e.currentTarget.dataset.id || ''
    this.setData({ type: this.data.type === id && id ? '' : id })
    this.loadList(1)
  },

  clearFilters() {
    this.setData({ category: '', type: '', keyword: '', appliedKeyword: '' })
    this.loadList(1)
  },

  goDetail(e) {
    wx.navigateTo({ url: '/pages/products/detail?id=' + e.currentTarget.dataset.id })
  }
})
