<script setup>
definePageMeta({ layout: 'admin', middleware: 'admin-auth' })
useHead({ title: '操作日志 · 蜀杨兰园后台' })

const requestFetch = useRequestFetch()
const { orchids, greenhouses, loadOverview } = useWarehouse()
const PAGE_SIZE = 10
const ACTION_LABEL = { in: '入库', out: '出库', dead: '死草', transfer: '迁移' }

const logFilters = reactive({ action: '', orchid: '', greenhouse: '', page: 1 })
const logData = ref(null)
const logPending = ref(false)
const logError = ref('')

function fmtDate(iso) {
  if (!iso) return '—'
  const d = new Date(iso)
  if (isNaN(d.getTime())) return '—'
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
}

async function loadLogs() {
  logPending.value = true
  logError.value = ''
  try {
    logData.value = await requestFetch('/api/admin/warehouse/logs', {
      query: {
        action: logFilters.action || undefined,
        orchid: logFilters.orchid || undefined,
        greenhouse: logFilters.greenhouse || undefined,
        page: logFilters.page,
        pageSize: PAGE_SIZE
      }
    })
  } catch (e) {
    logError.value = e?.data?.message || '操作日志加载失败'
  } finally {
    logPending.value = false
  }
}

watch(
  [() => logFilters.action, () => logFilters.orchid, () => logFilters.greenhouse, () => logFilters.page],
  () => loadLogs()
)

function goLogPage(p) {
  const target = Math.min(logData.value?.totalPages || 1, Math.max(1, p))
  if (target !== logFilters.page) logFilters.page = target
}

await loadOverview()
await loadLogs()
</script>

<template>
  <div>
    <section class="rounded-xl border border-brand-100 bg-white p-4">
      <div class="mb-3 flex items-center justify-between">
        <h2 class="text-sm font-semibold text-brand-900">操作日志</h2>
        <span class="text-xs text-brand-800/50">共 {{ logData?.total || 0 }} 条</span>
      </div>
      <div v-if="logError" class="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
        {{ logError }}
      </div>
      <div class="mb-3 flex flex-wrap items-center gap-2">
        <select v-model="logFilters.action" class="h-9 rounded-lg border border-brand-100 bg-white px-2 text-xs">
          <option value="">全部操作</option>
          <option v-for="(label, key) in ACTION_LABEL" :key="key" :value="key">{{ label }}</option>
        </select>
        <select v-model="logFilters.orchid" class="h-9 rounded-lg border border-brand-100 bg-white px-2 text-xs">
          <option value="">全部品种</option>
          <option v-for="o in orchids" :key="o.id" :value="o.id">{{ o.name }}</option>
        </select>
        <select v-model="logFilters.greenhouse" class="h-9 rounded-lg border border-brand-100 bg-white px-2 text-xs">
          <option value="">全部大棚</option>
          <option v-for="g in greenhouses" :key="g.id" :value="g.id">{{ g.name }}</option>
        </select>
      </div>
      <div class="overflow-x-auto">
        <van-loading v-if="logPending && !logData" class="py-8" vertical>加载中…</van-loading>
        <van-empty v-else-if="!logData?.items?.length" description="暂无操作记录" />
        <table v-else class="w-full min-w-[720px] text-sm">
          <thead>
            <tr class="border-b border-brand-100 bg-brand-50/40 text-left text-xs text-brand-800/60">
              <th class="px-3 py-2 font-medium">时间</th>
              <th class="px-3 py-2 font-medium">操作</th>
              <th class="px-3 py-2 font-medium">品种</th>
              <th class="px-3 py-2 font-medium">库位变化</th>
              <th class="px-3 py-2 font-medium">数量（盆）</th>
              <th class="px-3 py-2 font-medium">备注</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in logData.items" :key="item.id" class="border-b border-brand-50 last:border-0">
              <td class="px-3 py-2 text-xs text-brand-800/60">{{ fmtDate(item.created_at) }}</td>
              <td class="px-3 py-2">
                <span class="rounded px-1.5 py-0.5 text-xs" :class="item.action === 'in' ? 'bg-green-50 text-green-700' : item.action === 'out' ? 'bg-blue-50 text-blue-700' : item.action === 'dead' ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-700'">
                  {{ ACTION_LABEL[item.action] || item.action }}
                </span>
              </td>
              <td class="px-3 py-2">{{ item.orchid?.name || '—' }}</td>
              <td class="px-3 py-2 text-xs text-brand-800/60">{{ [item.from, item.to].filter(Boolean).join(' → ') || '—' }}</td>
              <td class="px-3 py-2 font-medium">{{ item.quantity }}</td>
              <td class="px-3 py-2 text-xs text-brand-800/60">{{ item.note || '—' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <div class="mt-3 flex items-center justify-end gap-2">
        <van-button size="tiny" plain :disabled="logFilters.page <= 1" @click="goLogPage(logFilters.page - 1)">上一页</van-button>
        <span class="text-xs text-brand-800/60">{{ logFilters.page }} / {{ logData?.totalPages || 1 }}</span>
        <van-button size="tiny" plain :disabled="logFilters.page >= (logData?.totalPages || 1)" @click="goLogPage(logFilters.page + 1)">下一页</van-button>
      </div>
    </section>
  </div>
</template>
