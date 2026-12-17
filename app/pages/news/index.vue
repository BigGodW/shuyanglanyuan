<script setup>
useHead({ title: '资讯动态 · 蜀杨兰园' })

const route = useRoute()
const router = useRouter()
const PAGE_SIZE = 9

const { data: catData } = await useAsyncData('news-cats', () => $fetch('/api/news/categories'))
const { data: tagData } = await useAsyncData('news-tags', () => $fetch('/api/news/tags'))

const categories = computed(() => catData.value?.categories || [])
const tags = computed(() => tagData.value?.tags || [])

// 以 route.query 为筛选真源，便于分享与「相关内容/标签」跳转回列表
const { data, pending } = await useAsyncData(
  () => `news-list-${route.fullPath}`,
  () =>
    $fetch('/api/news', {
      query: {
        category: route.query.category || undefined,
        tag: route.query.tag || undefined,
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
function goPage(p) {
  updateQuery({ page: String(Math.min(totalPages.value, Math.max(1, p))) })
}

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
      eyebrow="NEWS"
      title="资讯动态"
      desc="花期播报、养护札记与兰界见闻。"
    />

    <div class="mx-auto max-w-6xl px-4 py-8 md:px-6 md:py-12">
      <!-- 分类 tabs -->
      <div class="-mx-4 overflow-x-auto px-4 pb-2 md:mx-0 md:px-0">
        <div class="flex min-w-max gap-2">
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
            {{ c.name }}
          </button>
        </div>
      </div>

      <!-- 搜索 + 标签云 -->
      <div class="mt-4 flex flex-col gap-3 rounded-xl border border-brand-100 bg-white p-4 md:flex-row md:items-start">
        <div class="flex flex-1 items-center gap-2">
          <input
            v-model="keyword"
            type="text"
            placeholder="搜索资讯标题 / 摘要"
            class="h-9 flex-1 rounded-lg border border-brand-100 bg-brand-50/30 px-3 text-sm outline-none focus:border-brand-400"
            @keyup.enter="applySearch"
          />
          <van-button size="small" type="primary" @click="applySearch">搜索</van-button>
        </div>
        <div v-if="tags.length" class="flex flex-wrap items-center gap-1.5 md:max-w-md">
          <span class="text-xs text-brand-800/50">标签：</span>
          <button
            v-for="t in tags"
            :key="t.id"
            type="button"
            class="rounded-full border px-2.5 py-0.5 text-xs transition"
            :class="activeTag === String(t.id) ? 'border-gold-500 bg-gold-500 text-white' : 'border-brand-200 bg-white text-brand-800/70 hover:border-gold-400'"
            @click="setTag(String(t.id))"
          >
            {{ t.name }}
          </button>
        </div>
      </div>

      <!-- 列表 -->
      <div class="mt-6">
        <van-loading v-if="pending" class="py-10" vertical>加载中…</van-loading>
        <van-empty v-else-if="!items.length" description="暂无相关资讯" />
        <div v-else class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <NuxtLink
            v-for="n in items"
            :key="n.id"
            :to="`/news/${n.id}`"
            class="group flex flex-col overflow-hidden rounded-2xl border border-brand-100 bg-white transition hover:border-brand-300 hover:shadow-md"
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
                <van-icon name="photo-o" size="32" />
              </div>
              <span v-if="n.category" class="absolute left-2 top-2">
                <van-tag plain size="medium" class="!bg-white/90">{{ n.category.name }}</van-tag>
              </span>
            </div>
            <div class="flex flex-1 flex-col p-4">
              <h3 class="line-clamp-2 text-sm font-medium text-brand-900 md:text-base">{{ n.title }}</h3>
              <p v-if="n.summary" class="mt-1.5 line-clamp-2 text-xs leading-relaxed text-brand-800/55">
                {{ n.summary }}
              </p>
              <div class="mt-auto flex items-center justify-between pt-3">
                <div class="flex flex-wrap gap-1">
                  <van-tag
                    v-for="t in (n.tags || []).slice(0, 2)"
                    :key="t.id"
                    plain
                    size="medium"
                    type="primary"
                  >{{ t.name }}</van-tag>
                </div>
                <span class="text-xs text-brand-800/40">{{ fmtDate(n.published_at) }}</span>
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
        <span class="text-xs text-brand-800/60">
          {{ route.query.page || 1 }} / {{ totalPages }}
        </span>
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
