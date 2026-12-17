<script setup>
import OverviewPanel from '~/components/overview/OverviewPanel.vue'
import AudiencePanel from '~/components/overview/AudiencePanel.vue'
import SessionsPanel from '~/components/overview/SessionsPanel.vue'
import VisitsPanel from '~/components/overview/VisitsPanel.vue'

definePageMeta({ layout: 'admin', middleware: 'admin-auth' })

useHead({ title: '运营概览 · 蜀杨兰园后台' })

const requestFetch = useRequestFetch()
const route = useRoute()

const { data: overview, refresh } = await useAsyncData('admin-overview', () =>
  requestFetch('/api/admin/overview')
)
const { data: health } = await useAsyncData('admin-health', () => requestFetch('/api/health'))

const updatedAt = ref(new Date())
const mounted = ref(false)
let timer = null

async function reload() {
  await refresh()
  updatedAt.value = new Date()
}

onMounted(() => {
  mounted.value = true
  timer = setInterval(reload, 10_000)
})
onBeforeUnmount(() => clearInterval(timer))

const tabs = [
  { key: 'overview', label: '概览', component: OverviewPanel },
  { key: 'audience', label: '访客分析', component: AudiencePanel },
  { key: 'sessions', label: '在线会话', component: SessionsPanel },
  { key: 'visits', label: '访问记录', component: VisitsPanel }
]
const TAB_KEYS = tabs.map((t) => t.key)
const activeTab = computed(() => {
  const key = route.query.tab
  return TAB_KEYS.includes(key) ? key : 'overview'
})
const activePanel = computed(() => tabs.find((t) => t.key === activeTab.value)?.component)

function clock(value) {
  if (!value) return '—'
  return new Date(value).toLocaleTimeString('zh-CN', { hour12: false })
}
</script>

<template>
  <div class="space-y-5">
    <header class="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 class="text-xl font-semibold md:text-2xl">运营概览</h1>
        <p class="mt-1 text-xs text-brand-800/55">
          实时在线、访问统计与内容数据（每 10 秒自动刷新，最后更新 {{ mounted ? clock(updatedAt) : '—' }}）
        </p>
      </div>
      <van-button size="small" plain @click="reload">立即刷新</van-button>
    </header>

    <nav class="flex gap-1 overflow-x-auto border-b border-brand-100">
      <NuxtLink
        v-for="tab in tabs"
        :key="tab.key"
        :to="{ path: '/admin', query: { tab: tab.key } }"
        class="-mb-px shrink-0 border-b-2 px-4 py-2.5 text-sm transition"
        :class="activeTab === tab.key
          ? 'border-brand-600 font-medium text-brand-700'
          : 'border-transparent text-brand-800/60 hover:border-brand-200 hover:text-brand-700'"
      >
        {{ tab.label }}
      </NuxtLink>
    </nav>

    <component
      :is="activePanel"
      :overview="overview"
      :health="health"
      :ready="mounted"
    />
  </div>
</template>
