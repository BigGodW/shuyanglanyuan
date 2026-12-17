<script setup>
const route = useRoute()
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
  title: news.value ? `${news.value.title} · 蜀杨兰园` : '资讯详情 · 蜀杨兰园'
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
      <NuxtLink to="/news" class="mt-4 inline-block text-sm text-brand-600 hover:underline">
        返回资讯列表
      </NuxtLink>
    </div>

    <article v-else class="mx-auto max-w-3xl px-4 py-8 md:px-6 md:py-12">
      <!-- 面包屑 -->
      <nav class="mb-4 text-xs text-brand-800/50">
        <NuxtLink to="/" class="hover:underline">首页</NuxtLink>
        <span class="mx-1">/</span>
        <NuxtLink to="/news" class="hover:underline">资讯动态</NuxtLink>
      </nav>

      <!-- 标题区 -->
      <header class="border-b border-brand-100 pb-5">
        <div v-if="news.category" class="mb-3">
          <NuxtLink :to="`/news?category=${news.category.id}`">
            <van-tag plain size="medium">{{ news.category.name }}</van-tag>
          </NuxtLink>
        </div>
        <h1 class="text-xl font-semibold leading-snug text-brand-900 md:text-2xl">{{ news.title }}</h1>
        <div class="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-brand-800/50">
          <span v-if="news.author">作者：{{ news.author }}</span>
          <span>{{ fmtDate(news.published_at) }}</span>
          <span class="flex items-center gap-1">
            <van-icon name="eye-o" size="12" />
            {{ news.view_count }} 浏览
          </span>
        </div>
      </header>

      <!-- 封面 -->
      <div v-if="news.cover" class="mt-5 overflow-hidden rounded-2xl">
        <img :src="news.cover" :alt="news.title" class="w-full object-cover" />
      </div>

      <!-- 正文 -->
      <div class="news-body mt-6 text-[15px] leading-8 text-brand-900/90" v-html="news.content" />

      <!-- 标签 -->
      <div v-if="news.tags?.length" class="mt-8 flex flex-wrap items-center gap-2 border-t border-brand-100 pt-5">
        <span class="text-xs text-brand-800/50">标签：</span>
        <NuxtLink
          v-for="t in news.tags"
          :key="t.id"
          :to="`/news?tag=${t.id}`"
        >
          <van-tag plain type="primary">{{ t.name }}</van-tag>
        </NuxtLink>
      </div>

      <!-- 相关内容 -->
      <section v-if="related.length" class="mt-10">
        <h2 class="mb-4 flex items-center gap-2 text-base font-semibold text-brand-900">
          <van-icon name="flower-o" class="text-gold-500" />
          相关内容
        </h2>
        <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <NuxtLink
            v-for="r in related"
            :key="r.id"
            :to="`/news/${r.id}`"
            class="group flex gap-3 overflow-hidden rounded-xl border border-brand-100 bg-white p-3 transition hover:border-brand-300"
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
                <van-icon name="photo-o" size="20" />
              </div>
            </div>
            <div class="min-w-0 flex-1">
              <h3 class="line-clamp-2 text-sm font-medium text-brand-900">{{ r.title }}</h3>
              <p v-if="r.summary" class="mt-1 line-clamp-2 text-xs leading-relaxed text-brand-800/55">
                {{ r.summary }}
              </p>
              <p class="mt-1 text-[11px] text-brand-800/40">
                {{ r.category?.name || '资讯' }} · {{ fmtDate(r.published_at) }}
              </p>
            </div>
          </NuxtLink>
        </div>
      </section>

      <div class="mt-10 text-center">
        <NuxtLink to="/news" class="text-sm text-brand-600 hover:underline">← 返回资讯列表</NuxtLink>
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
