<script setup>
import { showToast, showConfirmDialog } from 'vant'

definePageMeta({ layout: 'admin', middleware: 'admin-auth' })
useHead({ title: '仓库概览 · 蜀杨兰园后台' })

const { overview, pendingOverview, overviewError, loadOverview, greenhouses } = useWarehouse()

const newGreenhouseName = ref('')
const greenhouseSaving = ref(false)

async function addGreenhouse() {
  const name = newGreenhouseName.value.trim()
  if (!name) return showToast({ type: 'fail', message: '请输入大棚名称' })
  greenhouseSaving.value = true
  try {
    await $fetch('/api/admin/warehouse/greenhouses', {
      method: 'POST',
      body: { name }
    })
    showToast({ type: 'success', message: '大棚已创建（含 4 个排位）' })
    newGreenhouseName.value = ''
    await loadOverview()
  } catch (e) {
    showToast({ type: 'fail', message: e?.data?.message || '创建失败' })
  } finally {
    greenhouseSaving.value = false
  }
}

async function updateGreenhouse(g, patch) {
  try {
    await $fetch(`/api/admin/warehouse/greenhouses/${g.id}`, { method: 'PATCH', body: patch })
    showToast({ type: 'success', message: '已保存' })
    await loadOverview()
  } catch (e) {
    showToast({ type: 'fail', message: e?.data?.message || '保存失败' })
  }
}

async function removeGreenhouse(g) {
  try {
    await showConfirmDialog({
      title: '删除大棚',
      message: `确定删除「${g.name}」吗？有库存的大棚需先迁出。`,
      confirmButtonColor: '#ee0a24'
    })
  } catch {
    return
  }
  try {
    await $fetch(`/api/admin/warehouse/greenhouses/${g.id}`, { method: 'DELETE' })
    showToast({ type: 'success', message: '已删除' })
    await loadOverview()
  } catch (e) {
    showToast({ type: 'fail', message: e?.data?.message || '删除失败' })
  }
}

await loadOverview()
</script>

<template>
  <div>
    <div class="mb-5 flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 class="text-sm font-semibold text-brand-900">仓库概览</h2>
        <p class="mt-0.5 text-xs text-brand-800/50">
          {{ overview.greenhouses || 0 }} 个大棚 · {{ overview.rows || 0 }} 个排位 · 在库 {{ overview.quantity || 0 }} 盆
        </p>
      </div>
      <van-button size="small" plain icon="replay" :loading="pendingOverview" @click="loadOverview">刷新</van-button>
    </div>

    <div v-if="overviewError" class="mb-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
      {{ overviewError }}
    </div>

    <div class="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4">
      <div class="rounded-xl border border-brand-100 bg-white p-4">
        <p class="text-xs text-brand-800/50">大棚 / 排位</p>
        <p class="mt-1 text-xl font-semibold text-brand-800">{{ overview.greenhouses || 0 }} / {{ overview.rows || 0 }}</p>
      </div>
      <div class="rounded-xl border border-brand-100 bg-white p-4">
        <p class="text-xs text-brand-800/50">库存库位</p>
        <p class="mt-1 text-xl font-semibold text-brand-800">{{ overview.locations || 0 }}</p>
      </div>
      <div class="rounded-xl border border-brand-100 bg-white p-4">
        <p class="text-xs text-brand-800/50">在库总盆数</p>
        <p class="mt-1 text-xl font-semibold text-brand-800">{{ overview.quantity || 0 }}</p>
      </div>
      <div class="rounded-xl border border-brand-100 bg-white p-4">
        <p class="text-xs text-brand-800/50">累计死草</p>
        <p class="mt-1 text-xl font-semibold text-brand-800">{{ overview.deadTotal || 0 }} <span class="text-xs font-normal">盆 / {{ overview.deadLogs || 0 }} 次</span></p>
      </div>
    </div>

    <!-- 大棚与排位 -->
    <section class="rounded-xl border border-brand-100 bg-white p-4">
      <div class="mb-3 flex items-center justify-between">
        <h3 class="text-sm font-semibold text-brand-900">大棚与排位</h3>
        <span class="text-xs text-brand-800/50">每棚 4 排 · 点击名称可改名</span>
      </div>
      <div class="max-h-[28rem] space-y-2 overflow-y-auto pr-1">
        <div v-for="g in greenhouses" :key="g.id" class="rounded-lg border border-brand-100 bg-white p-3">
          <div class="flex items-center justify-between gap-2">
            <input
              :value="g.name"
              class="min-w-0 flex-1 border-b border-transparent text-sm font-medium outline-none focus:border-brand-400"
              @change="updateGreenhouse(g, { name: $event.target.value })"
            />
            <button
              type="button"
              class="text-xs"
              :class="g.status === 'active' ? 'text-brand-600' : 'text-red-500'"
              :title="g.status === 'active' ? '点击停用' : '点击启用'"
              @click="updateGreenhouse(g, { status: g.status === 'active' ? 'inactive' : 'active' })"
            >
              {{ g.status === 'active' ? '启用' : '停用' }}
            </button>
            <button type="button" class="text-xs text-red-500" @click="removeGreenhouse(g)">删除</button>
          </div>
          <div class="mt-2 grid grid-cols-4 gap-1.5">
            <div v-for="r in g.rows" :key="r.id" class="rounded bg-brand-50/70 px-1.5 py-1 text-center">
              <p class="text-[11px] text-brand-800/60">{{ r.name }}</p>
              <p class="text-xs font-medium text-brand-800">{{ r.quantity }} 盆</p>
            </div>
          </div>
        </div>
        <van-empty v-if="!greenhouses.length" description="暂无大棚" />
      </div>
      <div class="mt-3 flex gap-2">
        <input v-model="newGreenhouseName" type="text" placeholder="新大棚名称，如：23号大棚" class="h-9 min-w-0 flex-1 rounded-lg border border-brand-100 bg-white px-2 text-sm outline-none focus:border-brand-400" @keyup.enter="addGreenhouse" />
        <van-button size="small" type="primary" :loading="greenhouseSaving" @click="addGreenhouse">新增</van-button>
      </div>
    </section>
  </div>
</template>
