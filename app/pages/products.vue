<script setup>
const { settings } = useSiteSettings()
const page = computed(() => settings.value?.products || {})

useHead(() => ({ title: page.value.title || '兰花品种' }))

useShareMeta(() => ({
  title: `${page.value.title || '兰花品种'} · ${settings.value?.siteName || '蜀杨兰园'}`,
  description: page.value.desc || settings.value?.seoDescription || ''
}))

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

/* 兰种筛选条：横向滚动 + 右端滑动提示 */
const catScroller = ref(null)
const catHintVisible = ref(false)

// 桌面端支持鼠标按住拖动横向滑动（触摸设备仍走原生滚动）
const { dragging } = useDragScroll(catScroller, {
  enabled: computed(() => import.meta.client && window.matchMedia('(hover: hover) and (pointer: fine)').matches)
})

// 是否还有可滚动内容（未到最右）
// 用 rAF 节流：scroll 事件高频触发时避免连续读取布局属性造成强制重排
let hintRaf = 0
function updateCatHint() {
  if (hintRaf) return
  hintRaf = requestAnimationFrame(() => {
    hintRaf = 0
    const el = catScroller.value
    if (!el) {
      catHintVisible.value = false
      return
    }
    const remaining = el.scrollWidth - el.scrollLeft - el.clientWidth
    catHintVisible.value = remaining > 4
  })
}

// 选中项滚动到可视区域内
function scrollActiveIntoView() {
  const el = catScroller.value
  if (!el) return
  const active = el.querySelector('button.bg-brand-600')
  if (!active) return
  const left = active.offsetLeft
  const right = left + active.offsetWidth
  if (left < el.scrollLeft) {
    el.scrollTo({ left: left - 8, behavior: 'smooth' })
  } else if (right > el.scrollLeft + el.clientWidth) {
    el.scrollTo({ left: right - el.clientWidth + 8, behavior: 'smooth' })
  }
}

onMounted(() => {
  updateCatHint()
  scrollActiveIntoView()
  window.addEventListener('resize', onResize)
})
onBeforeUnmount(() => {
  window.removeEventListener('resize', onResize)
})
watch(
  () => [activeCategory.value, categories.value.length],
  () => {
    nextTick(() => {
      scrollActiveIntoView()
      updateCatHint()
    })
  }
)
// 窗口尺寸变化后重新计算（分类项数量变化会影响是否溢出）
function onResize() {
  nextTick(updateCatHint)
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
      :eyebrow="page.eyebrow"
      :title="page.title || '兰花品种'"
      :desc="page.desc"
    />

    <div class="mx-auto max-w-6xl px-4 py-8 md:px-6 md:py-12">
      <!-- 分类筛选：左侧标签固定，右侧横向滑动 -->
      <div class="ink-wash relative overflow-hidden rounded-2xl border border-brand-100 bg-white/70 px-4 py-4 md:px-6 md:py-5">
        <!-- 装饰底纹 -->
        <div class="decor-card pointer-events-none absolute inset-0 opacity-55" aria-hidden="true" />
        <OrchidDecor variant="leaves" tone="dark" class="pointer-events-none absolute -bottom-8 -right-6 h-32 w-24 opacity-[0.05]" />

        <div class="relative flex items-center gap-3">
          <!-- 固定标签 -->
          <span class="flex shrink-0 items-center gap-1.5 font-serif-cn text-xs tracking-[0.2em] text-brand-600">
            <van-icon name="flower-o" size="12" /> 兰种
          </span>

          <!-- 可滑动区域 -->
          <div class="relative min-w-0 flex-1">
            <div
              ref="catScroller"
              class="scrollbar-hide overflow-x-auto"
              :class="dragging ? 'is-dragging cursor-grabbing select-none' : 'drag-hint'"
              @scroll.passive="updateCatHint"
            >
              <div class="flex w-max items-center gap-2">
                <button
                  type="button"
                  class="btn-seal-chip"
                  :class="!activeCategory ? 'is-active' : ''"
                  @click="setCategory('')"
                >
                  全部
                </button>
                <button
                  v-for="c in categories"
                  :key="c.id"
                  type="button"
                  class="btn-seal-chip"
                  :class="activeCategory === String(c.id) ? 'is-active' : ''"
                  @click="setCategory(String(c.id))"
                >
                  {{ c.name }} <span class="text-xs opacity-60">{{ c.count }}</span>
                </button>
              </div>
            </div>

            <!-- 右端渐隐，提示仍有内容可滑动 -->
            <span
              class="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-white/95 to-transparent transition-opacity duration-200"
              :class="catHintVisible ? 'opacity-100' : 'opacity-0'"
              aria-hidden="true"
            />
          </div>

          <!-- 右端滑动提示：滑到底部淡出，但始终保留占位，避免滑动区宽度变化导致元素跳动 -->
          <span
            class="pointer-events-none flex shrink-0 items-center text-brand-400 transition-opacity duration-200"
            :class="catHintVisible ? 'opacity-100' : 'opacity-0'"
            aria-hidden="true"
          >
            <van-icon
              name="arrow"
              size="13"
              class="animate-[nudge_1.4s_ease-in-out_infinite]"
              :class="catHintVisible ? '' : 'hint-idle'"
            />
          </span>
        </div>
      </div>

      <!-- 类型筛选 + 搜索 -->
      <div class="mt-3 flex flex-col gap-3 rounded-xl border border-brand-100 bg-white p-4 md:flex-row md:items-center md:p-3 md:pl-5">
        <div class="-mx-1 flex flex-1 flex-wrap items-center gap-1.5">
          <span class="flex shrink-0 items-center gap-1.5 px-1 font-serif-cn text-xs tracking-[0.2em] text-gold-600">
            <van-icon name="apps-o" size="12" /> 花型
          </span>
          <button
            type="button"
            class="btn-gold-chip"
            :class="!activeType ? 'is-active' : ''"
            @click="setType('')"
          >
            全部
          </button>
          <button
            v-for="t in types"
            :key="t.id"
            type="button"
            class="btn-gold-chip"
            :class="activeType === String(t.id) ? 'is-active' : ''"
            @click="setType(String(t.id))"
          >
            {{ t.name }}
          </button>
        </div>
        <div class="flex items-center gap-2 md:w-72">
          <input
            v-model="keyword"
            type="text"
            enterkeyhint="search"
            placeholder="搜索品种名称 / 简介"
            class="h-11 min-w-0 flex-1 rounded-lg border border-brand-100 bg-brand-50/30 px-3 text-sm outline-none focus:border-brand-400 md:h-9"
            @keyup.enter="applySearch"
          />
          <van-button size="small" type="primary" class="btn-match-input shrink-0 px-4" @click="applySearch">搜索</van-button>
        </div>
      </div>

      <!-- 结果统计 -->
      <div class="mt-5 flex items-center justify-between gap-3">
        <p class="font-serif-cn text-xs tracking-[0.2em] text-brand-800/70">
          共 <span class="text-gold-600">{{ total }}</span> 株
          <span v-if="activeCategory || activeType || route.query.q" class="ml-1 text-brand-800/62">· 已筛选</span>
        </p>
        <button
          v-if="activeCategory || activeType || route.query.q"
          type="button"
          class="flex min-h-[36px] items-center gap-1 px-1 text-xs text-brand-500 hover:text-brand-700 md:min-h-0"
          @click="updateQuery({ category: undefined, type: undefined, q: undefined, page: undefined })"
        >
          <van-icon name="revoke" size="12" /> 清除筛选
        </button>
      </div>

      <!-- 列表 -->
      <div class="mt-4">
        <van-loading v-if="pending" class="py-10" vertical>加载中…</van-loading>
        <van-empty v-else-if="!items.length" description="暂无符合条件的品种" />
        <div v-else class="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4 md:gap-5">
          <NuxtLink
            v-for="item in items"
            :key="item.id"
            :to="`/orchids/${item.id}`"
            class="lift group relative flex flex-col overflow-hidden rounded-2xl border border-brand-100 bg-white"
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
                <OrchidDecor variant="flower" tone="dark" class="h-20 w-20 opacity-25" />
              </div>
              <!-- 左上：兰种题签（墨底金字） -->
              <span v-if="item.category" class="absolute left-2 top-2">
                <span class="card-tag-ink">{{ item.category.name }}</span>
              </span>
              <!-- 右上：库存标记 -->
              <span v-if="item.stock <= 0" class="absolute right-2 top-2">
                <span class="card-tag-paper is-out">暂无现货</span>
              </span>
              <!-- 底部墨色渐层 -->
              <div class="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-brand-900/25 to-transparent opacity-0 transition group-hover:opacity-100" aria-hidden="true" />
            </div>
            <div class="paper-grain relative flex flex-1 flex-col p-3 md:p-4">
              <div class="flex items-start justify-between gap-2">
                <h2 class="truncate font-serif-cn text-sm font-medium tracking-wide text-brand-900 md:text-base">
                  {{ item.name }}
                </h2>
                <span v-if="item.type" class="card-tag-gold shrink-0">{{ item.type.name }}</span>
              </div>
              <p class="mt-1.5 line-clamp-2 text-xs leading-relaxed text-brand-800/78">{{ item.summary }}</p>
              <!-- 墨线分隔 -->
              <div class="ink-divider mt-3 opacity-40" aria-hidden="true" />
              <!-- 移动端窄栏内价格与库存纵向排列，避免中文被拆行 -->
              <div class="mt-2.5 flex flex-col items-start gap-1 md:flex-row md:items-end md:justify-between md:gap-2">
                <span class="card-price whitespace-nowrap text-sm">{{ priceLabel(item) }}</span>
                <span
                  class="whitespace-nowrap text-xs tracking-wide"
                  :class="item.stock > 0 ? 'text-brand-500' : 'text-brand-800/62'"
                >
                  {{ stockLabel(item) }}
                </span>
              </div>
            </div>
          </NuxtLink>
        </div>
      </div>

      <!-- 分页 -->
      <div v-if="totalPages > 1" class="mt-8 flex items-center justify-center gap-3">
        <van-button size="small" plain class="btn-page" :disabled="!route.query.page || Number(route.query.page) <= 1" @click="goPage(Number(route.query.page || 1) - 1)">
          上一页
        </van-button>
        <span class="text-sm text-brand-800/78 md:text-xs">{{ route.query.page || 1 }} / {{ totalPages }}</span>
        <van-button
          size="small"
          plain
          class="btn-page"
          :disabled="Number(route.query.page || 1) >= totalPages"
          @click="goPage(Number(route.query.page || 1) + 1)"
        >
          下一页
        </van-button>
      </div>
    </div>
  </div>
</template>
