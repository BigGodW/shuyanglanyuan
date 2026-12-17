<script setup>
useHead({ title: '兰花品种 · 蜀杨兰园' })

const route = useRoute()
const router = useRouter()
const PAGE_SIZE = 12

const { data: catData } = await useAsyncData('orchid-cats', () => $fetch('/api/orchids/categories'))
const { data: typeData } = await useAsyncData('orchid-types', () => $fetch('/api/orchids/types'))

const categories = computed(() => catData.value?.categories || [])
const types = computed(() => typeData.value?.types || [])

// 以 route.query 为筛选真源，便于分享与从详情页「同分类/同类型」跳回
const { data, pending } = await useAsyncData(
  () => `orchid-list-${route.fullPath}`,
  () =>
    $fetch('/api/orchids', {
      query: {
        category: route.query.category || undefined,
        type: route.query.type || undefined,
        q: route.query.q || undefined,
        page: route.query.page || 1,
        pageSize: PAGE_SIZE
      }
    })
)

const items = computed(() => data.value?.items || [])
const total = computed(() => data.value?.total || 0)
const totalPages = computed(() => Math.max(1, Math.ceil(total.value / PAGE_SIZE)))
const activeCategory = computed(() => (route.query.category ? String(route.query.category) : ''))
const activeType = computed(() => (route.query.type ? String(route.query.type) : ''))
const keyword = ref(route.query.q ? String(route.query.q) : '')

function updateQuery(patch) {
  const q = { ...route.query, ...patch }
  Object.keys(q).forEach((k) => {
    if (q[k] === '' || q[k] === null || q[k] === undefined) delete q[k]
  })
  if (patch.page === undefined) delete q.page
  router.replace({ query: q })
}
function setCategory(id) {
  updateQuery({ category: id || undefined, page: undefined })
}
function setType(id) {
  updateQuery({ type: activeType.value === id ? undefined : id, page: undefined })
}
function applySearch() {
  updateQuery({ q: keyword.value.trim() || undefined, page: undefined })
}
function goPage(p) {
  updateQuery({ page: String(Math.min(totalPages.value, Math.max(1, p))) })
}

function priceLabel(item) {
  if (item.price != null) return `¥${Number(item.price).toLocaleString('zh-CN')}`
  return item.price_text || '价格面议'
}
function stockLabel(item) {
  if (item.stock > 0) return `有货 · ${item.stock} 盆`
  return '暂无现货'
}
</script>

<template>
  <div>
    <PageBanner
      eyebrow="ORCHID VARIETIES"
      title="兰花品种"
      desc="按兰种分类与花型类型浏览兰园在售与珍藏品种。"
    />

    <div class="mx-auto max-w-6xl px-4 py-8 md:px-6 md:py-12">
      <!-- 分类筛选 -->
      <div class="-mx-4 overflow-x-auto px-4 pb-2 md:mx-0 md:px-0">
        <div class="flex min-w-max items-center gap-2">
          <span class="shrink-0 text-xs text-brand-800/50">兰种</span>
          <button
            type="button"
            class="rounded-full border px-4 py-1.5 text-sm transition"
            :class="!activeCategory ? 'border-brand-600 bg-brand-600 text-cream' : 'border-brand-200 bg-white text-brand-800/80'"
            @click="setCategory('')"
          >
            全部
          </button>
          <button
            v-for="c in categories"
            :key="c.id"
            type="button"
            class="rounded-full border px-4 py-1.5 text-sm transition"
            :class="activeCategory === String(c.id) ? 'border-brand-600 bg-brand-600 text-cream' : 'border-brand-200 bg-white text-brand-800/80'"
            @click="setCategory(String(c.id))"
          >
            {{ c.name }} <span class="text-[10px] opacity-60">{{ c.count }}</span>
          </button>
        </div>
      </div>

      <!-- 类型筛选 + 搜索 -->
      <div class="mt-3 flex flex-col gap-3 rounded-xl border border-brand-100 bg-white p-4 md:flex-row md:items-center">
        <div class="-mx-1 flex flex-1 flex-wrap items-center gap-1.5">
          <span class="shrink-0 px-1 text-xs text-brand-800/50">花型</span>
          <button
            type="button"
            class="rounded-full border px-2.5 py-0.5 text-xs transition"
            :class="!activeType ? 'border-gold-500 bg-gold-500 text-white' : 'border-brand-200 bg-white text-brand-800/70 hover:border-gold-400'"
            @click="setType('')"
          >
            全部
          </button>
          <button
            v-for="t in types"
            :key="t.id"
            type="button"
            class="rounded-full border px-2.5 py-0.5 text-xs transition"
            :class="activeType === String(t.id) ? 'border-gold-500 bg-gold-500 text-white' : 'border-brand-200 bg-white text-brand-800/70 hover:border-gold-400'"
            @click="setType(String(t.id))"
          >
            {{ t.name }}
          </button>
        </div>
        <div class="flex items-center gap-2 md:w-72">
          <input
            v-model="keyword"
            type="text"
            placeholder="搜索品种名称 / 简介"
            class="h-9 min-w-0 flex-1 rounded-lg border border-brand-100 bg-brand-50/30 px-3 text-sm outline-none focus:border-brand-400"
            @keyup.enter="applySearch"
          />
          <van-button size="small" type="primary" @click="applySearch">搜索</van-button>
        </div>
      </div>

      <!-- 列表 -->
      <div class="mt-6">
        <van-loading v-if="pending" class="py-10" vertical>加载中…</van-loading>
        <van-empty v-else-if="!items.length" description="暂无符合条件的品种" />
        <div v-else class="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4 md:gap-5">
          <NuxtLink
            v-for="item in items"
            :key="item.id"
            :to="`/orchids/${item.id}`"
            class="group flex flex-col overflow-hidden rounded-2xl border border-brand-100 bg-white transition hover:border-brand-300 hover:shadow-md"
          >
            <div class="relative aspect-square overflow-hidden bg-brand-50">
              <img
                v-if="item.cover"
                :src="item.cover"
                :alt="item.name"
                class="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                loading="lazy"
              />
              <div v-else class="flex h-full items-center justify-center text-brand-300">
                <van-icon name="flower-o" size="32" />
              </div>
              <span v-if="item.category" class="absolute left-2 top-2">
                <van-tag plain size="medium" class="!bg-white/90">{{ item.category.name }}</van-tag>
              </span>
              <span v-if="item.stock <= 0" class="absolute right-2 top-2">
                <van-tag type="default" size="medium" class="!bg-white/90">暂无现货</van-tag>
              </span>
            </div>
            <div class="flex flex-1 flex-col p-3 md:p-4">
              <div class="flex items-center justify-between gap-2">
                <h2 class="truncate text-sm font-medium md:text-base">{{ item.name }}</h2>
                <span v-if="item.type" class="shrink-0 text-[11px] text-gold-600">{{ item.type.name }}</span>
              </div>
              <p class="mt-1.5 line-clamp-2 text-xs leading-relaxed text-brand-800/60">{{ item.summary }}</p>
              <div class="mt-auto flex items-end justify-between gap-2 pt-3">
                <span class="text-sm font-medium text-gold-600">{{ priceLabel(item) }}</span>
                <span class="text-[11px]" :class="item.stock > 0 ? 'text-brand-500' : 'text-brand-800/40'">
                  {{ stockLabel(item) }}
                </span>
              </div>
            </div>
          </NuxtLink>
        </div>
      </div>

      <!-- 分页 -->
      <div v-if="totalPages > 1" class="mt-8 flex items-center justify-center gap-3">
        <van-button size="small" plain :disabled="!route.query.page || Number(route.query.page) <= 1" @click="goPage(Number(route.query.page || 1) - 1)">
          上一页
        </van-button>
        <span class="text-xs text-brand-800/60">{{ route.query.page || 1 }} / {{ totalPages }}</span>
        <van-button
          size="small"
          plain
          :disabled="Number(route.query.page || 1) >= totalPages"
          @click="goPage(Number(route.query.page || 1) + 1)"
        >
          下一页
        </van-button>
      </div>
    </div>
  </div>
</template>
