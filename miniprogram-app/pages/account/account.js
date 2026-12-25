const { request, toastError, getSession, setSession, clearSession, loginByWechat, bindWechatAccount, isStaff } = require('../../utils/request.js')

Page({
  data: {
    user: null,
    isStaff: false,
    roleLabel: '',
    mini: {},
    wechatLoginEnabled: true,
    loginLoading: false,
    bindLoading: false,
    username: '',
    password: ''
  },

  onShow() {
    const { user, sid } = getSession()
    this.applyUser(user)
    getApp().getSettings().then(() => {
      const mini = getApp().getMiniSettings()
      this.setData({
        mini,
        wechatLoginEnabled: mini.wechatLoginEnabled !== false
      })
    }).catch(() => {})
    // 已登录时向后端同步最新角色/昵称，后台改角色后无需重新登录即生效
    if (sid) {
      request('/api/auth/me').then((res) => {
        if (!res || !res.user) {
          clearSession()
          this.applyUser(null)
          return
        }
        const updated = { ...(user || {}), ...res.user, openid: (user && user.openid) || '' }
        setSession(sid, updated)
        this.applyUser(updated)
      }).catch(() => {})
    }
  },

  applyUser(user) {
    const staff = isStaff(user)
    const roleLabel = staff ? (user.role === 'admin' ? '管理员' : '编辑') : (user ? '兰友' : '')
    this.setData({ user, isStaff: staff, roleLabel })
  },

  onWechatLogin() {
    if (this.data.loginLoading) return
    this.setData({ loginLoading: true })
    loginByWechat()
      .then((res) => {
        this.applyUser(res.user)
        wx.showToast({ title: '登录成功', icon: 'success' })
      })
      .catch((err) => toastError(err, '微信登录失败'))
      .finally(() => this.setData({ loginLoading: false }))
  },

  onBind() {
    const { username, password } = this.data
    if (!username.trim() || !password) {
      wx.showToast({ title: '请输入账号和密码', icon: 'none' })
      return
    }
    this.setData({ bindLoading: true })
    bindWechatAccount(username.trim(), password)
      .then((res) => {
        this.setData({ username: '', password: '' })
        this.applyUser(res.user)
        wx.showToast({ title: '绑定成功', icon: 'success' })
      })
      .catch((err) => toastError(err, '绑定失败'))
      .finally(() => this.setData({ bindLoading: false }))
  },

  onLogout() {
    request('/api/auth/logout', {}, 'POST')
      .catch(() => {})
      .finally(() => {
        clearSession()
        this.applyUser(null)
        wx.showToast({ title: '已退出', icon: 'none' })
      })
  },

  copyOpenid() {
    const openid = this.data.user && this.data.user.openid
    if (!openid) return
    wx.setClipboardData({ data: openid, success: () => wx.showToast({ title: '已复制微信标识', icon: 'success' }) })
  },

  onUsernameInput(e) { this.setData({ username: e.detail.value }) },
  onPasswordInput(e) { this.setData({ password: e.detail.value }) },

  onShareAppMessage() {
    return { title: this.data.mini.shareTitle || '蜀杨兰园 · 我的', path: '/pages/index/index' }
  }
})
