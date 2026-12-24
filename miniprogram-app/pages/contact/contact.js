const { toastError } = require('../../utils/request.js')

Page({
  data: { contact: null, siteName: '蜀杨兰园', loading: true },

  onLoad() {
    getApp().getSettings().then((settings) => {
      this.setData({
        contact: settings.contact || {},
        siteName: settings.siteName || '蜀杨兰园',
        loading: false
      })
    }).catch((err) => {
      this.setData({ loading: false })
      toastError(err, '加载失败')
    })
  },

  onShareAppMessage() {
    return { title: '联系我们 · ' + this.data.siteName, path: '/pages/contact/contact' }
  },

  callPhone() {
    const phone = this.data.contact && this.data.contact.phone
    if (!phone) {
      wx.showToast({ title: '暂未设置联系电话', icon: 'none' })
      return
    }
    wx.makePhoneCall({ phoneNumber: phone })
  },

  copyText(e) {
    const value = e.currentTarget.dataset.value
    if (!value) return
    wx.setClipboardData({
      data: value,
      success() { wx.showToast({ title: '已复制', icon: 'success' }) }
    })
  }
})
