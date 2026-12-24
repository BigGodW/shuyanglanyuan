App({
  globalData: {
    // 复用官网正式后端；真机需在小程序后台把该域名加入 request / downloadFile 合法域名
    apiBase: 'https://text.shuyanglanyuan.cn',
    settings: null,
    sessionSid: '',
    user: null
  },

  onLaunch() {
    const { getSession } = require('./utils/request.js')
    const { sid, user } = getSession()
    this.globalData.sessionSid = sid
    this.globalData.user = user
  },

  /** 获取站点设置（带内存缓存） */
  getSettings() {
    if (this.globalData.settings) return Promise.resolve(this.globalData.settings)
    const { request } = require('./utils/request.js')
    return request('/api/site').then((res) => {
      const settings = res.settings || {}
      this.globalData.settings = settings
      return settings
    })
  },

  /** 小程序管理设置（来自后台「小程序管理」） */
  getMiniSettings() {
    return (this.globalData.settings && this.globalData.settings.miniProgram) || {}
  }
})
