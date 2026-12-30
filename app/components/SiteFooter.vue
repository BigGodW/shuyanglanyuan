<script setup>
const { settings } = useSiteSettings()

const siteName = computed(() => settings.value?.siteName || '蜀杨兰园')
const logo = computed(() => settings.value?.logo || '/logo.png')
const footer = computed(() => settings.value?.footer || {})
const contact = computed(() => settings.value?.contact || {})
const icp = computed(() => settings.value?.icp || '')

const imageStyle = computed(() => {
  const url = footer.value?.image
  return url ? { backgroundImage: `url(${url})` } : {}
})

const navs = [
  { label: '兰园故事', to: '/about' },
  { label: '兰花品种', to: '/products' },
  { label: '资讯动态', to: '/news' },
  { label: '联系我们', to: '/contact' },
  { label: '用户手册', to: '/manual' },
  { label: '登录 / 注册', to: '/login' }
]
</script>

<template>
  <footer class="mt-2 border-t border-brand-100 bg-brand-900 text-brand-100 has-mobile-tabbar md:mt-16">
    <div class="relative overflow-hidden">
      <!-- 后台自定义图片：置于装饰图之下作为补充底纹 -->
      <div v-if="footer.image" class="absolute inset-0 bg-center bg-cover opacity-25" :style="imageStyle" aria-hidden="true" />
      <!-- 装饰底图：public/decor/footer-ink.webp（可自行替换） -->
      <div class="decor-footer absolute inset-0 opacity-95" aria-hidden="true" />
      <!-- 深色蒙版，保证文字对比度 -->
      <div class="absolute inset-0 bg-brand-900/55" aria-hidden="true" />

      <!-- 兰叶剪影装饰 -->
      <OrchidDecor variant="leaves" tone="light" class="pointer-events-none absolute -bottom-10 right-0 h-64 w-48 opacity-[0.06]" />
      <OrchidDecor variant="branch" tone="light" class="pointer-events-none absolute left-0 top-6 hidden h-28 w-44 opacity-[0.07] lg:block" />

      <!-- 移动端只保留品牌信息，快速导航与联系方式从 md 断点起显示 -->
      <div class="relative z-10 mx-auto grid max-w-6xl gap-8 px-4 py-4 md:grid-cols-3 md:px-6 md:py-16">
        <div class="md:col-span-1">
          <!-- 蜀杨兰园 -->
          <div class="flex items-center gap-3">
            <span class="relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white/10 ring-1 ring-white/25">
              <van-image width="34" height="34" fit="contain" :src="logo" />
            </span>
            <span class="font-serif-cn text-base font-semibold tracking-wide text-cream">{{ siteName }}</span>
          </div>
          <!-- 兰花文案 -->
          <p class="mt-4 max-w-sm text-sm leading-7 text-brand-100/85">{{ footer.slogan }}</p>
          <div class="mt-5  items-center gap-3 hidden md:flex">
            <span class="h-px w-10 bg-gold-500/60" aria-hidden="true" />
            <p class="font-serif-cn text-xs tracking-[0.3em] text-gold-400">兰 · 以 香 远</p>
          </div>
          <div class="mt-6 items-center gap-3 hidden md:flex">
            <OrchidDecor variant="seal" text="兰" class="h-9 w-9" />
            <p class="font-serif-cn text-xs leading-5 tracking-wide text-brand-200/70">
              花开有时，香远益清。<br />
              愿与知音，共赏幽兰。
            </p>
          </div>
        </div>

        <div class="hidden md:block">
          <h3 class="mb-4 flex items-center gap-2 font-serif-cn text-sm font-medium tracking-wider text-cream">
            <span class="h-3 w-px bg-gold-500/70" aria-hidden="true" />
            快速导航
          </h3>
          <ul class="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
            <li v-for="n in navs" :key="n.to">
              <a v-if="n.to === '/manual'" href="/manual" class="tap-text text-brand-100/80 transition-colors hover:text-cream">{{ n.label }}</a>
              <NuxtLink v-else :to="n.to" class="tap-text text-brand-100/80 transition-colors hover:text-cream">{{ n.label }}</NuxtLink>
            </li>
          </ul>
        </div>

        <div class="hidden md:block">
          <h3 class="mb-4 flex items-center gap-2 font-serif-cn text-sm font-medium tracking-wider text-cream">
            <span class="h-3 w-px bg-gold-500/70" aria-hidden="true" />
            联系方式
          </h3>
          <ul class="space-y-2.5 text-sm text-brand-100/80">
            <li v-if="contact.address" class="flex gap-2">
              <van-icon name="location-o" class="mt-0.5 shrink-0 text-gold-400" /> {{ contact.address }}
            </li>
            <li v-if="contact.phone" class="flex gap-2">
              <van-icon name="phone-o" class="mt-0.5 shrink-0 text-gold-400" /> {{ contact.phone }}
            </li>
            <li v-if="contact.email && contact.email !== '待补充'" class="flex gap-2">
              <van-icon name="envelop-o" class="mt-0.5 shrink-0 text-gold-400" /> {{ contact.email }}
            </li>
            <li v-if="contact.wechat" class="flex gap-2">
              <van-icon name="chat-o" class="mt-0.5 shrink-0 text-gold-400" /> {{ contact.wechat }}
            </li>
          </ul>
        </div>
      </div>

      <!-- 回纹装饰条 -->
      <div class="relative z-10 border-t border-white/10" aria-hidden="true">
        <OrchidDecor variant="lattice" tone="light" class="mx-auto h-[19px] w-48 opacity-30" />
      </div>

      <div class="relative z-10 px-4 py- text-center text-xs tracking-wide text-brand-200/70 md:px-6">
        <p>© {{ new Date().getFullYear() }} {{ footer.copyright || siteName }}</p>
        <p v-if="icp" class="mt-0 md:mt-2">
          <a
            href="https://beian.miit.gov.cn/"
            target="_blank"
            rel="noopener noreferrer"
            class="tap-text inline-flex items-center gap-1 transition-colors hover:text-cream"
          >
            {{ icp }}
          </a>
        </p>
      </div>
    </div>
  </footer>
</template>
