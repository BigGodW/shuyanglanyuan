/**
 * 根据 User-Agent 识别访问设备与客户端环境（Nitro 自动导入）。
 *
 * 设备：android / ios / desktop
 * 客户端：wechat / douyin / web
 *
 * 说明：UA 可被伪造，结果用于统计与展示适配，不作为安全判断依据。
 */

const DEVICE_LABELS = {
  android: '安卓',
  ios: '苹果',
  desktop: '电脑'
}

const CLIENT_LABELS = {
  wechat: '微信',
  douyin: '抖音',
  web: '网页'
}

/** @returns {{device: string, client: string, deviceLabel: string, clientLabel: string}} */
export function detectClientInfo(ua = '') {
  const text = String(ua || '')

  let device = 'desktop'
  if (/iPhone|iPad|iPod/i.test(text)) {
    device = 'ios'
  } else if (/Android/i.test(text)) {
    device = 'android'
  }

  let client = 'web'
  if (/MicroMessenger/i.test(text)) {
    client = 'wechat'
  } else if (/aweme|bytedance/i.test(text)) {
    client = 'douyin'
  }

  return {
    device,
    client,
    deviceLabel: DEVICE_LABELS[device] || '电脑',
    clientLabel: CLIENT_LABELS[client] || '网页'
  }
}
