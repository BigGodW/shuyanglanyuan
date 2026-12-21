<script setup>
/**
 * 独立分享按钮（转发图标）。
 * 后期只需在任意页面放一个 <ShareButton /> 即可，无需改动布局或路由。
 *
 * 行为：
 * - 点击获取当前页面地址（可传 url 覆盖）
 * - 识别抖音 / 微信 / 手机浏览器 / 电脑，给出对应的转发提示
 * - 微信、抖音：受内置浏览器限制，引导点右上角「···」转发；同时提供复制地址与二维码兜底
 * - 手机浏览器：优先调用系统分享，失败则复制地址
 * - 电脑：展示二维码，支持扫码传到手机 / 下载二维码 / 复制地址
 */
import { showToast } from 'vant'

// 模板含「按钮 + 弹层」两个根节点，需显式把外部 class 等属性透传到按钮，
// 否则父页面传入的 class 会因多根节点而无法自动继承。
defineOptions({ inheritAttrs: false })

const props = defineProps({
  // 不传则自动取当前页面地址（去掉 hash）
  url: { type: String, default: '' },
  // 分享卡片信息：封面图 / 标题 / 描述，传入后会在弹层顶部展示
  image: { type: String, default: '' },
  title: { type: String, default: '' },
  desc: { type: String, default: '' },
  // 按钮是否带文字，默认仅显示转发图标
  text: { type: String, default: '' },
  icon: { type: String, default: 'share-o' },
  size: { type: [Number, String], default: 20 },
  // ghost（透明）/ paper（宣纸底）/ ink（墨底）/ on-dark（深色背景上）
  variant: { type: String, default: 'ghost' }
})

const show = ref(false)
// 微信 / 抖音专用引导遮罩：箭头指向右上角「···」菜单
const guideOpen = ref(false)
const scene = ref('desktop')
const shareUrl = ref('')
const qrDataUrl = ref('')
const qrLoading = ref(false)
const canSystemShare = ref(false)

const SCENE_LABEL = {
  douyin: '抖音内置浏览器',
  wechat: '微信内置浏览器',
  mobile: '手机浏览器',
  desktop: '电脑浏览器'
}
const SCENE_TIP = {
  douyin: '抖音内无法直接转发到外部，请点右上角「···」→ 转发给好友；也可复制地址或保存二维码。',
  wechat: '微信内无法直接唤起转发，请点右上角「···」→ 转发给朋友 / 分享到朋友圈；也可复制地址或保存二维码。',
  mobile: '可调用系统分享发给好友，或复制地址、保存二维码后发送。',
  desktop: '扫描二维码即可在手机上打开并转发，也可复制地址或下载二维码。'
}

const buttonClass = computed(() => {
  const map = {
    ghost: 'btn-ghost',
    paper: 'btn-paper',
    ink: 'btn-ink',
    'on-dark': 'btn-on-dark btn-on-dark-line'
  }
  return map[props.variant] || map.ghost
})

const sceneLabel = computed(() => SCENE_LABEL[scene.value] || SCENE_LABEL.desktop)
const sceneTip = computed(() => SCENE_TIP[scene.value] || SCENE_TIP.desktop)

const isEmbedded = computed(() => scene.value === 'wechat' || scene.value === 'douyin')
const guideTitle = computed(() =>
  scene.value === 'douyin' ? '点击右上角「···」转发给好友' : '点击右上角「···」转发或分享到朋友圈'
)
const guideSub = computed(() => (scene.value === 'douyin' ? '在菜单中选择「转发」或「分享」' : '在菜单中选择「转发给朋友」或「分享到朋友圈」'))

/** 环境识别：抖音优先于微信，二者都优先于普通移动浏览器 */
function detectScene() {
  if (!import.meta.client) return 'desktop'
  const ua = navigator.userAgent || ''
  if (/aweme|Douyin|TikTok/i.test(ua)) return 'douyin'
  if (/MicroMessenger/i.test(ua)) return 'wechat'
  if (/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Mobile/i.test(ua)) return 'mobile'
  return 'desktop'
}

function resolveUrl() {
  if (props.url) return props.url
  if (!import.meta.client) return ''
  return window.location.href.split('#')[0]
}

/** 二维码：动态导入，避免 SSR 阶段打包浏览器相关代码 */
async function generateQr() {
  if (!shareUrl.value) return
  qrLoading.value = true
  try {
    const { default: QRCode } = await import('qrcode')
    qrDataUrl.value = await QRCode.toDataURL(shareUrl.value, {
      width: 480,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: { dark: '#1d342a', light: '#ffffff' }
    })
  } catch (error) {
    console.warn('[ShareButton] 二维码生成失败', error)
    qrDataUrl.value = ''
  } finally {
    qrLoading.value = false
  }
}

async function openPanel() {
  scene.value = detectScene()
  shareUrl.value = resolveUrl()
  // 微信/抖音内置浏览器里的 navigator.share 通常不可用或无法唤起外部应用
  canSystemShare.value = import.meta.client && !!navigator.share && !isEmbedded.value

  // 微信 / 抖音：优先展示全屏箭头引导；用户可点「其它方式」再打开底部面板
  if (isEmbedded.value) {
    guideOpen.value = true
    return
  }

  show.value = true
  await generateQr()
}

/** 从引导遮罩进入底部面板（复制地址 / 二维码兜底） */
async function openFallback() {
  guideOpen.value = false
  show.value = true
  await generateQr()
}

/** 复制地址：clipboard API + execCommand 兼容方案 */
async function copyText(text) {
  try {
    if (navigator.clipboard?.writeText && window.isSecureContext) {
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
    input.style.left = '-9999px'
    input.style.opacity = '0'
    document.body.appendChild(input)
    input.focus()
    input.select()
    const ok = document.execCommand('copy')
    document.body.removeChild(input)
    return ok
  } catch {
    return false
  }
}

async function copyUrl() {
  const ok = await copyText(shareUrl.value)
  showToast(
    ok
      ? { type: 'success', message: '地址已复制，可发送给好友' }
      : { type: 'fail', message: '复制失败，请长按地址手动复制' }
  )
}

async function systemShare() {
  try {
    await navigator.share({
      title: props.title || document.title,
      text: props.desc || '',
      url: shareUrl.value
    })
  } catch (error) {
    if (error?.name !== 'AbortError') {
      showToast('系统分享失败，请复制地址或保存二维码')
    }
  }
}

/** 保存二维码：移动端下载到相册/文件，PC 端下载图片 */
function saveQr() {
  if (!qrDataUrl.value) return
  const link = document.createElement('a')
  link.href = qrDataUrl.value
  link.download = `分享二维码-${Date.now()}.png`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  showToast({
    type: 'success',
    message: scene.value === 'desktop' ? '二维码已下载' : '二维码已保存，可在相册中查看'
  })
}
</script>

<template>
  <button
    v-bind="$attrs"
    type="button"
    class="tap-lg inline-flex items-center justify-center gap-1.5"
    :class="buttonClass"
    :aria-label="text || '分享'"
    @click="openPanel"
  >
    <van-icon :name="icon" :size="size" />
    <span v-if="text">{{ text }}</span>
  </button>

  <!-- 微信 / 抖音引导遮罩：箭头指向右上角「···」菜单 -->
  <Teleport to="body">
    <Transition name="share-guide-fade">
      <div
        v-if="guideOpen"
        class="share-guide"
        role="dialog"
        aria-label="分享引导"
        @click="guideOpen = false"
      >
        <!-- 右上角箭头 + 提示 -->
        <div class="share-guide__top">
          <div class="share-guide__arrow" aria-hidden="true">
            <svg viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path
                d="M18 108C46 100 78 78 100 34"
                stroke="currentColor"
                stroke-width="8"
                stroke-linecap="round"
              />
              <path
                d="M74 34h30v30"
                stroke="currentColor"
                stroke-width="8"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
          </div>
          <div class="share-guide__hint">
            <p class="font-serif-cn text-lg font-semibold text-cream">{{ guideTitle }}</p>
            <p class="mt-1.5 text-sm text-brand-100/85">{{ guideSub }}</p>
          </div>
        </div>

        <!-- 底部：其它方式 + 关闭 -->
        <div class="share-guide__bottom" @click.stop>
          <button type="button" class="share-guide__fallback" @click="openFallback">
            其它方式分享（复制链接 / 二维码）
          </button>
          <p class="mt-3 text-center text-xs text-brand-100/60">点击空白处关闭</p>
        </div>
      </div>
    </Transition>
  </Teleport>

  <van-popup
    v-model:show="show"
    position="bottom"
    round
    teleport="body"
    class="share-sheet"
  >
    <div class="px-5 pb-safe pt-5">
      <!-- 标题栏 -->
      <div class="flex items-start justify-between gap-3">
        <div>
          <h3 class="font-serif-cn text-lg font-semibold text-brand-900">分享给好友</h3>
          <p class="mt-1 text-xs text-brand-800/60">{{ sceneLabel }}</p>
        </div>
        <button
          type="button"
          class="tap-lg flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-brand-500 hover:bg-brand-50"
          aria-label="关闭"
          @click="show = false"
        >
          <van-icon name="cross" size="18" />
        </button>
      </div>

      <!-- 分享内容卡片：封面 + 标题 + 描述 -->
      <div v-if="image || title || desc" class="mt-4 flex gap-3 rounded-xl border border-brand-100 bg-white p-3">
        <div class="h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-brand-50 sm:h-24 sm:w-24">
          <img
            v-if="image"
            :src="image"
            :alt="title || '分享封面'"
            class="h-full w-full object-cover"
          />
          <div v-else class="flex h-full items-center justify-center text-brand-300">
            <van-icon name="photo-o" size="24" />
          </div>
        </div>
        <div class="flex min-w-0 flex-1 flex-col justify-center">
          <p class="font-serif-cn text-sm font-medium leading-snug text-brand-900 line-clamp-2">
            {{ title || '蜀杨兰园' }}
          </p>
          <p v-if="desc" class="mt-1.5 text-xs leading-relaxed text-brand-800/65 line-clamp-2">
            {{ desc }}
          </p>
          <span v-else class="mt-1.5 text-xs text-brand-800/50">蜀杨兰园 · 以兰会友</span>
        </div>
      </div>

      <!-- 环境提示 -->
      <div class="mt-4 flex items-start gap-2 rounded-xl border border-gold-500/30 bg-gold-400/10 px-4 py-3">
        <van-icon name="info-o" size="16" class="mt-0.5 shrink-0 text-gold-600" />
        <p class="text-sm leading-relaxed text-brand-800/85">{{ sceneTip }}</p>
      </div>

      <!-- 二维码 + 地址 + 按钮：PC 端左右分栏，移动端纵向 -->
      <div class="mt-4 grid gap-4 sm:grid-cols-[1fr_auto] sm:items-start">
        <!-- 二维码：长按或下载保存到手机 -->
        <div class="flex flex-col items-center rounded-2xl border border-brand-100 bg-white p-4">
          <van-loading v-if="qrLoading" size="24" class="py-8" />
          <img
            v-else-if="qrDataUrl"
            :src="qrDataUrl"
            alt="分享二维码"
            class="h-36 w-36 sm:h-40 sm:w-40"
          />
          <p v-else class="py-8 text-center text-xs text-brand-800/60">二维码生成失败，请复制地址</p>
          <p class="mt-3 text-center text-xs leading-relaxed text-brand-800/60">
            手机长按二维码可保存，或点击下方按钮下载
          </p>
        </div>

        <!-- 右侧：地址 + 操作 -->
        <div class="flex flex-col gap-3">
          <!-- 当前地址 -->
          <div class="rounded-lg bg-brand-50 px-3 py-2.5">
            <p class="text-xs text-brand-800/60">当前页面地址</p>
            <p class="mt-1 line-clamp-2 break-all text-xs text-brand-800/85">{{ shareUrl }}</p>
          </div>

          <!-- 操作按钮 -->
          <div class="grid gap-3">
            <van-button v-if="canSystemShare" type="primary" block class="!h-11" @click="systemShare">
              系统分享
            </van-button>
            <van-button block class="!h-11" @click="copyUrl">复制地址</van-button>
            <van-button block class="!h-11" @click="saveQr">保存二维码</van-button>
          </div>
        </div>
      </div>

      <!-- 底部留白：避免最后一个按钮贴住屏幕边缘 -->
      <div class="h-4" aria-hidden="true" />
    </div>
  </van-popup>
</template>

<style scoped>
.share-sheet {
  max-width: 32rem;
  left: 50%;
  transform: translateX(-50%);
}

/* ===== 微信 / 抖音引导遮罩 ===== */
.share-guide {
  position: fixed;
  inset: 0;
  z-index: 3000;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: calc(env(safe-area-inset-top, 0px) + 1rem) 1rem
    calc(env(safe-area-inset-bottom, 0px) + 2rem);
  background: rgba(16, 26, 20, 0.88);
  backdrop-filter: blur(3px);
}

.share-guide__top {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 0.5rem;
  padding-right: 0.5rem;
}

/* 箭头指向右上角「···」，轻微浮动提示可点击 */
.share-guide__arrow {
  width: 88px;
  height: 88px;
  color: #d9b870;
  filter: drop-shadow(0 4px 12px rgba(0, 0, 0, 0.5));
  animation: share-guide-bounce 1.6s ease-in-out infinite;
}

.share-guide__arrow svg {
  width: 100%;
  height: 100%;
}

.share-guide__hint {
  max-width: 17rem;
  margin-top: 0.5rem;
  text-align: right;
}

.share-guide__bottom {
  text-align: center;
}

.share-guide__fallback {
  min-height: 44px;
  padding: 0 1.5rem;
  border: 1px solid rgba(217, 184, 112, 0.6);
  border-radius: 9999px;
  color: #faf8f3;
  background: rgba(250, 248, 243, 0.08);
  font-size: 0.875rem;
  letter-spacing: 0.04em;
}

.share-guide__fallback:active {
  background: rgba(250, 248, 243, 0.18);
}

@keyframes share-guide-bounce {
  0%,
  100% {
    transform: translate(0, 0);
  }
  50% {
    transform: translate(6px, -6px);
  }
}

.share-guide-fade-enter-active,
.share-guide-fade-leave-active {
  transition: opacity 0.2s ease;
}
.share-guide-fade-enter-from,
.share-guide-fade-leave-to {
  opacity: 0;
}

@media (prefers-reduced-motion: reduce) {
  .share-guide__arrow {
    animation: none;
  }
}
</style>
