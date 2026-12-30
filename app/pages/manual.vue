<script setup>
import { showToast } from 'vant'

useHead({ title: '用户手册' })

const { settings } = useSiteSettings()
const siteName = computed(() => settings.value?.siteName || '蜀杨兰园')

useShareMeta(() => ({
  title: `用户手册 · ${siteName.value}`,
  description: '根据您所在的平台，选择对应入口查看蜀杨兰园用户手册。'
}))

// 各平台用户手册入口
const MANUALS = [
  {
    key: 'douyin',
    label: '抖音',
    icon: 'play-circle-o',
    url: 'https://v.douyin.com/kb_WxhYYcGQ',
    tip: '在抖音 App 中打开，可查看抖音端用户手册'
  },
  {
    key: 'wechat',
    label: '微信',
    icon: 'chat-o',
    url: 'http://weixin.qq.com/r/mp/fSdsdPzE46GcrbgX93Jv',
    tip: '在微信中打开，可查看微信端用户手册'
  }
]

const platform = ref('other')
const redirecting = ref(false)
let redirectTimer = null

/** 环境识别：微信 / 抖音优先，其余为普通浏览器 */
function detectPlatform() {
  if (!import.meta.client) return 'other'
  const ua = navigator.userAgent || ''
  if (/MicroMessenger/i.test(ua)) return 'wechat'
  if (/aweme|Douyin|TikTok/i.test(ua)) return 'douyin'
  return 'other'
}

const platformLabel = computed(() => {
  const map = { douyin: '抖音', wechat: '微信', other: '浏览器' }
  return map[platform.value] || '浏览器'
})

// 浏览器环境默认走抖音入口
const recommended = computed(
  () => MANUALS.find((m) => m.key === platform.value) || MANUALS.find((m) => m.key === 'douyin') || null
)

onMounted(() => {
  platform.value = detectPlatform()
  // 浏览器环境默认直接跳转到抖音用户手册（用 replace 避免返回键反复触发）
  if (platform.value === 'other' && recommended.value?.url) {
    redirecting.value = true
    redirectTimer = window.setTimeout(() => {
      window.location.replace(recommended.value.url)
    }, 300)
  }
})

onBeforeUnmount(() => {
  if (redirectTimer) window.clearTimeout(redirectTimer)
})

async function copyUrl(url) {
  try {
    if (navigator.clipboard?.writeText && window.isSecureContext) {
      await navigator.clipboard.writeText(url)
      showToast({ type: 'success', message: '链接已复制，可粘贴到对应 App 打开' })
      return
    }
  } catch {
    // 继续走兼容方案
  }
  try {
    const input = document.createElement('textarea')
    input.value = url
    input.style.position = 'fixed'
    input.style.left = '-9999px'
    input.style.opacity = '0'
    document.body.appendChild(input)
    input.focus()
    input.select()
    const ok = document.execCommand('copy')
    document.body.removeChild(input)
    showToast(
      ok
        ? { type: 'success', message: '链接已复制，可粘贴到对应 App 打开' }
        : { type: 'fail', message: '复制失败，请长按链接手动复制' }
    )
  } catch {
    showToast('复制失败，请长按链接手动复制')
  }
}
</script>

<template>
  <div>
    <PageBanner
      eyebrow="USER MANUAL"
      title="用户手册"
      desc="根据您当前的访问平台，选择对应入口查看使用指南。"
    />

    <div class="relative mx-auto max-w-4xl px-4 py-8 md:px-6 md:py-14">
      <!-- 装饰底纹 -->
      <div class="decor-section pointer-events-none absolute inset-0 opacity-45" aria-hidden="true" />
      <div class="pointer-events-none absolute inset-0 bg-cream/45" aria-hidden="true" />

      <!-- 当前平台推荐入口 -->
      <div class="ink-wash relative overflow-hidden rounded-2xl border border-brand-100 bg-white p-5 md:p-8">
        <OrchidDecor variant="flower" tone="dark" class="pointer-events-none absolute -right-6 -top-8 h-32 w-32 opacity-[0.05]" />
        <span class="absolute right-6 top-3 font-serif-cn text-6xl text-brand-100 select-none" aria-hidden="true">籣</span>
        <h2 class="relative font-serif-cn text-lg font-medium">使用指引</h2>
        <div class="ink-divider relative mt-3 w-14" />
        <p class="relative mt-4 text-sm leading-relaxed text-brand-800/80">
          <template v-if="redirecting">
            正在为您跳转到{{ recommended.label }}用户手册，请稍候；若未自动跳转，可点击下方按钮手动打开。
          </template>
          <template v-else>
            当前从 <span class="font-medium text-brand-700">{{ platformLabel }}</span> 访问，
            <template v-if="recommended">
              点击下方按钮即可打开{{ recommended.label }}端用户手册。
            </template>
            <template v-else>
              请按您使用的平台选择下方对应入口；若链接未自动打开，可复制链接后到相应 App 中打开。
            </template>
          </template>
        </p>

        <a
          v-if="recommended"
          :href="recommended.url"
          target="_blank"
          rel="noopener noreferrer"
          class="btn-ink relative mt-5 inline-flex items-center gap-2 px-5 py-2.5 text-sm"
        >
          <van-icon :name="recommended.icon" size="17" /> 打开{{ recommended.label }}用户手册
        </a>
      </div>

      <!-- 各平台入口 -->
      <div class="relative mt-6 grid gap-4 sm:grid-cols-2">
        <div
          v-for="item in MANUALS"
          :key="item.key"
          class="lift relative overflow-hidden rounded-2xl border bg-white p-5 md:p-6"
          :class="item.key === recommended?.key ? 'border-gold-500/70 ring-1 ring-gold-500/30' : 'border-brand-100'"
        >
          <OrchidDecor variant="leaves" tone="dark" class="pointer-events-none absolute -bottom-6 -right-4 h-28 w-24 opacity-[0.06]" />
          <div class="relative flex items-center gap-3">
            <span class="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-600">
              <van-icon :name="item.icon" size="22" />
            </span>
            <div>
              <h3 class="font-serif-cn text-base font-medium">{{ item.label }}用户手册</h3>
              <p v-if="item.key === platform" class="mt-0.5 text-xs text-gold-600">当前访问平台</p>
              <p v-else-if="item.key === recommended?.key" class="mt-0.5 text-xs text-gold-600">默认推荐入口</p>
              <p v-else class="mt-0.5 text-xs text-brand-400">其他平台入口</p>
            </div>
          </div>
          <p class="relative mt-4 text-xs leading-relaxed text-brand-800/70">{{ item.tip }}</p>
          <div class="relative mt-5 grid grid-cols-2 gap-2.5">
            <a
              :href="item.url"
              target="_blank"
              rel="noopener noreferrer"
              class="btn-paper flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs"
            >
              <van-icon :name="item.icon" size="15" /> 立即打开
            </a>
            <button type="button" class="btn-ghost flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs" @click="copyUrl(item.url)">
              <van-icon name="link-o" size="15" /> 复制链接
            </button>
          </div>
        </div>
      </div>

      <!-- 温馨提示 -->
      <div class="relative mt-6 rounded-2xl border border-brand-100 bg-cream/70 px-4 py-4 md:px-6 md:py-5">
        <p class="font-serif-cn text-sm font-medium text-brand-800">温馨提示</p>
        <ul class="mt-3 space-y-2 text-xs leading-relaxed text-brand-800/78">
          <li class="flex gap-2"><span class="text-gold-600">·</span> 抖音手册请在抖音 App 内打开，微信手册请在微信内打开，以获得完整体验。</li>
          <li class="flex gap-2"><span class="text-gold-600">·</span> 若点击后未跳转，可先「复制链接」，再粘贴到对应 App 的聊天框或地址栏打开。</li>
        </ul>
      </div>
    </div>
  </div>
</template>
