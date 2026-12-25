/**
 * 接口地址一键切换：
 *   false → 正式后端（发布时用，域名需加入小程序后台 request 合法域名）
 *   true  → 本地开发后端（联调时用，需在微信开发者工具勾选「不校验合法域名」）
 * 真机预览时把 LOCAL_API_BASE 改为电脑局域网 IP，并让 dev 监听 0.0.0.0。
 */
const USE_LOCAL_API = false
const LOCAL_API_BASE = 'http://192.168.1.131:3001'
const PROD_API_BASE = 'https://text.shuyanglanyuan.cn'

App({
  globalData: {
    apiBase: USE_LOCAL_API ? LOCAL_API_BASE : PROD_API_BASE,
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
