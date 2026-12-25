const { request, toastError } = require('../../utils/request.js')

Page({
  data: {
    contact: null,
    siteName: '蜀杨兰园',
    loading: true,
    form: { name: '', phone: '', message: '' },
    submitting: false
  },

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
  },

  onInput(e) {
    const field = e.currentTarget.dataset.field
    this.setData({ ['form.' + field]: e.detail.value })
  },

  async submitMessage() {
    if (this.data.submitting) return
    const form = this.data.form
    const name = String(form.name || '').trim()
    const message = String(form.message || '').trim()
    if (!name) {
      wx.showToast({ title: '请填写称呼', icon: 'none' })
      return
    }
    if (message.length < 2) {
      wx.showToast({ title: '请填写留言内容', icon: 'none' })
      return
    }
    this.setData({ submitting: true })
    try {
      await request('/api/messages', {
        name,
        phone: String(form.phone || '').trim(),
        message,
        source: 'miniprogram'
      }, 'POST')
      wx.showToast({ title: '留言已提交', icon: 'success' })
      this.setData({ form: { name: '', phone: '', message: '' } })
    } catch (err) {
      toastError(err, '提交失败，请稍后重试')
    } finally {
      this.setData({ submitting: false })
    }
  }
})
