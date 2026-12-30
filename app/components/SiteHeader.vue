<script setup>
const route = useRoute()
const { settings } = useSiteSettings()

const siteName = computed(() => settings.value?.siteName || '蜀杨兰园')
const nameEn = computed(() => settings.value?.nameEn || 'SHU YANG LAN YUAN')
const logo = computed(() => settings.value?.logo || '/logo.png')

const navs = [
  { label: '首页', to: '/', icon: 'wap-home-o' },
  { label: '兰园故事', to: '/about', icon: 'manager-o' },
  { label: '兰花品种', to: '/products', icon: 'flower-o' },
  { label: '资讯动态', to: '/news', icon: 'newspaper-o' },
  { label: '联系我们', to: '/contact', icon: 'service-o' }
]

// 侧边菜单开关与移动端底部导航共享同一份状态，
// 「我的」标签可以直接唤起这个抽屉。
const menuOpen = useState('site-menu-open', () => false)

const { data: auth } = await useAuthMe()

const user = computed(() => auth.value?.user || null)
const roleLabel = computed(() => {
  const map = { admin: '管理员', editor: '编辑', user: '兰友' }
  return map[user.value?.role] || ''
})

const isActive = (to) =>
  to === '/'
    ? route.path === '/'
    : to === '/products'
      ? route.path.startsWith('/products') || route.path.startsWith('/orchids')
      : route.path.startsWith(to)

async function logout() {
  await $fetch('/api/auth/logout', { method: 'POST' })
  await refreshNuxtData('auth-me')
  menuOpen.value = false
  await navigateTo('/')
}

watch(
  () => route.fullPath,
  () => {
    menuOpen.value = false
  }
)
</script>

<template>
  <header class="sticky top-0 z-40 border-b border-brand-100/80 bg-cream/90 backdrop-blur">
    <!-- 顶部细金线 + 回纹 -->
    <div class="hidden h-1 border-b border-brand-100/60 bg-gradient-to-r from-transparent via-gold-500/40 to-transparent lg:block" aria-hidden="true" />

    <!-- 刘海屏：顶部安全区留白 -->
    <div class="pt-safe" aria-hidden="true" />

    <!-- 桌面导航从 lg(1024px) 起显示：768~1023px 宽度放不下 5 个导航项 + 2 个按钮，
         强行显示会导致文字折行，故该区间沿用移动端菜单 -->
    <div class="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 lg:h-20 lg:px-6">
      <NuxtLink to="/" class="group flex items-center gap-3">
        <span class="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand-50 ring-1 ring-brand-100 transition group-hover:ring-brand-300 lg:h-12 lg:w-12">
          <van-image class="h-10 w-10 lg:h-12 lg:w-12" :src="logo" />
          <OrchidDecor variant="leaves" tone="dark" class="pointer-events-none absolute inset-0 h-full w-full opacity-[0.06]" />
        </span>
        <span class="leading-tight">
          <span class="block font-serif-cn text-base font-semibold tracking-wide lg:text-lg">{{ siteName }}</span>
          <span class="block text-xs tracking-[0.2em] text-brand-500 lg:text-xs">{{ nameEn }}</span>
        </span>
      </NuxtLink>

      <nav class="hidden items-center gap-1 lg:flex">
        <NuxtLink
          v-for="item in navs"
          :key="item.to"
          :to="item.to"
          class="group relative whitespace-nowrap rounded-full px-4 py-2.5 text-sm transition hover:bg-brand-50 hover:text-brand-700"
          :class="isActive(item.to) ? 'bg-brand-50 font-medium text-brand-700' : 'text-brand-800/80'"
        >
          <van-icon :name="item.icon" size="16" class="mr-1 align-[-2px]" /> {{ item.label }}
          <span
            class="pointer-events-none absolute inset-x-3 -bottom-0.5 h-px origin-left scale-x-0 bg-gold-500 transition-transform duration-300 group-hover:scale-x-100"
            :class="isActive(item.to) ? 'scale-x-100' : ''"
            aria-hidden="true"
          />
        </NuxtLink>
      </nav>

      <div class="flex items-center gap-2">
        <template v-if="user">
          <span class="hidden text-xs text-brand-800/78 lg:inline">
            {{ user.nickname || user.username }}
            <span class="text-brand-500">（{{ roleLabel }}）</span>
          </span>
          <button
            type="button"
            class="btn-paper hidden whitespace-nowrap px-4 py-1.5 text-xs lg:block"
            @click="logout"
          >
            退出
          </button>
        </template>
        <NuxtLink
          v-else
          to="/login"
          class="btn-paper hidden whitespace-nowrap px-4 py-1.5 text-xs lg:block"
        >
          登录 / 注册
        </NuxtLink>

        <NuxtLink
          to="/admin"
          class="btn-ink hidden whitespace-nowrap px-4 py-1.5 text-xs lg:block"
        >
          管理后台
        </NuxtLink>

        <button
          type="button"
          class="tap-lg flex h-11 w-11 items-center justify-center rounded-full border border-brand-200 bg-cream/70 text-brand-700 lg:hidden"
          aria-label="打开菜单"
          @click="menuOpen = true"
        >
          <van-icon name="wap-nav" size="20" />
        </button>
      </div>
    </div>

    <van-popup v-model:show="menuOpen" position="right" class="h-full w-[78vw] max-w-72 bg-cream" teleport="body">
      <div class="flex h-full flex-col">
        <!-- 刘海屏安全区：单独占位，避免与内边距工具类互相覆盖 -->
        <div class="pt-safe" aria-hidden="true" />
        <div class="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto p-4">
          <div class="relative mb-3 flex items-center gap-2 overflow-hidden border-b border-brand-100 pb-4">
            <OrchidDecor variant="flower" tone="dark" class="pointer-events-none absolute -right-4 -top-6 h-24 w-24 opacity-[0.07]" />
            <van-image class="h-10 w-10" :src="logo" />
            <span class="relative font-serif-cn text-base font-semibold">{{ siteName }}</span>
          </div>
        <NuxtLink
          v-for="item in navs"
          :key="item.to"
          :to="item.to"
          class="flex min-h-[44px] items-center gap-3 rounded-lg px-4 py-3 text-sm"
          :class="isActive(item.to) ? 'bg-brand-100 font-medium text-brand-800' : 'text-brand-800/80'"
        >
          <span class="flex h-7 w-7 items-center justify-center rounded-full bg-brand-50 text-brand-600">
            <van-icon :name="item.icon" size="14" />
          </span>
          {{ item.label }}
        </NuxtLink>

        <NuxtLink
          to="/manual"
          class="flex min-h-[44px] items-center gap-3 rounded-lg px-4 py-3 text-sm"
          :class="isActive('/manual') ? 'bg-brand-100 font-medium text-brand-800' : 'text-brand-800/80'"
        >
          <span class="flex h-7 w-7 items-center justify-center rounded-full bg-brand-50 text-brand-600">
            <van-icon name="description-o" size="14" />
          </span>
          用户手册
        </NuxtLink>

        <div class="mt-2 rounded-lg bg-brand-50 px-4 py-3 text-xs text-brand-800/70">
          <template v-if="user">
            <p class="text-sm font-medium text-brand-800">{{ user.nickname || user.username }}</p>
            <p class="mt-0.5">{{ roleLabel }} · {{ user.username }}</p>
            <button type="button" class="mt-2 text-brand-600" @click="logout">退出登录</button>
          </template>
          <template v-else>
            <NuxtLink to="/login" class="text-brand-700">登录 / 注册</NuxtLink>
          </template>
        </div>

        <NuxtLink to="/admin" class="btn-paper mt-1 w-full px-4 py-3 text-sm">
          管理后台
        </NuxtLink>

        <div class="mt-auto flex flex-col items-center gap-2 border-t border-brand-100 pt-4">
          <OrchidDecor variant="seal" text="兰" class="h-9 w-9" />
          <p class="font-serif-cn text-xs tracking-[0.25em] text-brand-400">以兰会友 · 静候知音</p>
        </div>
        </div>
        <!-- 底部小黑条安全区 -->
        <div class="pb-safe" aria-hidden="true" />
      </div>
    </van-popup>
  </header>
</template>
