/**
 * 只读端请求封装：复用官网现有 API，统一拼地址与错误处理
 */
function getBase() {
  try {
    return getApp().globalData.apiBase || 'https://text.shuyanglanyuan.cn'
  } catch (e) {
    return 'https://text.shuyanglanyuan.cn'
  }
}

/** 过滤掉空参数，避免 wx.request 把 undefined 拼成字符串 "undefined" 导致后端 500 */
function cleanParams(data) {
  const out = {}
  Object.keys(data || {}).forEach((k) => {
    const v = data[k]
    if (v !== undefined && v !== null && v !== '') out[k] = v
  })
  return out
}

const SESSION_KEY = 'sym_session_sid'
const USER_KEY = 'sym_session_user'

function getSession() {
  try {
    return {
      sid: wx.getStorageSync(SESSION_KEY) || '',
      user: wx.getStorageSync(USER_KEY) || null
    }
  } catch (e) {
    return { sid: '', user: null }
  }
}

function setSession(sid, user) {
  try {
    if (sid) wx.setStorageSync(SESSION_KEY, sid)
    else wx.removeStorageSync(SESSION_KEY)
    if (user) wx.setStorageSync(USER_KEY, user)
    else wx.removeStorageSync(USER_KEY)
  } catch (e) {}
  const app = getApp()
  if (app && app.globalData) {
    app.globalData.sessionSid = sid || ''
    app.globalData.user = user || null
  }
}

function clearSession() {
  setSession('', null)
}

/** 小程序 wx.login 取 code 后调用后端完成微信登录/绑定 */
function wxLoginCode() {
  return new Promise((resolve, reject) => {
    wx.login({
      success(res) {
        if (res.code) resolve(res.code)
        else reject(new Error('获取微信登录凭证失败'))
      },
      fail(err) {
        reject(new Error(err.errMsg || '微信登录失败'))
      }
    })
  })
}

/** 微信授权弹窗获取头像与昵称（昵称由微信提供，不允许手动修改） */
function wxGetUserProfile() {
  return new Promise((resolve, reject) => {
    if (typeof wx.getUserProfile !== 'function') {
      reject(new Error('当前微信版本不支持头像昵称授权，请跳过匿名评论或升级微信'))
      return
    }
    wx.getUserProfile({
      desc: '用于展示您的头像与评论昵称',
      success(res) {
        const info = res.userInfo || {}
        resolve({
          nickname: String(info.nickName || '').trim().slice(0, 40),
          avatar: String(info.avatarUrl || '').trim().slice(0, 500)
        })
      },
      fail() {
        reject(new Error('已取消微信授权，可跳过继续匿名评论'))
      }
    })
  })
}

async function loginByWechat() {
  // 必须在用户点击回调内先弹出授权，再调用 wx.login
  const profile = await wxGetUserProfile()
  const code = await wxLoginCode()
  const res = await request('/api/auth/wechat-login', {
    code,
    nickname: profile.nickname,
    avatar: profile.avatar
  }, 'POST')
  setSession(res.sid, res.user)
  return res
}

async function bindWechatAccount(username, password) {
  const code = await wxLoginCode()
  const res = await request('/api/auth/wechat-bind', { code, username, password }, 'POST')
  setSession(res.sid, res.user)
  return res
}

function request(path, data = {}, method = 'GET') {
  return new Promise((resolve, reject) => {
    const sid = wx.getStorageSync(SESSION_KEY) || ''
    const header = { Accept: 'application/json' }
    if (sid) header['X-Session-Sid'] = sid
    const isPost = method !== 'GET'
    if (isPost) header['content-type'] = 'application/json'
    wx.request({
      url: getBase() + path,
      method,
      // POST 手动序列化：wx.request 仅识别小写 content-type，且对字符串 data 不再二次序列化
      data: isPost ? JSON.stringify(cleanParams(data)) : cleanParams(data),
      header,
      success(res) {
        const status = res.statusCode
        const body = res.data
        if (status >= 200 && status < 300 && body && body.ok !== false) {
          resolve(body)
        } else {
          const msg = (body && body.message) || '加载失败，请稍后重试'
          reject(new Error(msg))
        }
      },
      fail(err) {
        reject(new Error(err.errMsg || '网络异常，请检查网络'))
      }
    })
  })
}

function toastError(err, fallback = '加载失败') {
  wx.showToast({
    title: (err && err.message) || fallback,
    icon: 'none',
    duration: 2200
  })
}

function formatDate(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  if (isNaN(d.getTime())) return ''
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

function priceLabel(o) {
  if (!o) return ''
  if (o.price != null && o.price !== '') return `¥${Number(o.price).toLocaleString('zh-CN')}`
  return o.price_text || '价格面议'
}

module.exports = {
  request,
  toastError,
  formatDate,
  priceLabel,
  getSession,
  setSession,
  clearSession,
  loginByWechat,
  bindWechatAccount,
  isStaff: (user) => !!user && (user.role === 'admin' || user.role === 'editor')
}
