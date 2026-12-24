const { request, toastError, formatDate } = require('../../utils/request.js')

Page({
  data: {
    news: null,
    related: [],
    dateText: '',
    loading: true
  },

  onLoad(options) {
    const id = options.id
    if (!id) {
      this.setData({ loading: false })
      return
    }
    request('/api/news/' + id).then((res) => {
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
