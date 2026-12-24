const { toastError } = require('../../utils/request.js')

Page({
  data: { about: null, siteName: '蜀杨兰园', loading: true },

  onLoad() {
    getApp().getSettings().then((settings) => {
      this.setData({
        about: settings.about || {},
        siteName: settings.siteName || '蜀杨兰园',
        loading: false
      })
    }).catch((err) => {
      this.setData({ loading: false })
      toastError(err, '加载失败')
    })
  },

  onShareAppMessage() {
    return {
      title: '兰园故事 · ' + this.data.siteName,
      path: '/pages/about/about'
    }
  }
})
