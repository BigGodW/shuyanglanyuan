import { ref, unref, onMounted, watch } from 'vue'
import { showToast } from 'vant'

const SDK_URL = 'https://res.wx.qq.com/open/js/jweixin-1.6.0.js'
let sdkPromise = null

function loadWechatSdk() {
  if (window.wx) return Promise.resolve(window.wx)
  if (sdkPromise) return sdkPromise

  sdkPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script')
    script.src = SDK_URL
    script.onload = () => resolve(window.wx)
    script.onerror = () => reject(new Error('微信 JS-SDK 加载失败'))
    document.head.appendChild(script)
  })
  return sdkPromise
}

async function copyText(text) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    // 继续走兼容方案
  }
  try {
    const input = document.createElement('textarea')
    input.value = text
    input.style.position = 'fixed'
    input.style.opacity = '0'
    document.body.appendChild(input)
    input.select()
    const ok = document.execCommand('copy')
    document.body.removeChild(input)
    return ok
  } catch {
    return false
  }
}

/**
 * 图文分享：微信内用 JS-SDK 设置转发卡片，其它环境调用系统分享或复制链接。
 *
 * @param options (() => { title, desc, image, url }) | Ref | 普通对象
 */
export function useShare(options) {
  const route = useRoute()
  const isWeChat = ref(false)
  const ready = ref(false)

  const resolveOptions = () => {
    const value = typeof options === 'function' ? options() : unref(options)
    return value || {}
  }
  const currentUrl = (data) => data?.url || window.location.href.split('#')[0]

  function applyShareData(wx, data, url) {
    const payload = {
      title: data.title || document.title || '蜀杨兰园',
      desc: data.desc || '',
      link: url,
      imgUrl: data.image || ''
    }
    wx.updateAppMessageShareData?.(payload)
    wx.updateTimelineShareData?.({
      title: payload.title,
      link: payload.link,
      imgUrl: payload.imgUrl
    })
  }

  async function refresh() {
    if (!import.meta.client) return
    isWeChat.value = /MicroMessenger/i.test(navigator.userAgent || '')
    if (!isWeChat.value) return

    const data = resolveOptions()
    const url = currentUrl(data)
    try {
      const wx = await loadWechatSdk()
      const sig = await $fetch('/api/wechat/signature', { query: { url } })
      if (!sig?.configured || !sig?.appId) return

      wx.config({
        debug: false,
        appId: sig.appId,
        timestamp: sig.timestamp,
        nonceStr: sig.nonceStr,
        signature: sig.signature,
        jsApiList: ['updateAppMessageShareData', 'updateTimelineShareData']
      })
      wx.ready(() => {
        ready.value = true
        applyShareData(wx, data, url)
      })
      wx.error(() => {
        ready.value = false
      })
    } catch (error) {
      ready.value = false
      console.warn('[share] 微信分享配置失败', error)
    }
  }

  async function share() {
    if (!import.meta.client) return
    const data = resolveOptions()
    const url = currentUrl(data)

    if (isWeChat.value) {
      if (ready.value && window.wx) applyShareData(window.wx, data, url)
      showToast('点击右上角「···」转发给好友')
      return
    }

    if (navigator.share) {
      try {
        await navigator.share({
          title: data.title || document.title,
          text: data.desc || '',
          url
        })
        return
      } catch (error) {
        if (error?.name === 'AbortError') return
      }
    }

    const ok = await copyText(url)
    showToast(
      ok
        ? { type: 'success', message: '链接已复制，可发送给好友' }
        : { type: 'fail', message: '复制失败，请手动复制地址' }
    )
  }

  onMounted(refresh)
  watch(() => route.fullPath, () => refresh())

  return { share, refresh, isWeChat, ready }
}
