const { request, toastError, priceLabel } = require('../../utils/request.js')

function fmtDate(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  if (isNaN(d.getTime())) return ''
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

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
    virtues: [
      { char: '幽', pinyin: 'YOU', text: '生于深谷，不为无人而不芳。' },
      { char: '香', pinyin: 'XIANG', text: '香而清，妙在若有若无之间。' },
      { char: '清', pinyin: 'QING', text: '不染尘俗，素心自持。' },
      { char: '雅', pinyin: 'YA', text: '叶有风骨，花有韵度。' }
    ],
    sections: [
      { label: '兰园故事', to: '/pages/about/about', desc: '从一方小院到成片兰棚的二十年', iconChar: '故' },
      { label: '兰花品种', to: '/pages/products/index', desc: '按品类浏览兰园在售与珍藏品种', iconChar: '兰' },
      { label: '资讯动态', to: '/pages/news/index', desc: '花期播报、养护札记与兰界见闻', iconChar: '讯' }
    ],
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
      const settings = await getApp().getSettings()
      const hp = settings.homepage || {}
      const orchidSize = Math.min(24, Math.max(1, Number(hp.featuredOrchids) || 4))
      const newsSize = Math.min(24, Math.max(1, Number(hp.featuredNews) || 3))
      const [orchidRes, newsRes] = await Promise.all([
        request('/api/orchids', { page: 1, pageSize: orchidSize }),
        request('/api/news', { page: 1, pageSize: newsSize })
      ])
      const orchids = (orchidRes.items || []).map((o) => ({ ...o, priceLabel: priceLabel(o) }))
      const news = (newsRes.items || []).map((n) => ({ ...n, dateLabel: fmtDate(n.published_at) }))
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
        news,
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
  },
  goSection(e) {
    const to = e.currentTarget.dataset.to
    if (!to) return
    const tabs = ['/pages/products/index', '/pages/news/index', '/pages/contact/contact']
    if (tabs.indexOf(to) > -1) wx.switchTab({ url: to })
    else wx.navigateTo({ url: to })
  }
})
