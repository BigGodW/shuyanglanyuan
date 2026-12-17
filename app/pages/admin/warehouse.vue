<script setup>
definePageMeta({ layout: 'admin', middleware: 'admin-auth' })
useHead({ title: '仓库管理 · 蜀杨兰园后台' })

const tabs = [
  { key: 'overview', label: '概览 / 大棚', to: '/admin/warehouse' },
  { key: 'operations', label: '库存操作', to: '/admin/warehouse/operations' },
  { key: 'stock', label: '库存明细', to: '/admin/warehouse/stock' },
  { key: 'logs', label: '操作日志', to: '/admin/warehouse/logs' }
]

const route = useRoute()
const activeTab = computed(() => {
  const path = route.path
  return tabs.find((t) => t.key !== 'overview' && path.startsWith(t.to))?.key || 'overview'
})
</script>

<template>
  <div>
    <div class="mb-4">
      <h1 class="text-lg font-semibold text-brand-900">仓库管理</h1>
      <p class="mt-0.5 text-xs text-brand-800/50">大棚排位、库存流转与操作记录</p>
    </div>

    <nav class="mb-5 flex gap-1 overflow-x-auto border-b border-brand-100">
      <NuxtLink
        v-for="tab in tabs"
        :key="tab.key"
        :to="tab.to"
        class="-mb-px shrink-0 border-b-2 px-4 py-2.5 text-sm transition"
        :class="activeTab === tab.key
          ? 'border-brand-600 font-medium text-brand-700'
          : 'border-transparent text-brand-800/60 hover:border-brand-200 hover:text-brand-700'"
      >
        {{ tab.label }}
      </NuxtLink>
    </nav>

    <NuxtPage />
  </div>
</template>
