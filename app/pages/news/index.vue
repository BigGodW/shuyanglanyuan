<script setup>
const { settings } = useSiteSettings()
const page = computed(() => settings.value?.news || {})

useHead(() => ({ title: page.value.title || '资讯动态' }))

useShareMeta(() => ({
  title: `${page.value.title || '资讯动态'} · ${settings.value?.siteName || '蜀杨兰园'}`,
  description: page.value.desc || settings.value?.seoDescription || ''
}))

const route = useRoute()
const router = useRouter()

const { data: catData } = await useAsyncData('news-cats', () => $fetch('/api/news/categories'))
const { data: tagData } = await useAsyncData('news-tags', () => $fetch('/api/news/tags'))

const categories = computed(() => catData.value?.categories || [])
const tags = computed(() => tagData.value?.tags || [])

// 以 route.query 为筛选真源，便于分享与「相关内容/标签」跳转回列表
// 每页条数由后台 news.pageSize 控制，首屏加载第一页，下滑自动追加后续页
const { data, pending, refresh } = await useAsyncData(
  'news-list',
  () =>
    $fetch('/api/news', {
      query: {
        category: route.query.category || undefined,
        tag: route.query.tag || undefined,
        q: route.query.q || undefined,
        page: 1
      }
    })
)

const items = ref([])
const currentPage = ref(1)
const loadingMore = ref(false)
const total = computed(() => data.value?.total || 0)
const pageSize = computed(() => data.value?.pageSize || 9)
const hasMore = computed(() => items.value.length < total.value)

// 首屏 / 筛选变化后，以服务端第一页重置累加列表
watch(
  () => data.value,
  (val) => {
    items.value = val?.items ? [...val.items] : []
    currentPage.value = 1
  },
  { immediate: true }
)

// 仅筛选、搜索变化时刷新（不再使用 URL 页码）
watch(
  () => [route.query.category, route.query.tag, route.query.q],
  () => refresh()
)

async function loadMore() {
  if (loadingMore.value || !hasMore.value || pending.value) return
  loadingMore.value = true
  try {
    const res = await $fetch('/api/news', {
      query: {
        category: route.query.category || undefined,
        tag: route.query.tag || undefined,
        q: route.query.q || undefined,
        page: currentPage.value + 1
      }
    })
    const batch = res?.items || []
    items.value = [...items.value, ...batch]
    currentPage.value = res?.page || currentPage.value + 1
  } catch {
    // 加载失败不阻断，下次滚动可重试
  } finally {
    loadingMore.value = false
  }
}

// 触底自动加载：观察底部哨兵元素，进入视口前 240px 即加载下一批
const loadMoreSentinel = ref(null)
let observer = null
function setupObserver() {
  if (!import.meta.client) return
  if (observer) observer.disconnect()
  if (typeof IntersectionObserver === 'undefined' || !loadMoreSentinel.value) return
  observer = new IntersectionObserver(
    (entries) => {
      if (entries.some((e) => e.isIntersecting)) loadMore()
    },
    { rootMargin: '240px 0px' }
  )
  observer.observe(loadMoreSentinel.value)
}
onMounted(setupObserver)
onBeforeUnmount(() => { if (observer) observer.disconnect() })
watch(hasMore, (v) => { if (v) nextTick(setupObserver) })
const activeCategory = computed(() => (route.query.category ? String(route.query.category) : ''))
const activeTag = computed(() => (route.query.tag ? String(route.query.tag) : ''))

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
function setTag(id) {
  updateQuery({ tag: activeTag.value === id ? undefined : id, page: undefined })
}
function applySearch() {
  updateQuery({ q: keyword.value.trim() || undefined, page: undefined })
}

/* 横向滑动筛选条（分类 / 标签）：共用同一套滚动与提示逻辑 */
const catScroller = ref(null)
const catHintVisible = ref(false)
const tagScroller = ref(null)
const tagHintVisible = ref(false)

// 桌面端支持鼠标按住拖动横向滑动（触摸设备仍走原生滚动）
const dragEnabled = computed(
  () => import.meta.client && window.matchMedia('(hover: hover) and (pointer: fine)').matches
)
const { dragging: catDragging } = useDragScroll(catScroller, { enabled: dragEnabled })
const { dragging: tagDragging } = useDragScroll(tagScroller, { enabled: dragEnabled })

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
const tagBar = createFilterScroller(tagScroller, tagHintVisible)

function onResize() {
  nextTick(() => {
    catBar.updateHint()
    tagBar.updateHint()
  })
}

onMounted(() => {
  catBar.updateHint()
  catBar.scrollActiveIntoView()
  tagBar.updateHint()
  tagBar.scrollActiveIntoView()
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
  () => [activeTag.value, tags.value.length],
  () => {
    nextTick(() => {
      tagBar.scrollActiveIntoView()
      tagBar.updateHint()
    })
  }
)

function fmtDate(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  if (isNaN(d.getTime())) return ''
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}
</script>

<template>
  <div>
    <PageBanner
      :eyebrow="page.eyebrow"
      :title="page.title || '资讯动态'"
      :desc="page.desc"
    />

    <div class="mx-auto max-w-6xl px-4 py-4 md:px-6 md:py-12">
      <!-- 分类 tabs：左侧标签固定，右侧横向滑动 -->
      <div class="ink-wash relative overflow-hidden rounded-2xl border border-brand-100 bg-white px-4 py-1 md:px-6 md:py-5">
        <!-- 装饰底纹：两端淡出，不压住标签与按钮 -->
        <div class="decor-card decor-fade-edges pointer-events-none absolute inset-0 opacity-45" aria-hidden="true" />

        <div class="relative flex items-center gap-1">
          <!-- 固定标签 -->
          <span class="relative z-10 flex shrink-0 items-center gap-1 rounded-md px-1.5 font-serif-cn text-xs tracking-[0.2em] text-brand-600">
            <van-icon name="newspaper-o" size="20" /> 分类
          </span>

          <!-- 可滑动区域 -->
          <div class="relative min-w-0 flex-1">
            <div
              ref="catScroller"
              class="scrollbar-hide overflow-x-auto"
              :class="catDragging ? 'is-dragging cursor-grabbing select-none' : 'drag-hint'"
              @scroll.passive="catBar.updateHint"
            >
              <div class="flex w-max items-center gap-1">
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

      <!-- 标签筛选：与分类一致的横向滑动条 -->
      <div v-if="tags.length" class="ink-wash relative mt-2 overflow-hidden rounded-2xl border border-brand-100 bg-white px-4 py-1 md:px-6 md:py-5">
        <!-- 装饰底纹：两端淡出，不压住标签与按钮 -->
        <div class="decor-card decor-fade-edges pointer-events-none absolute inset-0 opacity-45" aria-hidden="true" />

        <div class="relative flex items-center gap-1">
          <!-- 固定标签 -->
          <span class="relative z-10 flex shrink-0 items-center gap-1 rounded-md px-1.5 font-serif-cn text-xs tracking-[0.2em] text-brand-600">
            <van-icon name="label-o" size="20" /> 标签
          </span>

          <!-- 可滑动区域 -->
          <div class="relative min-w-0 flex-1">
            <div
              ref="tagScroller"
              class="scrollbar-hide overflow-x-auto"
              :class="tagDragging ? 'is-dragging cursor-grabbing select-none' : 'drag-hint'"
              @scroll.passive="tagBar.updateHint"
            >
              <div class="flex w-max items-center gap-1">
                <button
                  type="button"
                  class="btn-seal-chip h-8"
                  :class="!activeTag ? 'is-active' : ''"
                  @click="setTag('')"
                >
                  全部
                </button>
                <button
                  v-for="t in tags"
                  :key="t.id"
                  type="button"
                  class="btn-seal-chip h-8"
                  :class="activeTag === String(t.id) ? 'is-active' : 'text-brand-900'"
                  @click="setTag(String(t.id))"
                >
                  {{ t.name }}
                </button>
              </div>
            </div>

            <!-- 右端渐隐与箭头：悬浮在滑动内容之上，不占位、不遮挡按钮 -->
            <span
              class="pointer-events-none absolute inset-y-0 right-0 z-10 flex w-10 items-center justify-end bg-gradient-to-l from-white/70 via-white/25 to-transparent pr-0.5 transition-opacity duration-200"
              :class="tagHintVisible ? 'opacity-100' : 'opacity-0'"
              aria-hidden="true"
            >
              <van-icon
                name="arrow"
                size="16"
                class="text-brand-600 drop-shadow-[0_1px_2px_rgba(255,255,255,0.95)] animate-[nudge_1.4s_ease-in-out_infinite]"
                :class="tagHintVisible ? '' : 'hint-idle'"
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
            placeholder="搜索资讯标题 / 摘要"
            class="h-11 min-w-0 flex-1 rounded-lg border border-brand-100 bg-brand-50/30 px-3 text-sm outline-none focus:border-brand-400 md:h-9"
            @keyup.enter="applySearch"
          />
          <van-button size="small" type="primary" class="btn-match-input shrink-0 px-4" @click="applySearch">搜索</van-button>
        </div>
      </div>

      <!-- 结果统计 -->
      <div class="mt-5 flex items-center justify-between gap-3">
        <p class="font-serif-cn text-xs tracking-[0.2em] text-brand-800/70">
          共 <span class="text-gold-600">{{ total }}</span> 篇
          <span v-if="activeCategory || activeTag || route.query.q" class="ml-1 text-brand-800/62">· 已筛选</span>
        </p>
        <button
          v-if="activeCategory || activeTag || route.query.q"
          type="button"
          class="flex min-h-[36px] items-center gap-1 px-1 text-xs text-brand-500 hover:text-brand-700 md:min-h-0"
          @click="updateQuery({ category: undefined, tag: undefined, q: undefined, page: undefined })"
        >
          <van-icon name="revoke" size="12" /> 清除筛选
        </button>
      </div>

      <!-- 列表 -->
      <div class="mt-4">
        <van-loading v-if="pending && !items.length" class="py-10" vertical>加载中…</van-loading>
        <van-empty v-else-if="!items.length" description="暂无相关资讯" />
        <div
          v-else
          class="grid min-h-[220px] grid-cols-1 gap-4 transition-opacity duration-200 sm:min-h-[280px] sm:grid-cols-2 lg:grid-cols-3"
          :class="pending ? 'opacity-55' : 'opacity-100'"
        >
          <NuxtLink
            v-for="n in items"
            :key="n.id"
            :to="`/news/${n.id}`"
            class="lift group relative flex flex-col overflow-hidden rounded-2xl border border-brand-100 bg-white"
          >
            <div class="relative aspect-[16/9] overflow-hidden bg-brand-50">
              <img
                v-if="n.cover"
                :src="n.cover"
                :alt="n.title"
                class="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                loading="lazy"
              />
              <div v-else class="flex h-full items-center justify-center text-brand-300">
                <OrchidDecor variant="branch" tone="dark" class="h-20 w-32 opacity-20" />
              </div>
              <span v-if="n.category" class="absolute left-2 top-2">
                <span class="card-tag-ink">{{ n.category.name }}</span>
              </span>
              <div class="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-brand-900/30 to-transparent opacity-0 transition group-hover:opacity-100" aria-hidden="true" />
            </div>
            <div class="paper-grain relative flex flex-1 flex-col p-4 md:p-5">
              <h3 class="line-clamp-1 font-serif-cn text-sm font-medium tracking-wide text-brand-900 md:text-base">
                {{ n.title }}
              </h3>
              <p v-if="n.summary" class="mt-1.5 line-clamp-1 text-xs leading-relaxed text-brand-800/74">
                {{ n.summary }}
              </p>
              <div class="ink-divider mt-3 opacity-40 hidden md:block" aria-hidden="true" />
              <div class="mt-2.5 flex items-center justify-between gap-2">
                <div class="flex flex-wrap gap-1">
                  <span v-for="t in (n.tags || []).slice(0, 2)" :key="t.id" class="card-tag-gold">
                    {{ t.name }}
                  </span>
                </div>
                <span class="shrink-0 text-xs tracking-wide text-brand-800/62">{{ fmtDate(n.published_at) }}</span>
              </div>
            </div>
          </NuxtLink>
        </div>
      </div>

      <!-- 下滑自动加载更多 -->
      <div ref="loadMoreSentinel" class="mt-8 flex min-h-[44px] items-center justify-center">
        <van-loading v-if="loadingMore" size="20" class="text-brand-600">加载中…</van-loading>
        <button
          v-else-if="hasMore"
          type="button"
          class="text-xs text-brand-500 hover:text-brand-700"
          @click="loadMore"
        >
          下滑加载更多（每次 {{ pageSize }} 条）
        </button>
        <span v-else-if="total > pageSize" class="font-serif-cn text-xs tracking-[0.2em] text-brand-800/45">
          已显示全部 {{ total }} 篇
        </span>
      </div>
    </div>
  </div>
</template>
