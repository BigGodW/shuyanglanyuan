<script setup>
const route = useRoute()

const navs = [
  { label: '首页', to: '/',icon:'wap-home-o' },
  { label: '兰园故事', to: '/about',icon:'manager-o' },
  { label: '兰花品种', to: '/products',icon:'flower-o' },
  { label: '资讯动态', to: '/news',icon:'newspaper-o' },
  { label: '联系我们', to: '/contact',icon:'service-o' }
]

const menuOpen = ref(false)

const requestFetch = useRequestFetch()
const { data: auth } = await useAsyncData('auth-me', () => requestFetch('/api/auth/me'), {
  default: () => ({ user: null })
})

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
    <div class="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 md:h-20 md:px-6">
      <NuxtLink to="/" class="flex items-center gap-3">
        <!-- <span
          class="flex h-9 w-9 items-center justify-center rounded-full bg-brand-700 text-sm font-semibold text-cream md:h-10 md:w-10"
        >
          兰
        </span> -->
        <van-image class="h-12 w-12" src="/logo.png"></van-image>
        <span class="leading-tight">
          <span class="block text-base font-semibold tracking-wide md:text-lg">蜀杨兰园</span>
          <span class="block text-[10px] tracking-[0.2em] text-brand-500 md:text-xs">
            SHU YANG LAN YUAN
          </span>
        </span>
      </NuxtLink>

      <nav class="hidden items-center gap-1 md:flex">
        <NuxtLink
          v-for="item in navs"
          :key="item.to"
          :to="item.to"
          class="rounded-full px-4 py-2 text-sm transition hover:bg-brand-50 hover:text-brand-700"
          :class="isActive(item.to) ? 'bg-brand-50 font-medium text-brand-700' : 'text-brand-800/80'"
        >
         <van-icon :name="item.icon" size="16" /> {{ item.label }}
        </NuxtLink>
      </nav>

      <div class="flex items-center gap-2">
        <template v-if="user">
          <span class="hidden text-xs text-brand-800/60 md:inline">
            {{ user.nickname || user.username }}
            <span class="text-brand-500">（{{ roleLabel }}）</span>
          </span>
          <button
            type="button"
            class="hidden rounded-full border border-brand-200 px-4 py-1.5 text-xs text-brand-700 transition hover:border-brand-400 hover:bg-brand-50 md:block"
            @click="logout"
          >
            退出
          </button>
        </template>
        <NuxtLink
          v-else
          to="/login"
          class="hidden rounded-full border border-brand-200 px-4 py-1.5 text-xs text-brand-700 transition hover:border-brand-400 hover:bg-brand-50 md:block"
        >
          登录 / 注册
        </NuxtLink>

        <NuxtLink
          to="/admin"
          class="hidden rounded-full bg-brand-700 px-4 py-1.5 text-xs text-cream transition hover:bg-brand-800 md:block"
        >
          管理后台
        </NuxtLink>

        <button
          type="button"
          class="flex h-9 w-9 items-center justify-center rounded-full border border-brand-200 text-brand-700 md:hidden"
          aria-label="打开菜单"
          @click="menuOpen = true"
        >
          <van-icon name="wap-nav" size="18" />
        </button>
      </div>
    </div>

    <van-popup v-model:show="menuOpen" position="right" class="w-40 h-full bg-cream" teleport="body">
      <div class="flex h-full flex-col gap-1 p-4">
        <NuxtLink
          v-for="item in navs"
          :key="item.to"
          :to="item.to"
          class="rounded-lg px-4 py-3 text-sm"
          :class="isActive(item.to) ? 'bg-brand-100 font-medium text-brand-800' : 'text-brand-800/80'"
        >
           <van-icon :name="item.icon" size="16" class="mr-2" />{{ item.label }}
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

        <NuxtLink to="/admin" class="mt-1 rounded-lg border border-brand-200 px-4 py-3 text-sm text-brand-700">
          管理后台
        </NuxtLink>
      </div>
    </van-popup>
  </header>
</template>
