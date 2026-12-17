/** 运营概览展示用标签与格式化工具（app/utils 自动导入） */

export const ROLE_LABEL = { admin: '管理员', editor: '编辑', user: '登录用户', guest: '游客' }
export const ROLE_TYPE = { admin: 'danger', editor: 'warning', user: 'primary', guest: 'default' }
export const DEVICE_LABEL = { android: '安卓', ios: '苹果', desktop: '电脑' }
export const CLIENT_LABEL = { wechat: '微信', douyin: '抖音', web: '网页' }

export function shortUA(ua) {
  const text = String(ua || '')
  const browser = /Edg\//.test(text)
    ? 'Edge'
    : /MicroMessenger/.test(text)
      ? '微信'
      : /Chrome\//.test(text)
        ? 'Chrome'
        : /Safari\//.test(text)
          ? 'Safari'
          : /Firefox\//.test(text)
            ? 'Firefox'
            : '其它'
  const os = /Windows/.test(text)
    ? 'Windows'
    : /Android/.test(text)
      ? 'Android'
      : /iPhone|iPad|iOS/.test(text)
        ? 'iOS'
        : /Mac OS X/.test(text)
          ? 'macOS'
          : /Linux/.test(text)
            ? 'Linux'
            : ''
  return os ? `${browser} · ${os}` : browser
}

export function timeAgo(value) {
  if (!value) return '—'
  const diff = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 1000))
  if (diff < 60) return `${diff} 秒前`
  if (diff < 3600) return `${Math.floor(diff / 60)} 分钟前`
  if (diff < 86400) return `${Math.floor(diff / 3600)} 小时前`
  return `${Math.floor(diff / 86400)} 天前`
}

export function clock(value) {
  if (!value) return '—'
  return new Date(value).toLocaleTimeString('zh-CN', { hour12: false })
}

export function locationText(item) {
  return item?.location?.text || ''
}
