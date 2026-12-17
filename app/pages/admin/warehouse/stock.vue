<script setup>
definePageMeta({ layout: 'admin', middleware: 'admin-auth' })
useHead({ title: '库存明细 · 蜀杨兰园后台' })

const requestFetch = useRequestFetch()
const { orchids, greenhouses, loadOverview } = useWarehouse()
const PAGE_SIZE = 10

const stockFilters = reactive({ orchid: '', greenhouse: '', row: '', q: '', page: 1 })
const stockKeyword = ref('')
const stockData = ref(null)
const stockPending = ref(false)
const stockError = ref('')

function fmtDate(iso) {
  if (!iso) return '—'
  const d = new Date(iso)
  if (isNaN(d.getTime())) return '—'
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
}

async function loadStock() {
  stockPending.value = true
  stockError.value = ''
  try {
    stockData.value = await requestFetch('/api/admin/warehouse/stock', {
      query: {
        orchid: stockFilters.orchid || undefined,
        greenhouse: stockFilters.greenhouse || undefined,
        row: stockFilters.row || undefined,
        q: stockFilters.q || undefined,
        page: stockFilters.page,
        pageSize: PAGE_SIZE
      }
    })
  } catch (e) {
    stockError.value = e?.data?.message || '库存数据加载失败'
  } finally {
    stockPending.value = false
  }
}

watch(
  [() => stockFilters.orchid, () => stockFilters.greenhouse, () => stockFilters.row, () => stockFilters.page],
  () => loadStock()
)

const rowsForFilter = computed(() => {
  const gh = greenhouses.value.find((g) => g.id === String(stockFilters.greenhouse))
  return gh?.rows || []
})

function applyStockSearch() {
  stockFilters.q = stockKeyword.value.trim()
  stockFilters.page = 1
  loadStock()
}

function resetStockFilters() {
  stockFilters.orchid = ''
  stockFilters.greenhouse = ''
  stockFilters.row = ''
  stockFilters.q = ''
  stockKeyword.value = ''
  stockFilters.page = 1
  loadStock()
}

function goStockPage(p) {
  const target = Math.min(stockData.value?.totalPages || 1, Math.max(1, p))
  if (target !== stockFilters.page) stockFilters.page = target
}

await loadOverview()
await loadStock()
</script>

<template>
  <div>
    <section class="rounded-xl border border-brand-100 bg-white p-4">
      <div class="mb-3 flex items-center justify-between">
        <h2 class="text-sm font-semibold text-brand-900">库存明细</h2>
        <span class="text-xs text-brand-800/50">共 {{ stockData?.total || 0 }} 个品种</span>
      </div>
      <div v-if="stockError" class="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
        {{ stockError }}
      </div>
      <div class="mb-3 flex flex-wrap items-center gap-2">
        <select v-model="stockFilters.orchid" class="h-9 rounded-lg border border-brand-100 bg-white px-2 text-xs">
          <option value="">全部品种</option>
          <option v-for="o in orchids" :key="o.id" :value="o.id">{{ o.name }}</option>
        </select>
        <select v-model="stockFilters.greenhouse" class="h-9 rounded-lg border border-brand-100 bg-white px-2 text-xs" @change="stockFilters.row = ''">
          <option value="">全部大棚</option>
          <option v-for="g in greenhouses" :key="g.id" :value="g.id">{{ g.name }}</option>
        </select>
        <select v-model="stockFilters.row" class="h-9 rounded-lg border border-brand-100 bg-white px-2 text-xs">
          <option value="">全部排位</option>
          <option v-for="r in rowsForFilter" :key="r.id" :value="r.id">{{ r.name }}</option>
        </select>
        <input v-model="stockKeyword" type="text" placeholder="名称/大棚/排位" class="h-9 min-w-0 flex-1 rounded-lg border border-brand-100 px-3 text-sm" @keyup.enter="applyStockSearch" />
        <van-button size="small" type="primary" @click="applyStockSearch">搜索</van-button>
        <van-button size="small" plain @click="resetStockFilters">重置</van-button>
      </div>
      <div class="overflow-x-auto">
        <van-loading v-if="stockPending && !stockData" class="py-8" vertical>加载中…</van-loading>
        <van-empty v-else-if="!stockData?.items?.length" description="暂无库存" />
        <table v-else class="w-full min-w-[860px] text-sm">
          <thead>
            <tr class="border-b border-brand-100 bg-brand-50/40 text-left text-xs text-brand-800/60">
              <th class="px-3 py-2 font-medium">品种</th>
              <th class="px-3 py-2 font-medium">分类/类型</th>
              <th class="px-3 py-2 font-medium">库位分布</th>
              <th class="px-3 py-2 font-medium">库位数</th>
              <th class="px-3 py-2 font-medium">合计（盆）</th>
              <th class="px-3 py-2 font-medium">更新时间</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in stockData.items" :key="item.id" class="border-b border-brand-50 last:border-0">
              <td class="px-3 py-2">
                <div class="flex items-center gap-2">
                  <img v-if="item.orchid.cover" :src="item.orchid.cover" class="h-8 w-8 rounded object-cover" />
                  <span class="font-medium">{{ item.orchid.name }}</span>
                </div>
              </td>
              <td class="px-3 py-2 text-xs text-brand-800/60">{{ [item.orchid.category, item.orchid.type].filter(Boolean).join(' / ') || '—' }}</td>
              <td class="px-3 py-2">
                <div class="space-y-0.5">
                  <div
                    v-for="location in item.locations"
                    :key="`${location.greenhouse.id}-${location.row.id}`"
                    class="text-xs text-brand-800/70"
                  >
                    {{ location.greenhouse.name }} · {{ location.row.name }}
                    <span class="ml-1 font-medium text-brand-700">{{ location.quantity }} 盆</span>
                  </div>
                </div>
              </td>
              <td class="px-3 py-2 text-xs text-brand-800/60">{{ item.locationCount }}</td>
              <td class="px-3 py-2 font-semibold text-brand-700">{{ item.quantity }}</td>
              <td class="px-3 py-2 text-xs text-brand-800/60">{{ fmtDate(item.updated_at) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <div class="mt-3 flex items-center justify-end gap-2">
        <van-button size="tiny" plain :disabled="stockFilters.page <= 1" @click="goStockPage(stockFilters.page - 1)">上一页</van-button>
        <span class="text-xs text-brand-800/60">{{ stockFilters.page }} / {{ stockData?.totalPages || 1 }}</span>
        <van-button size="tiny" plain :disabled="stockFilters.page >= (stockData?.totalPages || 1)" @click="goStockPage(stockFilters.page + 1)">下一页</van-button>
      </div>
    </section>
  </div>
</template>
