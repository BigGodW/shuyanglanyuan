const { request, toastError, formatDate, priceLabel, getSession } = require('../../utils/request.js')

Page({
  data: {
    orchid: null,
    related: [],
    stockLocations: [],
    images: [],
    activeIndex: 0,
    priceText: '',
    dateText: '',
    phone: '',
    showPhoneConsult: true,
    showStock: true,
    contactTip: '',
    loading: true
  },

  onLoad(options) {
    this._id = options.id
    const { sid, user } = getSession()
    this._lastSid = sid
    this._lastRole = (user && user.role) || ''
    this.load()
  },

  onShow() {
    const { sid, user } = getSession()
    const role = (user && user.role) || ''
    if (this._id && (sid !== this._lastSid || role !== this._lastRole)) {
      this._lastSid = sid
      this._lastRole = role
      this.load()
    }
  },

  load() {
    const id = this._id
    if (!id) {
      this.setData({ loading: false })
      return
    }
    Promise.all([
      request('/api/orchids/' + id),
      getApp().getSettings()
    ]).then(([res, settings]) => {
      const orchid = res.orchid || {}
      const images = orchid.images || (orchid.cover ? [orchid.cover] : [])
      const mini = settings.miniProgram || {}
      this.setData({
        showPhoneConsult: mini.showPhoneConsult !== false,
        showStock: mini.showStock !== false,
        contactTip: mini.contactTip || '',
        orchid,
        related: (res.related || []).map((o) => ({ ...o, priceLabel: priceLabel(o) })),
        stockLocations: res.stockLocations || [],
        images,
        priceText: priceLabel(orchid),
        dateText: formatDate(orchid.published_at || orchid.created_at),
        phone: (settings.contact && settings.contact.phone) || '',
        loading: false
      })
      wx.setNavigationBarTitle({ title: orchid.name || '品种详情' })
    }).catch((err) => {
      this.setData({ loading: false })
      toastError(err, '品种加载失败')
    })
  },

  onSwipeChange(e) {
    this.setData({ activeIndex: e.detail.current })
  },

  onPreviewImage() {
    const { images, activeIndex } = this.data
    if (images.length) {
      wx.previewImage({ current: images[activeIndex], urls: images })
    }
  },

  onShareAppMessage() {
    const o = this.data.orchid || {}
    return {
      title: (o.name || '兰花品种') + ' · 蜀杨兰园',
      path: '/pages/products/detail?id=' + o.id,
      imageUrl: o.cover || (o.images && o.images[0]) || ''
    }
  },

  onShareTimeline() {
    const o = this.data.orchid || {}
    return {
      title: (o.name || '兰花品种') + ' · 蜀杨兰园',
      query: 'id=' + o.id,
      imageUrl: o.cover || ''
    }
  },

  callConsult() {
    const phone = this.data.phone
    if (!phone) {
      wx.showToast({ title: '暂未设置联系电话', icon: 'none' })
      return
    }
    wx.makePhoneCall({ phoneNumber: phone })
  },

  goList() {
    wx.navigateBack({ delta: 1 })
  },

  goDetail(e) {
    wx.redirectTo({ url: '/pages/products/detail?id=' + e.currentTarget.dataset.id })
  }
})
