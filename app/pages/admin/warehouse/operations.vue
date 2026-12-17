<script setup>
import { showToast, showConfirmDialog } from 'vant'

definePageMeta({ layout: 'admin', middleware: 'admin-auth' })
useHead({ title: '库存操作 · 蜀杨兰园后台' })

const requestFetch = useRequestFetch()
const { orchids, activeGreenhouses, loadOverview } = useWarehouse()
const ACTION_LABEL = { in: '入库', out: '出库', dead: '死草', transfer: '迁移' }

const form = reactive({
  action: 'in',
  orchidId: '',
  fromGreenhouseId: '',
  fromRowId: '',
  toGreenhouseId: '',
  toRowId: '',
  quantity: 1,
  note: ''
})
const submitting = ref(false)
const sourceLocations = ref([])
const sourceLoading = ref(false)

const sourceGreenhouse = computed(() =>
  sourceLocations.value.find((g) => g.id === String(form.fromGreenhouseId))
)
const targetGreenhouse = computed(() =>
  activeGreenhouses.value.find((g) => g.id === String(form.toGreenhouseId))
)
const sourceRows = computed(() => sourceGreenhouse.value?.rows || [])
const targetRows = computed(() => targetGreenhouse.value?.rows || [])
const needsFrom = computed(() => ['out', 'dead', 'transfer'].includes(form.action))
const needsTo = computed(() => ['in', 'transfer'].includes(form.action))
const selectedOrchid = computed(() =>
  orchids.value.find((o) => o.id === String(form.orchidId))
)
const orchidOptions = computed(() =>
  orchids.value.map((o) => ({
    value: o.id,
    label: `${o.name}（${o.stock} 盆）`,
    keyword: o.name
  }))
)
const selectedOrchidStock = computed(() => selectedOrchid.value?.stock || 0)
const selectedOrchidDeadStock = computed(() => selectedOrchid.value?.deadStock || 0)

async function loadSourceLocations() {
  sourceLocations.value = []
  form.fromGreenhouseId = ''
  form.fromRowId = ''
  if (!form.orchidId || !needsFrom.value) return
  sourceLoading.value = true
  try {
    const data = await requestFetch('/api/admin/warehouse/locations', {
      query: { orchid: form.orchidId }
    })
    sourceLocations.value = data?.locations || []
  } catch (e) {
    showToast({ type: 'fail', message: e?.data?.message || '来源库位加载失败' })
  } finally {
    sourceLoading.value = false
  }
}

function resetFormLocations() {
  form.fromGreenhouseId = ''
  form.fromRowId = ''
  form.toGreenhouseId = ''
  form.toRowId = ''
}

function switchAction() {
  resetFormLocations()
  if (needsFrom.value) loadSourceLocations()
}

watch(() => form.orchidId, () => loadSourceLocations())

async function submitChange() {
  if (!form.orchidId) return showToast({ type: 'fail', message: '请选择兰花品种' })
  const quantity = Number(form.quantity)
  if (!Number.isInteger(quantity) || quantity <= 0) {
    return showToast({ type: 'fail', message: '数量必须为正整数' })
  }
  if (needsFrom.value && !sourceLocations.value.length) {
    return showToast({ type: 'fail', message: '该品种当前没有可操作的库存库位' })
  }
  if (needsFrom.value && (!form.fromGreenhouseId || !form.fromRowId)) {
    return showToast({ type: 'fail', message: '请选择来源大棚和排位' })
  }
  if (needsTo.value && (!form.toGreenhouseId || !form.toRowId)) {
    return showToast({ type: 'fail', message: '请选择目标大棚和排位' })
  }
  try {
    await showConfirmDialog({
      title: '确认操作',
      message: `确认执行${ACTION_LABEL[form.action]} ${quantity} 盆？`,
      confirmButtonColor: '#2f6f4e'
    })
  } catch {
    return
  }
  submitting.value = true
  try {
    await $fetch('/api/admin/warehouse/change', {
      method: 'POST',
      body: {
        action: form.action,
        orchidId: form.orchidId,
        fromGreenhouseId: needsFrom.value ? form.fromGreenhouseId : undefined,
        fromRowId: needsFrom.value ? form.fromRowId : undefined,
        toGreenhouseId: needsTo.value ? form.toGreenhouseId : undefined,
        toRowId: needsTo.value ? form.toRowId : undefined,
        quantity,
        note: form.note
      }
    })
    showToast({ type: 'success', message: `${ACTION_LABEL[form.action]}成功` })
    form.quantity = 1
    form.note = ''
    await loadOverview()
    await loadSourceLocations()
  } catch (e) {
    showToast({ type: 'fail', message: e?.data?.message || '操作失败' })
  } finally {
    submitting.value = false
  }
}

await loadOverview()
</script>

<template>
  <div>
    <div class="mb-5 flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 class="text-sm font-semibold text-brand-900">库存操作</h2>
        <p class="mt-0.5 text-xs text-brand-800/50">入库、出库、死草与库位迁移</p>
      </div>
    </div>

    <section class="rounded-xl border border-brand-100 bg-white p-4">
      <div class="max-w-3xl space-y-3">
        <div class="flex flex-wrap gap-2">
          <button
            v-for="item in Object.entries(ACTION_LABEL)"
            :key="item[0]"
            type="button"
            class="rounded-lg border px-3 py-1.5 text-xs transition"
            :class="form.action === item[0] ? 'border-brand-600 bg-brand-600 text-white' : 'border-brand-100 text-brand-800/70 hover:bg-brand-50'"
            @click="form.action = item[0]; switchAction()"
          >
            {{ item[1] }}
          </button>
        </div>
        <div class="grid grid-cols-2 gap-3">
          <label class="block text-xs">
            <span class="mb-1 block text-brand-800/60">兰花品种</span>
            <SearchableSelect
              v-model="form.orchidId"
              :options="orchidOptions"
              placeholder="请选择品种"
              search-placeholder="搜索品种名称"
            />
          </label>
          <label class="block text-xs">
            <span class="mb-1 block text-brand-800/60">数量（盆）</span>
            <input v-model.number="form.quantity" type="number" min="1" step="1" class="h-9 w-full rounded-lg border border-brand-100 px-2 text-sm outline-none focus:border-brand-400" />
          </label>
        </div>
        <p class="text-xs text-brand-800/50">
          当前选中品种：库存 {{ selectedOrchidStock }} 盆 · 累计死草 {{ selectedOrchidDeadStock }} 盆
        </p>

        <div v-if="needsFrom" class="rounded-lg bg-brand-50/40 p-3">
          <div class="grid grid-cols-2 gap-3">
            <label class="block text-xs">
              <span class="mb-1 block text-brand-800/60">来源大棚</span>
              <select v-model="form.fromGreenhouseId" class="h-9 w-full rounded-lg border border-brand-100 bg-white px-2 text-sm outline-none focus:border-brand-400" :disabled="sourceLoading" @change="form.fromRowId = ''">
                <option value="">请选择大棚</option>
                <option v-for="g in sourceLocations" :key="g.id" :value="g.id">{{ g.name }}</option>
              </select>
            </label>
            <label class="block text-xs">
              <span class="mb-1 block text-brand-800/60">来源排位</span>
              <select v-model="form.fromRowId" class="h-9 w-full rounded-lg border border-brand-100 bg-white px-2 text-sm outline-none focus:border-brand-400">
                <option value="">请选择排位</option>
                <option v-for="r in sourceRows" :key="r.id" :value="r.id">{{ r.name }}</option>
              </select>
            </label>
          </div>
          <p v-if="form.orchidId && !sourceLoading && !sourceLocations.length" class="mt-2 text-xs text-red-600">
            该品种当前没有存放库位，请先入库。
          </p>
        </div>

        <div v-if="needsTo" class="grid grid-cols-2 gap-3 rounded-lg bg-brand-50/40 p-3">
          <label class="block text-xs">
            <span class="mb-1 block text-brand-800/60">目标大棚</span>
            <select v-model="form.toGreenhouseId" class="h-9 w-full rounded-lg border border-brand-100 bg-white px-2 text-sm outline-none focus:border-brand-400" @change="form.toRowId = ''">
              <option value="">请选择大棚</option>
              <option v-for="g in activeGreenhouses" :key="g.id" :value="g.id">{{ g.name }}</option>
            </select>
          </label>
          <label class="block text-xs">
            <span class="mb-1 block text-brand-800/60">目标排位</span>
            <select v-model="form.toRowId" class="h-9 w-full rounded-lg border border-brand-100 bg-white px-2 text-sm outline-none focus:border-brand-400">
              <option value="">请选择排位</option>
              <option v-for="r in targetRows" :key="r.id" :value="r.id">{{ r.name }}（{{ r.quantity }} 盆）</option>
            </select>
          </label>
        </div>

        <label class="block text-xs">
          <span class="mb-1 block text-brand-800/60">备注</span>
          <input v-model="form.note" type="text" maxlength="200" placeholder="选填" class="h-9 w-full rounded-lg border border-brand-100 px-2 text-sm outline-none focus:border-brand-400" />
        </label>
        <van-button type="primary" size="small" :loading="submitting" @click="submitChange">确认{{ ACTION_LABEL[form.action] }}</van-button>
      </div>
    </section>
  </div>
</template>
