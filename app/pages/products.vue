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

const requestFetch = useRequestFetch()
const { data: auth } = await useAsyncData('auth-me', () => requestFetch('/api/auth/me'), {
  default: () => ({ user: null })
})
// 库存信息仅对编辑、管理员可见
const canViewStock = computed(() => ['admin', 'editor'].includes(auth.value?.user?.role))

const { data: catData } = await useAsyncData('orchid-cats', () => $fetch('/api/orchids/categories'))
const { data: typeData } = await useAsyncData('orchid-types', () => $fetch('/api/orchids/types'))

const categories = computed(() => catData.value?.categories || [])
const types = computed(() => typeData.value?.types || [])

// 以 route.query 为筛选真源，便于分享与从详情页「同分类/同类型」跳回
// key 固定 + watch 刷新：筛选变化时保留旧列表，避免整块 loading 造成闪屏
const { data, pending, refresh } = await useAsyncData(
  'orchid-list',
  () =>
    requestFetch('/api/orchids', {
      query: {
        category: route.query.category || undefined,
        type: route.query.type || undefined,
        q: route.query.q || undefined,
        page: route.query.page || 1,
        pageSize: PAGE_SIZE
      }
    }),
  { default: () => null }
)

// 筛选、搜索、翻页变化后刷新列表
watch(
  () => route.fullPath,
  () => refresh()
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

/* 横向滑动筛选条（品种 / 花型）：共用同一套滚动与提示逻辑 */
const catScroller = ref(null)
const catHintVisible = ref(false)
const typeScroller = ref(null)
const typeHintVisible = ref(false)

// 桌面端支持鼠标按住拖动横向滑动（触摸设备仍走原生滚动）
const dragEnabled = computed(
  () => import.meta.client && window.matchMedia('(hover: hover) and (pointer: fine)').matches
)
const { dragging: catDragging } = useDragScroll(catScroller, { enabled: dragEnabled })
const { dragging: typeDragging } = useDragScroll(typeScroller, { enabled: dragEnabled })

/**
 * 创建一条横向滑动筛选条
 * - updateHint：判断右侧是否还有内容可滑，控制渐隐遮罩与箭头提示
 * - scrollActiveIntoView：选中项滚入可视区域
 */
function createFilterScroller(elRef, hintRef) {
  // 用 rAF 节流：scroll 事件高频触发时避免连续读取布局属性造成强制重排
  let hintRaf = 0
  function updateHint() {
    if (hintRaf) return
    hintRaf = requestAnimationFrame(() => {
      hintRaf = 0
      const el = elRef.value
      if (!el) {
        hintRef.value = false
        return
      }
      const remaining = el.scrollWidth - el.scrollLeft - el.clientWidth
      hintRef.value = remaining > 4
    })
  }

  function scrollActiveIntoView() {
    const el = elRef.value
    if (!el) return
    const active = el.querySelector('button.is-active')
    if (!active) return
    const left = active.offsetLeft
    const right = left + active.offsetWidth
    if (left < el.scrollLeft) {
      el.scrollTo({ left: left - 8, behavior: 'smooth' })
    } else if (right > el.scrollLeft + el.clientWidth) {
      el.scrollTo({ left: right - el.clientWidth + 8, behavior: 'smooth' })
    }
  }

  return { updateHint, scrollActiveIntoView }
}

const catBar = createFilterScroller(catScroller, catHintVisible)
const typeBar = createFilterScroller(typeScroller, typeHintVisible)

onMounted(() => {
  catBar.updateHint()
  catBar.scrollActiveIntoView()
  typeBar.updateHint()
  typeBar.scrollActiveIntoView()
  window.addEventListener('resize', onResize)
})
onBeforeUnmount(() => {
  window.removeEventListener('resize', onResize)
})
watch(
  () => [activeCategory.value, categories.value.length],
  () => {
    nextTick(() => {
      catBar.scrollActiveIntoView()
      catBar.updateHint()
    })
  }
)
watch(
  () => [activeType.value, types.value.length],
  () => {
    nextTick(() => {
      typeBar.scrollActiveIntoView()
      typeBar.updateHint()
    })
  }
)
// 窗口尺寸变化后重新计算（筛选项数量变化会影响是否溢出）
function onResize() {
  nextTick(() => {
    catBar.updateHint()
    typeBar.updateHint()
  })
}

function priceLabel(item) {
  if (item.price != null) return `¥${Number(item.price).toLocaleString('zh-CN')}`
  return item.price_text || '价格面议'
}
function stockLabel(item) {
  if (item.stock > 0) return `基地 · ${item.stock} 盆`
  return '暂无现货'
}
</script>

<template>
  <div class="">
    <PageBanner
      :eyebrow="page.eyebrow"
      :title="page.title || '兰花品种'"
      :desc="page.desc"
    />

    <div class="mx-auto max-w-6xl p-4 md:px-6 md:py-12 relative">
      <!-- 分类筛选：左侧标签固定，右侧横向滑动 -->
      <div class="ink-wash relative overflow-hidden rounded-2xl border border-brand-100 bg-white px-4 py-1 md:px-6 md:py-5">
        <!-- 装饰底纹：两端淡出，不压住标签与按钮 -->
        <div class="decor-card decor-fade-edges pointer-events-none absolute inset-0 opacity-45" aria-hidden="true" />

        <div class="relative flex items-center gap-1">
          <!-- 固定标签 -->
          <span class="relative z-10 flex shrink-0 items-center gap-1  px-1.5 font-serif-cn text-xs tracking-[0.2em] text-brand-600">
            <van-icon name="flower-o" size="20" /> 品种
          </span>

          <!-- 可滑动区域 -->
          <div class="relative min-w-0 flex-1">
            <div
              ref="catScroller"
              class="scrollbar-hide overflow-x-auto"
              :class="catDragging ? 'is-dragging cursor-grabbing select-none' : 'drag-hint'"
              @scroll.passive="catBar.updateHint"
            >
              <div class="flex w-max items-center gap-1 ">
                <button
                  type="button"
                  class="btn-seal-chip h-8"
                  :class="!activeCategory ? 'is-active' : ''"
                  @click="setCategory('')"
                >
                  全部
                </button>
                <button
                  v-for="c in categories"
                  :key="c.id"
                  type="button"
                  class="btn-seal-chip h-8"
                  :class="activeCategory === String(c.id) ? 'is-active' : ''"
                  @click="setCategory(String(c.id))"
                >
                  {{ c.name }}
                  <!-- 数量 -->
                  <!-- <span class="text-xs opacity-60">{{ c.count }}</span> -->
                </button>
              </div>
            </div>

            <!-- 右端渐隐与箭头：悬浮在滑动内容之上，不占位、不遮挡按钮 -->
            <span
              class="pointer-events-none absolute inset-y-0 right-0 z-10 flex w-10 items-center justify-end bg-gradient-to-l from-white/70 via-white/25 to-transparent pr-0.5 transition-opacity duration-200"
              :class="catHintVisible ? 'opacity-100' : 'opacity-0'"
              aria-hidden="true"
            >
              <van-icon
                name="arrow"
                size="16"
                class="text-brand-600 drop-shadow-[0_1px_2px_rgba(255,255,255,0.95)] animate-[nudge_1.4s_ease-in-out_infinite]"
                :class="catHintVisible ? '' : 'hint-idle'"
              />
            </span>
          </div>
        </div>
      </div>

      <!-- 花型筛选：与品种一致的横向滑动条 -->
      <div class="ink-wash relative mt-2 overflow-hidden rounded-2xl border border-brand-100 bg-white px-4 py-1 md:px-6 md:py-5">
        <!-- 装饰底纹：两端淡出，不压住标签与按钮 -->
        <div class="decor-card decor-fade-edges pointer-events-none absolute inset-0 opacity-45" aria-hidden="true" />

        <div class="relative flex items-center gap-1">
          <!-- 固定标签 -->
          <span class="relative z-10 flex shrink-0 items-center gap-1 px-1.5 font-serif-cn text-xs tracking-[0.2em] text-brand-600">
            <van-icon name="apps-o" size="20" /> 花型
          </span>

          <!-- 可滑动区域 -->
          <div class="relative min-w-0 flex-1">
            <div
              ref="typeScroller"
              class="scrollbar-hide overflow-x-auto"
              :class="typeDragging ? 'is-dragging cursor-grabbing select-none' : 'drag-hint'"
              @scroll.passive="typeBar.updateHint"
            >
              <div class="flex w-max items-center gap-1">
                <button
                  type="button"
                  class="btn-seal-chip h-8"
                  :class="!activeType ? 'is-active' : ''"
                  @click="setType('')"
                >
                  全部
                </button>
                <button
                  v-for="t in types"
                  :key="t.id"
                  type="button"
                  class="btn-seal-chip h-8"
                  :class="activeType === String(t.id) ? 'is-active' : 'bg-gold-400/20 text-brand-900'"
                  @click="setType(String(t.id))"
                >
                  {{ t.name }}
                </button>
              </div>
            </div>

            <!-- 右端渐隐与箭头：悬浮在滑动内容之上，不占位、不遮挡按钮 -->
            <span
              class="pointer-events-none absolute inset-y-0 right-0 z-10 flex w-10 items-center justify-end bg-gradient-to-l from-white/70 via-white/25 to-transparent pr-0.5 transition-opacity duration-200"
              :class="typeHintVisible ? 'opacity-100' : 'opacity-0'"
              aria-hidden="true"
            >
              <van-icon
                name="arrow"
                size="16"
                class="text-brand-600 drop-shadow-[0_1px_2px_rgba(255,255,255,0.95)] animate-[nudge_1.4s_ease-in-out_infinite]"
                :class="typeHintVisible ? '' : 'hint-idle'"
              />
            </span>
          </div>
        </div>
      </div>

      <!-- 搜索框：随页面滚动，滑出屏幕后吸附在顶栏下方 -->
      <div class="sticky-under-header sticky z-30 mt-2 md:ml-auto md:w-72">
        <div class="flex items-center gap-2 rounded-xl border border-brand-100 bg-cream/95 p-2 shadow-sm backdrop-blur">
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
        <van-loading v-if="pending && !items.length" class="py-10" vertical>加载中…</van-loading>
        <van-empty v-else-if="!items.length" description="暂无符合条件的品种" />
        <div
          v-else
          class="grid min-h-[240px] grid-cols-2 gap-3 transition-opacity duration-200 md:min-h-[320px] md:grid-cols-3 lg:grid-cols-4 md:gap-5"
          :class="pending ? 'opacity-55' : 'opacity-100'"
        >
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
              <!-- 右上：库存标记（仅编辑/管理员可见） -->
              <span v-if="canViewStock && item.stock <= 0" class="absolute right-2 top-2">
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
              <div class="mt-2.5 flex  items-center  gap-1 md:flex-row md:items-end justify-between md:gap-2">
                <span class="card-price whitespace-nowrap text-sm">{{ priceLabel(item) }}</span>
                <span
                  v-if="canViewStock"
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
