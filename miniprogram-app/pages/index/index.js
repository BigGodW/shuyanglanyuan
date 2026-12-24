const { request, toastError, priceLabel } = require('../../utils/request.js')

Page({
  data: {
    settings: null,
    mini: {},
    banners: [],
    hero: null,
    features: [],
    intro: null,
    orchids: [],
    news: [],
    loading: true
  },

  onLoad() {
    this.load()
  },

  onPullDownRefresh() {
    getApp().globalData.settings = null
    this.load().finally(() => wx.stopPullDownRefresh())
  },

  onShareAppMessage() {
    const hero = this.data.hero || {}
    return {
      title: [hero.title, hero.titleAccent].filter(Boolean).join(' · ') || '蜀杨兰园',
      path: '/pages/index/index',
      imageUrl: hero.image || ''
    }
  },

  async load() {
    this.setData({ loading: true })
    try {
      const [settings, orchidRes, newsRes] = await Promise.all([
        getApp().getSettings(),
        request('/api/orchids', { page: 1, pageSize: 4 }),
        request('/api/news', { page: 1, pageSize: 3 })
      ])
      const orchids = (orchidRes.items || []).map((o) => ({ ...o, priceLabel: priceLabel(o) }))
      this.setData({
        settings,
        mini: settings.miniProgram || {},
        hero: settings.hero || null,
        banners: (settings.banners || [])
          .filter((b) => b.image && b.status !== 'disabled')
          .map((b, i) => ({ ...b, index: i })),
        features: settings.features || [],
        intro: settings.intro || null,
        orchids,
        news: newsRes.items || [],
        loading: false
      })
      wx.setNavigationBarTitle({ title: settings.siteName || '蜀杨兰园' })
    } catch (err) {
      this.setData({ loading: false })
      toastError(err, '首页加载失败')
    }
  },

  onBannerTap(e) {
    const banner = this.data.banners[e.currentTarget.dataset.index]
    const link = banner && String(banner.link || '').trim()
    if (!link) return
    const map = { '/products': '/pages/products/index', '/news': '/pages/news/index', '/about': '/pages/about/about', '/contact': '/pages/contact/contact' }
    const tabs = ['/pages/products/index', '/pages/news/index', '/pages/contact/contact']
    if (map[link]) {
      if (tabs.indexOf(map[link]) > -1) wx.switchTab({ url: map[link] })
      else wx.navigateTo({ url: map[link] })
    }
    else if (/^\/orchids\//.test(link)) wx.navigateTo({ url: '/pages/products/detail?id=' + link.split('/').pop() })
    else if (/^\/news\//.test(link)) wx.navigateTo({ url: '/pages/news/detail?id=' + link.split('/').pop() })
  },

  goOrchids() {
    wx.switchTab({ url: '/pages/products/index' })
  },
  goNews() {
    wx.switchTab({ url: '/pages/news/index' })
  },
  goAbout() {
    wx.navigateTo({ url: '/pages/about/about' })
  },
  goContact() {
    wx.switchTab({ url: '/pages/contact/contact' })
  },
  goOrchidDetail(e) {
    wx.navigateTo({ url: '/pages/products/detail?id=' + e.currentTarget.dataset.id })
  },
  goNewsDetail(e) {
    wx.navigateTo({ url: '/pages/news/detail?id=' + e.currentTarget.dataset.id })
  }
})
