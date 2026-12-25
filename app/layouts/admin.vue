<script setup>
const route = useRoute()
const router = useRouter()
const ALL_NAVS = [
  { label: '运营概览', to: '/admin', icon: 'chart-trending-o', roles: ['admin', 'editor'] },
  { label: '留言管理', to: '/admin/messages', icon: 'chat-o', roles: ['admin', 'editor'] },
  { label: '评论管理', to: '/admin/comments', icon: 'comment-o', roles: ['admin', 'editor'] },
  { label: '资讯管理', to: '/admin/news', icon: 'newspaper-o', roles: ['admin', 'editor'] },
  { label: '兰花品种', to: '/admin/orchids', icon: 'flower-o', roles: ['admin', 'editor'] },
  { label: '仓库管理', to: '/admin/warehouse', icon: 'shop-o', roles: ['admin', 'editor'] },
  { label: '素材库', to: '/admin/media', icon: 'photo-o', roles: ['admin', 'editor'] },
  { label: '用户管理', to: '/admin/users', icon: 'friends-o', roles: ['admin'] },
  { label: '小程序管理', to: '/admin/miniprogram', icon: 'wap-home-o', roles: ['admin'] },
  { label: '站点设置', to: '/admin/settings', icon: 'setting-o', roles: ['admin'] }
]

const ROLE_LABEL = { admin: '管理员', editor: '编辑', user: '登录用户', guest: '游客' }

const { data: staff } = await useStaffUser()

const navs = computed(() =>
  ALL_NAVS.filter((item) => !staff.value || item.roles.includes(staff.value.role))
)

const drawer = ref(false)

const isActive = (to) => (to === '/admin' ? route.path === '/admin' : route.path.startsWith(to))

async function logout() {
  await $fetch('/api/admin/logout', { method: 'POST' })
  useState('staffUser', () => null).value = null
  router.push('/admin/login')
}
</script>

<template>
  <div class="min-h-screen bg-brand-50/40 pb-safe">
    <!-- 移动端顶栏 -->
    <header
      class="sticky top-0 z-30 border-b border-brand-100 bg-white px-4 pt-safe md:hidden"
    >
      <div class="flex h-14 items-center justify-between">
        <div class="flex items-center gap-2">
          <button
            type="button"
            class="tap-lg flex h-11 w-11 items-center justify-center rounded-lg border border-brand-100"
            aria-label="打开后台菜单"
            @click="drawer = true"
          >
            <van-icon name="wap-nav" size="20" />
          </button>
          <span class="text-sm font-medium">蜀杨兰园 · 管理后台</span>
        </div>
        <button type="button" class="tap-text text-xs text-brand-600" @click="logout">退出</button>
      </div>
    </header>

    <div class="mx-auto flex max-w-7xl">
      <!-- PC 侧边栏 -->
      <aside class="sticky top-0 hidden h-screen w-56 shrink-0 flex-col border-r border-brand-100 bg-white md:flex">
        <div class="flex h-16 items-center gap-2 border-b border-brand-100 px-5">
          <!-- <span class="flex h-8 w-8 items-center justify-center rounded-full bg-brand-700 text-xs text-cream">
            兰
          </span> -->
          <van-image class="h-8 w-8" src="/logo.png"></van-image>
          <span class="text-sm font-semibold">管理后台</span>
        </div>

        <div class="border-b border-brand-50 px-5 py-3">
          <p class="truncate text-sm font-medium">{{ staff?.nickname || staff?.username || '未登录' }}</p>
          <p class="mt-0.5 text-xs text-brand-500">
            {{ ROLE_LABEL[staff?.role] || '—' }}<span v-if="staff"> · {{ staff.username }}</span>
          </p>
        </div>

        <nav class="flex-1 space-y-1 p-3">
          <NuxtLink
            v-for="item in navs"
            :key="item.to"
            :to="item.to"
            class="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition"
            :class="isActive(item.to) ? 'bg-brand-50 font-medium text-brand-800' : 'text-brand-800/70 hover:bg-brand-50/60'"
          >
            <van-icon :name="item.icon" size="16" />
            {{ item.label }}
          </NuxtLink>
        </nav>

        <div class="space-y-2 border-t border-brand-100 p-3 text-xs">
          <NuxtLink to="/" class="block rounded-lg px-3 py-2 text-brand-700 hover:bg-brand-50">
            返回官网
          </NuxtLink>
          <button
            type="button"
            class="w-full rounded-lg px-3 py-2 text-left text-brand-700 hover:bg-brand-50"
            @click="logout"
          >
            退出登录
          </button>
        </div>
      </aside>

      <main class="min-w-0 flex-1 px-4 py-4 md:px-8 md:py-8">
        <slot />
      </main>
    </div>

    <van-popup v-model:show="drawer" position="left" class="h-full w-[72vw] max-w-60 bg-white" teleport="body">
      <div class="flex h-14 items-center border-b border-brand-100 px-4 text-sm font-medium">
        蜀杨兰园 · 后台
      </div>
      <div class="border-b border-brand-50 px-4 py-3">
        <p class="text-sm font-medium">{{ staff?.nickname || staff?.username || '未登录' }}</p>
        <p class="text-xs text-brand-500">{{ ROLE_LABEL[staff?.role] || '—' }}</p>
      </div>
      <nav class="space-y-1 p-3">
        <NuxtLink
          v-for="item in navs"
          :key="item.to"
          :to="item.to"
          class="flex min-h-[44px] items-center gap-3 rounded-lg px-3 py-3 text-sm"
          :class="isActive(item.to) ? 'bg-brand-50 font-medium text-brand-800' : 'text-brand-800/70'"
          @click="drawer = false"
        >
          <van-icon :name="item.icon" size="16" />
          {{ item.label }}
        </NuxtLink>
        <NuxtLink to="/" class="flex min-h-[44px] items-center gap-3 rounded-lg px-3 py-3 text-sm text-brand-800/70">
          <van-icon name="wap-home-o" size="16" />
          返回官网
        </NuxtLink>
      </nav>
    </van-popup>
  </div>
</template>
