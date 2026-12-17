<script setup>
const route = useRoute()
const id = computed(() => String(route.params.id || ''))

const { data, pending } = await useAsyncData(
  () => `orchid-detail-${id.value}`,
  async () => {
    try {
      return await $fetch(`/api/orchids/${id.value}`)
    } catch {
      return null
    }
  },
  { default: () => null }
)

const orchid = computed(() => data.value?.orchid || null)
const related = computed(() => data.value?.related || [])
const galleryOpen = ref(false)
const activeIndex = ref(0)
const swipeRef = ref(null)

useHead(() => ({
  title: orchid.value ? `${orchid.value.name} · 兰花品种 · 蜀杨兰园` : '品种详情 · 蜀杨兰园'
}))

watch(orchid, (v) => {
  if (v?.images?.length) activeIndex.value = 0
})

const images = computed(() => orchid.value?.images || [])

const { share, refresh: refreshShare } = useShare(() => ({
  title: orchid.value ? `${orchid.value.name} · 蜀杨兰园兰花品种` : '兰花品种 · 蜀杨兰园',
  desc: orchid.value?.summary || '按兰种与花型浏览蜀杨兰园的兰花品种。',
  image: orchid.value?.cover || '',
  url: import.meta.client ? window.location.href.split('#')[0] : ''
}))
watch(orchid, () => refreshShare())

function priceLabel() {
  const o = orchid.value
  if (!o) return ''
  if (o.price != null) return `¥${Number(o.price).toLocaleString('zh-CN')}`
  return o.price_text || '价格面议'
}
function stockLabel() {
  const o = orchid.value
  if (!o) return ''
  if (o.stock > 0) return `现货 ${o.stock} 盆`
  return '暂无现货 · 可接受预订咨询'
}
function fmtDate(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  if (isNaN(d.getTime())) return ''
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}
function goImage(i) {
  activeIndex.value = i
  swipeRef.value?.swipeTo?.(i)
}
</script>

<template>
  <div>
    <van-loading v-if="pending" class="py-20" vertical>加载中…</van-loading>

    <div v-else-if="!orchid" class="mx-auto max-w-2xl px-4 py-20 text-center">
      <van-empty description="品种不存在或已下架" />
      <NuxtLink to="/products" class="mt-4 inline-block text-sm text-brand-600 hover:underline">
        返回兰花品种列表
      </NuxtLink>
    </div>

    <div v-else class="mx-auto max-w-6xl px-4 pb-12 pt-4 md:px-6 md:py-10">
      <!-- 面包屑 -->
      <nav class="mb-4 flex min-w-0 items-center text-[11px] text-brand-800/50 md:mb-5 md:text-xs">
        <NuxtLink to="/" class="shrink-0 hover:underline">首页</NuxtLink>
        <span class="mx-1 shrink-0">/</span>
        <NuxtLink to="/products" class="shrink-0 hover:underline">兰花品种</NuxtLink>
        <span class="mx-1 shrink-0">/</span>
        <span class="truncate text-brand-800/80">{{ orchid.name }}</span>
      </nav>

      <div class="grid gap-6 md:grid-cols-2 md:gap-10">
        <!-- 商品式图库 -->
        <div class="min-w-0">
          <div
            class="orchid-gallery relative overflow-hidden rounded-2xl"
            :class="images.length ? 'cursor-zoom-in' : ''"
            @click="images.length && (galleryOpen = true)"
          >
            <van-swipe
              v-if="images.length"
              ref="swipeRef"
              :autoplay="0"
              :show-indicators="false"
              class="h-full w-full"
              @change="activeIndex = $event"
            >
              <van-swipe-item v-for="(img, i) in images" :key="i" class="h-full w-full overflow-hidden">
                <img :src="img" :alt="`${orchid.name} 图 ${i + 1}`" class="h-full w-full p-2 md:p-0 rounded-2xl object-cover" />
              </van-swipe-item>
            </van-swipe>
            <div v-else class="flex h-full items-center justify-center text-brand-300">
              <van-icon name="flower-o" class="text-5xl md:text-6xl" />
            </div>
            <span
              v-if="images.length > 1"
              class="absolute bottom-3 right-3 rounded-full bg-brand-900/55 px-2.5 py-1 text-[11px] text-white"
            >
              {{ activeIndex + 1 }} / {{ images.length }}
            </span>
          </div>

          <div v-if="images.length > 1" class="mt-3 flex flex-wrap gap-2 pb-1">
            <button
              v-for="(img, i) in images"
              :key="i"
              type="button"
              class="h-16 w-16 shrink-0 overflow-hidden rounded-lg border-2 transition"
              :class="activeIndex === i ? 'border-brand-600' : 'border-transparent opacity-70 hover:opacity-100'"
              @click="goImage(i)"
            >
              <img :src="img" :alt="`缩略图 ${i + 1}`" class="h-full w-full object-cover" />
            </button>
          </div>
        </div>

        <!-- 商品信息 -->
        <div class="min-w-0">
          <div class="flex flex-wrap items-center gap-2">
            <NuxtLink v-if="orchid.category" :to="`/products?category=${orchid.category.id}`">
              <van-tag plain size="medium">{{ orchid.category.name }}</van-tag>
            </NuxtLink>
            <NuxtLink v-if="orchid.type" :to="`/products?type=${orchid.type.id}`">
              <van-tag plain type="primary" size="medium">{{ orchid.type.name }}</van-tag>
            </NuxtLink>
          </div>

          <h1 class="mt-3 text-xl font-semibold leading-snug text-brand-900 md:text-3xl">{{ orchid.name }}</h1>
          <p v-if="orchid.summary" class="mt-2 text-sm leading-relaxed text-brand-800/70">
            {{ orchid.summary }}
          </p>

          <div class="mt-4 rounded-2xl border border-brand-100 bg-white p-4 md:mt-5 md:p-5">
            <div class="flex items-end justify-between gap-3">
              <div class="min-w-0">
                <p class="text-xs text-brand-800/50">参考价格</p>
                <p class="mt-1 truncate text-xl font-semibold text-gold-600 md:text-2xl">{{ priceLabel() }}</p>
              </div>
              <span
                class="shrink-0 rounded-full px-3 py-1 text-[11px] md:text-xs"
                :class="orchid.stock > 0 ? 'bg-brand-50 text-brand-700' : 'bg-brand-50 text-brand-800/50'"
              >
                {{ stockLabel() }}
              </span>
            </div>

            <div class="mt-4 grid grid-cols-2 gap-2 md:mt-5 md:flex md:gap-3">
              <NuxtLink
                :to="`/contact?orchid=${encodeURIComponent(orchid.name)}`"
                class="col-span-2 md:flex-1"
              >
                <van-button type="primary" block icon="chat-o">咨询 / 订购</van-button>
              </NuxtLink>
              <NuxtLink to="/products">
                <van-button plain block icon="arrow-left">返回列表</van-button>
              </NuxtLink>
              <van-button plain block icon="share-o" @click="share">分享</van-button>
            </div>
            <p class="mt-3 text-[11px] leading-relaxed text-brand-800/45">
              价格与库存以实际沟通为准，支持到园看苗与视频看样。
            </p>
          </div>

          <div class="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] text-brand-800/50 md:gap-x-5 md:text-xs">
            <span class="flex items-center gap-1">
              <van-icon name="eye-o" size="13" /> {{ orchid.view_count }} 次浏览
            </span>
            <span class="flex items-center gap-1">
              <van-icon name="calendar-o" size="13" /> 上架于 {{ fmtDate(orchid.published_at || orchid.created_at) }}
            </span>
          </div>
        </div>
      </div>

      <!-- 详细介绍 -->
      <section v-if="orchid.content" class="mt-8 border-t border-brand-100 pt-6 md:mt-10 md:pt-8">
        <h2 class="mb-3 flex items-center gap-2 text-sm font-semibold text-brand-900 md:mb-4 md:text-base">
          <van-icon name="description" class="text-gold-500" />
          品种详情
        </h2>
        <div class="orchid-body max-w-none text-sm leading-7 text-brand-900/90 md:text-[15px] md:leading-8" v-html="orchid.content" />
      </section>

      <!-- 相似品种 -->
      <section v-if="related.length" class="mt-8 border-t border-brand-100 pt-6 md:mt-10 md:pt-8">
        <h2 class="mb-3 flex items-center gap-2 text-sm font-semibold text-brand-900 md:mb-4 md:text-base">
          <van-icon name="flower-o" class="text-gold-500" />
          相似品种
        </h2>
        <div class="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:gap-3 lg:grid-cols-6">
          <NuxtLink
            v-for="r in related"
            :key="r.id"
            :to="`/orchids/${r.id}`"
            class="group overflow-hidden rounded-xl border border-brand-100 bg-white transition hover:border-brand-300"
          >
            <div class="aspect-[4/3] overflow-hidden bg-brand-50 sm:aspect-square">
              <img
                v-if="r.cover"
                :src="r.cover"
                :alt="r.name"
                class="h-full w-full object-cover transition group-hover:scale-105"
                loading="lazy"
              />
              <div v-else class="flex h-full items-center justify-center text-brand-300">
                <van-icon name="photo-o" class="text-xl" />
              </div>
            </div>
            <div class="p-2 md:p-2.5">
              <p class="truncate text-xs font-medium text-brand-900">{{ r.name }}</p>
              <p class="mt-0.5 truncate text-[11px] text-gold-600">
                {{ r.price != null ? `¥${r.price}` : r.price_text || '价格面议' }}
              </p>
            </div>
          </NuxtLink>
        </div>
      </section>
    </div>

    <!-- 全屏看图 -->
    <van-popup
      v-model:show="galleryOpen"
      position="bottom"
      teleport="body"
      class="!h-screen !w-screen !max-w-none rounded-none bg-black/90"
      :style="{ height: '100dvh' }"
    >
      <van-icon
        name="cross"
        size="24"
        class="absolute right-4 top-4 z-10 cursor-pointer p-2 text-white/80"
        @click="galleryOpen = false"
      />
      <van-swipe
        :initial-swipe="activeIndex"
        :autoplay="0"
        class="h-full w-full"
        @change="activeIndex = $event"
      >
        <van-swipe-item v-for="(img, i) in images" :key="i" class="flex h-full w-full items-center justify-center">
          <img :src="img" :alt="`${orchid.name} 图 ${i + 1}`" class="max-h-full max-w-full object-contain" />
        </van-swipe-item>
        <template #indicator>
          <div class="absolute bottom-6 left-0 right-0 text-center text-xs text-white/70">
            {{ activeIndex + 1 }} / {{ images.length }}
          </div>
        </template>
      </van-swipe>
    </van-popup>
  </div>
</template>

<style scoped>
.orchid-gallery {
  aspect-ratio: 1 / 1;
}
@media (max-width: 767px) {
  .orchid-gallery {
    width: calc(100% + 2rem);
    margin-left: -1rem;
    margin-right: -1rem;
    border-left: 0;
    border-right: 0;
    border-radius: 0;
  }
}
.orchid-body :deep(p) { margin: 0.9em 0; }
.orchid-body :deep(h2) { font-size: 1.2rem; font-weight: 600; margin: 1.4em 0 0.6em; }
.orchid-body :deep(h3) { font-size: 1.05rem; font-weight: 600; margin: 1.2em 0 0.5em; }
.orchid-body :deep(img) { max-width: 100%; height: auto; display: block; margin: 1em 0; border-radius: 8px; }
.orchid-body :deep(ul), .orchid-body :deep(ol) { padding-left: 1.5em; margin: 0.9em 0; }
.orchid-body :deep(a) { color: #3c6a50; text-decoration: underline; }
.orchid-body :deep(blockquote) {
  border-left: 3px solid #d6c28a;
  padding: 0.2em 1em;
  margin: 1em 0;
  color: rgba(42, 64, 48, 0.7);
  background: rgba(214, 194, 138, 0.08);
}
</style>
