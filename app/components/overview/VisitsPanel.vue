<script setup>
import { showToast } from 'vant'

/** 访问记录面板：最近访问 + CSV 导出 */
const props = defineProps({
  overview: { type: Object, default: null },
  ready: { type: Boolean, default: false }
})

const visits = computed(() => props.overview?.visits || [])

const exportRange = ref('7d')
const exporting = ref(false)
const EXPORT_RANGES = [
  { value: 'today', label: '今日' },
  { value: '7d', label: '近 7 天' },
  { value: '30d', label: '近 30 天' },
  { value: 'all', label: '全部' }
]

async function exportVisits() {
  if (exporting.value) return
  exporting.value = true
  try {
    const blob = await $fetch('/api/admin/overview/export', {
      query: { range: exportRange.value },
      responseType: 'blob'
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    const day = new Date().toISOString().slice(0, 10)
    a.download = `访问记录-${day}-${exportRange.value}.csv`
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
    showToast({ type: 'success', message: '导出成功' })
  } catch (e) {
    showToast({ type: 'fail', message: e?.data?.message || '导出失败' })
  } finally {
    exporting.value = false
  }
}
</script>

<template>
  <section class="rounded-xl border border-brand-100 bg-white">
    <div class="flex flex-wrap items-center justify-between gap-2 border-b border-brand-50 px-4 py-3">
      <h2 class="text-sm font-medium">最近访问记录</h2>
      <div class="flex items-center gap-2">
        <select v-model="exportRange" class="h-8 rounded-lg border border-brand-100 bg-white px-2 text-xs outline-none focus:border-brand-400">
          <option v-for="r in EXPORT_RANGES" :key="r.value" :value="r.value">{{ r.label }}</option>
        </select>
        <van-button size="tiny" plain icon="down-arrow" :loading="exporting" @click="exportVisits">导出 CSV</van-button>
      </div>
    </div>
    <ul class="divide-y divide-brand-50">
      <li v-for="(item, index) in visits" :key="index" class="flex items-center justify-between gap-3 px-4 py-2.5">
        <div class="min-w-0">
          <p class="truncate text-xs text-brand-800/80">
            <span class="text-brand-800/45">{{ ROLE_LABEL[item.role] || item.role }}</span>
            <span class="mx-1 text-brand-800/25">·</span>{{ item.path }}
          </p>
          <p class="mt-0.5 text-[11px] text-brand-800/40">
            {{ item.nickname || item.username || '游客' }} · {{ item.ip || '—' }}<template v-if="locationText(item)"> · <span class="text-brand-700/70">{{ locationText(item) }}</span></template> · {{ DEVICE_LABEL[item.device_type] || '电脑' }}/{{ CLIENT_LABEL[item.client_type] || '网页' }} · {{ shortUA(item.ua) }}
          </p>
        </div>
        <span class="shrink-0 text-[11px] text-brand-800/40">{{ ready ? clock(item.created_at) : '—' }}</span>
      </li>
    </ul>
    <van-empty v-if="!visits.length" description="暂无访问记录" />
  </section>
</template>
