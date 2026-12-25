<script setup>
import { showToast, showConfirmDialog } from 'vant'

definePageMeta({ layout: 'admin', middleware: 'admin-auth' })
useHead({ title: '兰花品种管理 · 蜀杨兰园后台' })

const requestFetch = useRequestFetch()
const PAGE_SIZE = 10

const filters = reactive({ category: '', type: '', status: '', recommended: '', q: '', page: 1 })
const keyword = ref('')

const { data, refresh, pending } = await useAsyncData('admin-orchids-list', () =>
  requestFetch('/api/admin/orchids', {
    query: {
      category: filters.category || undefined,
      type: filters.type || undefined,
      status: filters.status || undefined,
      recommended: filters.recommended === '1' ? '1' : undefined,
      q: filters.q || undefined,
      page: filters.page,
      pageSize: PAGE_SIZE
    }
  })
)

watch(
  [() => filters.category, () => filters.type, () => filters.status, () => filters.recommended, () => filters.q, () => filters.page],
  () => refresh()
)

const { data: catData } = await useAsyncData('admin-orchids-cats-list', () =>
  requestFetch('/api/admin/orchids/categories')
)
const { data: typeData } = await useAsyncData('admin-orchids-types-list', () =>
  requestFetch('/api/admin/orchids/types')
)
const categories = computed(() => catData.value?.categories || [])
const types = computed(() => typeData.value?.types || [])

const items = computed(() => data.value?.items || [])
const total = computed(() => data.value?.total || 0)
const totalPages = computed(() => Math.max(1, Math.ceil(total.value / PAGE_SIZE)))

function fmtDate(iso) {
  if (!iso) return '—'
  const d = new Date(iso)
  if (isNaN(d.getTime())) return '—'
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
}
function priceLabel(o) {
  if (o.price != null) return `¥${o.price}`
  return o.price_text || '面议'
}
function applySearch() {
  filters.q = keyword.value.trim()
  filters.page = 1
}
function resetFilters() {
  filters.category = ''
  filters.type = ''
  filters.status = ''
  filters.recommended = ''
  filters.q = ''
  keyword.value = ''
  filters.page = 1
}
function goPage(p) {
  const target = Math.min(totalPages.value, Math.max(1, p))
  if (target !== filters.page) filters.page = target
}

async function removeOrchid(o) {
  try {
    await showConfirmDialog({
      title: '删除品种',
      message: `确定删除「${o.name}」吗？删除后不可恢复。`,
      confirmButtonColor: '#ee0a24'
    })
  } catch {
    return
  }
  try {
    await $fetch(`/api/admin/orchids/${o.id}`, { method: 'DELETE' })
    showToast({ type: 'success', message: '已删除' })
    await refresh()
  } catch (e) {
    showToast({ type: 'fail', message: e?.data?.message || '删除失败' })
  }
}
</script>

<template>
  <div>
    <div class="mb-5 flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 class="text-lg font-semibold text-brand-900">兰花品种管理</h1>
        <p class="mt-0.5 text-xs text-brand-800/50">共 {{ total }} 个品种 · 草稿与已发布均在此管理</p>
      </div>
      <div class="flex gap-2">
        <NuxtLink to="/admin/orchids/categories">
          <van-button size="small" plain icon="setting-o">分类 / 类型</van-button>
        </NuxtLink>
        <NuxtLink to="/admin/orchids/new">
          <van-button size="small" type="primary" icon="plus">新建品种</van-button>
        </NuxtLink>
      </div>
    </div>

    <!-- 筛选条 -->
    <div class="mb-4 flex flex-wrap items-center gap-2 rounded-xl border border-brand-100 bg-white p-3">
      <select
        v-model="filters.category"
        class="h-9 rounded-lg border border-brand-100 bg-white px-2 text-xs outline-none focus:border-brand-400"
        @change="filters.page = 1"
      >
        <option value="">全部分类</option>
        <option v-for="c in categories" :key="c.id" :value="c.id">{{ c.name }}</option>
      </select>

      <select
        v-model="filters.type"
        class="h-9 rounded-lg border border-brand-100 bg-white px-2 text-xs outline-none focus:border-brand-400"
        @change="filters.page = 1"
      >
        <option value="">全部类型</option>
        <option v-for="t in types" :key="t.id" :value="t.id">{{ t.name }}</option>
      </select>

      <select
        v-model="filters.status"
        class="h-9 rounded-lg border border-brand-100 bg-white px-2 text-xs outline-none focus:border-brand-400"
        @change="filters.page = 1"
      >
        <option value="">全部状态</option>
        <option value="published">已发布</option>
        <option value="draft">草稿</option>
      </select>

      <select
        v-model="filters.recommended"
        class="h-9 rounded-lg border border-brand-100 bg-white px-2 text-xs outline-none focus:border-brand-400"
        @change="filters.page = 1"
      >
        <option value="">全部推荐</option>
        <option value="1">仅看推荐</option>
      </select>

      <div class="flex flex-1 items-center gap-1">
        <input
          v-model="keyword"
          type="text"
          placeholder="搜索品种名称 / 简介"
          class="h-9 min-w-0 flex-1 rounded-lg border border-brand-100 bg-white px-3 text-sm outline-none focus:border-brand-400"
          @keyup.enter="applySearch"
        />
        <van-button size="small" type="primary" @click="applySearch">搜索</van-button>
      </div>

      <van-button size="small" plain @click="resetFilters">重置</van-button>
    </div>

    <!-- 列表 -->
    <div class="overflow-x-auto rounded-xl border border-brand-100 bg-white">
      <van-loading v-if="pending" class="py-10" vertical>加载中…</van-loading>
      <van-empty v-else-if="!items.length" description="暂无品种" />
      <table v-else class="w-full min-w-[760px] text-sm">
        <thead>
          <tr class="border-b border-brand-100 bg-brand-50/40 text-left text-xs text-brand-800/60">
            <th class="px-3 py-2.5 font-medium">品种</th>
            <th class="px-3 py-2.5 font-medium">分类</th>
            <th class="px-3 py-2.5 font-medium">类型</th>
            <th class="px-3 py-2.5 font-medium">价格</th>
            <th class="px-3 py-2.5 font-medium">库存</th>
            <th class="px-3 py-2.5 font-medium">状态</th>
            <th class="px-3 py-2.5 font-medium">浏览</th>
            <th class="px-3 py-2.5 font-medium">更新时间</th>
            <th class="px-3 py-2.5 text-right font-medium">操作</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="o in items"
            :key="o.id"
            class="border-b border-brand-50 last:border-0 hover:bg-brand-50/30"
          >
            <td class="px-3 py-2.5">
              <div class="flex items-center gap-2">
                <img
                  v-if="o.cover"
                  :src="o.cover"
                  :alt="o.name"
                  class="h-10 w-10 shrink-0 rounded object-cover"
                />
                <div
                  v-else
                  class="flex h-10 w-10 shrink-0 items-center justify-center rounded bg-brand-50 text-brand-300"
                >
                  <van-icon name="flower-o" size="16" />
                </div>
                <NuxtLink :to="`/admin/orchids/${o.id}`" class="font-medium text-brand-900 hover:underline">
                  {{ o.name }}
                </NuxtLink>
              </div>
            </td>
            <td class="px-3 py-2.5 text-brand-800/70">{{ o.category?.name || '—' }}</td>
            <td class="px-3 py-2.5 text-brand-800/70">{{ o.type?.name || '—' }}</td>
            <td class="px-3 py-2.5 text-gold-600">{{ priceLabel(o) }}</td>
            <td class="px-3 py-2.5 text-brand-800/70">{{ o.stock }}</td>
            <td class="px-3 py-2.5">
              <div class="flex flex-wrap items-center gap-1">
                <van-tag :type="o.status === 'published' ? 'primary' : 'default'" size="medium">
                  {{ o.status === 'published' ? '已发布' : '草稿' }}
                </van-tag>
                <van-tag v-if="o.is_recommended" color="#b8893a" size="medium">推荐</van-tag>
              </div>
            </td>
            <td class="px-3 py-2.5 text-brand-800/70">{{ o.view_count }}</td>
            <td class="px-3 py-2.5 text-xs text-brand-800/50">{{ fmtDate(o.updated_at) }}</td>
            <td class="px-3 py-2.5">
              <div class="flex justify-end gap-2">
                <NuxtLink :to="`/orchids/${o.id}`" v-if="o.status === 'published'">
                  <van-button size="mini" plain>查看</van-button>
                </NuxtLink>
                <NuxtLink :to="`/admin/orchids/${o.id}`">
                  <van-button size="mini" plain>编辑</van-button>
                </NuxtLink>
                <van-button size="mini" type="danger" plain @click="removeOrchid(o)">删除</van-button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- 分页 -->
    <div v-if="totalPages > 1" class="mt-4 flex items-center justify-center gap-2">
      <van-button size="small" plain :disabled="filters.page <= 1" @click="goPage(filters.page - 1)">
        上一页
      </van-button>
      <span class="text-xs text-brand-800/60">{{ filters.page }} / {{ totalPages }}</span>
      <van-button size="small" plain :disabled="filters.page >= totalPages" @click="goPage(filters.page + 1)">
        下一页
      </van-button>
    </div>
  </div>
</template>
