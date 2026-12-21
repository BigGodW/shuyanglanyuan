<script setup>
const route = useRoute()
const { settings } = useSiteSettings()
const siteName = computed(() => settings.value?.siteName || '蜀杨兰园')
const id = computed(() => String(route.params.id || ''))

const { data, pending } = await useAsyncData(
  () => `news-detail-${id.value}`,
  async () => {
    try {
      return await $fetch(`/api/news/${id.value}`)
    } catch {
      return null
    }
  },
  { default: () => null }
)

const news = computed(() => data.value?.news || null)
const related = computed(() => data.value?.related || [])

useHead(() => ({
  title: news.value ? news.value.title : '资讯详情'
}))

// 资讯详情：分享卡片显示封面、标题、作者与发布时间
useShareMeta(() => ({
  title: news.value ? `${news.value.title} · ${siteName.value}` : `资讯动态 · ${siteName.value}`,
  description: news.value?.summary || '',
  image: news.value?.cover || '',
  type: 'article',
  author: news.value?.author || '',
  publishedTime: news.value?.published_at || ''
}))

function fmtDate(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  if (isNaN(d.getTime())) return ''
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
}
</script>

<template>
  <div>
    <van-loading v-if="pending" class="py-20" vertical>加载中…</van-loading>

    <div v-else-if="!news" class="mx-auto max-w-2xl px-4 py-20 text-center">
      <van-empty description="文章不存在或已下线" />
      <NuxtLink to="/news" class="tap-text mt-4 text-sm text-brand-600 hover:underline">
        返回资讯列表
      </NuxtLink>
    </div>

    <article v-else class="relative mx-auto max-w-3xl px-4 py-6 md:px-6 md:py-12">
      <!-- 装饰底纹 -->
      <div class="decor-section pointer-events-none absolute inset-0 opacity-40" aria-hidden="true" />
      <div class="pointer-events-none absolute inset-0 bg-cream/55" aria-hidden="true" />

      <!-- 面包屑 -->
      <nav class="relative mb-4 flex items-center gap-1 text-xs text-brand-800/70">
        <NuxtLink to="/" class="tap-expand hover:underline">首页</NuxtLink>
        <span class="mx-1">/</span>
        <NuxtLink to="/news" class="tap-expand hover:underline">资讯动态</NuxtLink>
        <span class="mx-1">/</span>
        <span class="truncate text-brand-800/75">正文</span>
      </nav>

      <!-- 标题区 -->
      <header class="ink-wash relative overflow-hidden rounded-2xl border border-brand-100 bg-white/70 px-4 py-5 md:px-8 md:py-8">
        <OrchidDecor variant="leaves" tone="dark" class="pointer-events-none absolute -bottom-6 -right-4 h-32 w-24 opacity-[0.06]" />
        <span class="seal pointer-events-none absolute right-6 top-5 hidden h-9 w-9 rotate-6 text-xs md:block">兰</span>

        <div class="relative">
          <div v-if="news.category" class="mb-3">
            <NuxtLink :to="`/news?category=${news.category.id}`" class="card-tag-ink">
              {{ news.category.name }}
            </NuxtLink>
          </div>
          <h1 class="font-serif-cn text-xl font-semibold leading-snug text-brand-900 md:text-3xl">{{ news.title }}</h1>
          <div class="ink-divider mt-4 w-16" />
          <div class="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-brand-800/70 md:text-xs">
            <span v-if="news.author" class="flex items-center gap-1">
              <van-icon name="manager-o" size="12" /> 作者：{{ news.author }}
            </span>
            <span class="flex items-center gap-1">
              <van-icon name="clock-o" size="12" /> {{ fmtDate(news.published_at) }}
            </span>
            <span class="flex items-center gap-1">
              <van-icon name="eye-o" size="12" />
              {{ news.view_count }} 浏览
            </span>
            <!-- 分享按钮：与元信息同一行，移动端独占一行避免拥挤 -->
            <ShareButton
              text="分享"
              class="ml-auto"
              :image="news.cover || ''"
              :title="`${news.title} · ${siteName}`"
              :desc="news.summary || '蜀杨兰园资讯动态，邀您共赏幽兰。'"
            />
          </div>
        </div>
      </header>

      <!-- 封面 -->
      <div v-if="news.cover" class="relative mt-5 overflow-hidden rounded-2xl border border-brand-100">
        <img :src="news.cover" :alt="news.title" class="w-full object-cover" />
      </div>

      <!-- 正文 -->
      <div class="relative mt-6 rounded-2xl border border-brand-100 bg-white/70 px-4 py-5 md:px-8 md:py-8">
        <OrchidDecor variant="flower" tone="dark" class="pointer-events-none absolute -right-6 -top-8 hidden h-32 w-32 opacity-[0.05] lg:block" />
        <div class="news-body relative font-serif-cn text-[15px] leading-8 text-brand-900/90" v-html="news.content" />
      </div>

      <!-- 标签 -->
      <div v-if="news.tags?.length" class="relative mt-6 flex flex-wrap items-center gap-2 border-t border-brand-100 pt-5">
        <span class="font-serif-cn text-xs tracking-[0.2em] text-gold-600">标签</span>
        <NuxtLink
          v-for="t in news.tags"
          :key="t.id"
          :to="`/news?tag=${t.id}`"
          class="card-tag-gold"
        >
          {{ t.name }}
        </NuxtLink>
      </div>

      <!-- 相关内容 -->
      <section v-if="related.length" class="relative mt-10">
        <h2 class="mb-4 flex items-center gap-2 font-serif-cn text-base font-semibold text-brand-900">
          <span class="h-4 w-px bg-gold-500" aria-hidden="true" />
          相关内容
        </h2>
        <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <NuxtLink
            v-for="r in related"
            :key="r.id"
            :to="`/news/${r.id}`"
            class="lift group flex gap-3 overflow-hidden rounded-xl border border-brand-100 bg-white p-3"
          >
            <div class="relative aspect-[4/3] w-28 shrink-0 overflow-hidden rounded-lg bg-brand-50">
              <img
                v-if="r.cover"
                :src="r.cover"
                :alt="r.title"
                class="h-full w-full object-cover transition group-hover:scale-105"
                loading="lazy"
              />
              <div v-else class="flex h-full items-center justify-center text-brand-300">
                <OrchidDecor variant="branch" tone="dark" class="h-10 w-16 opacity-20" />
              </div>
            </div>
            <div class="min-w-0 flex-1">
              <h3 class="line-clamp-2 text-sm font-medium text-brand-900">{{ r.title }}</h3>
              <p v-if="r.summary" class="mt-1 line-clamp-2 text-xs leading-relaxed text-brand-800/74">
                {{ r.summary }}
              </p>
              <p class="mt-1 text-xs text-brand-800/62">
                {{ r.category?.name || '资讯' }} · {{ fmtDate(r.published_at) }}
              </p>
            </div>
          </NuxtLink>
        </div>
      </section>

      <div class="mt-10 flex flex-col items-center gap-3">
        <NuxtLink to="/news" class="tap-text text-sm text-brand-600 hover:underline">← 返回资讯列表</NuxtLink>
        <OrchidDecor variant="quote" text="兰生幽谷，不为无人而不芳。" class="text-center" />
      </div>
    </article>
  </div>
</template>

<style scoped>
.news-body :deep(p) {
  margin: 0.9em 0;
}
.news-body :deep(h2) {
  font-size: 1.2rem;
  font-weight: 600;
  margin: 1.4em 0 0.6em;
}
.news-body :deep(h3) {
  font-size: 1.05rem;
  font-weight: 600;
  margin: 1.2em 0 0.5em;
}
.news-body :deep(img) {
  max-width: 100%;
  height: auto;
  display: block;
  margin: 1em 0;
  border-radius: 8px;
}
.news-body :deep(ul),
.news-body :deep(ol) {
  padding-left: 1.5em;
  margin: 0.9em 0;
}
.news-body :deep(a) {
  color: #15803d;
  text-decoration: underline;
}
.news-body :deep(blockquote) {
  border-left: 3px solid #d6c28a;
  padding: 0.2em 1em;
  margin: 1em 0;
  color: rgba(42, 64, 48, 0.7);
  background: rgba(214, 194, 138, 0.08);
}
</style>
