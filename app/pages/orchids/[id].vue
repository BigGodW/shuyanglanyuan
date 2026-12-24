<script setup>
const route = useRoute()
const { settings } = useSiteSettings()
const siteName = computed(() => settings.value?.siteName || '蜀杨兰园')
const id = computed(() => String(route.params.id || ''))

const requestFetch = useRequestFetch()
const { data: auth } = await useAsyncData('auth-me', () => requestFetch('/api/auth/me'), {
  default: () => ({ user: null })
})
// 库存与存放库位仅对编辑、管理员可见
const canViewStock = computed(() => ['admin', 'editor'].includes(auth.value?.user?.role))

const { data, pending } = await useAsyncData(
  () => `orchid-detail-${id.value}`,
  async () => {
    try {
      return await requestFetch(`/api/orchids/${id.value}`)
    } catch {
      return null
    }
  },
  { default: () => null }
)

const orchid = computed(() => data.value?.orchid || null)
const related = computed(() => data.value?.related || [])
const stockLocations = computed(() => data.value?.stockLocations || [])
const stockLocationItems = computed(() =>
  stockLocations.value.flatMap((g) =>
    (g.rows || [])
      .filter((r) => r.quantity > 0)
      .map((r) => ({
        key: `${g.id}-${r.id}`,
        greenhouse: g.name,
        row: r.name,
        quantity: r.quantity
      }))
  )
)
const galleryOpen = ref(false)
const activeIndex = ref(0)
const swipeRef = ref(null)

useHead(() => ({
  title: orchid.value ? `${orchid.value.name} · 兰花品种` : '品种详情'
}))

// 品种详情：分享卡片显示兰花封面与名称
useShareMeta(() => ({
  title: orchid.value
    ? `${orchid.value.name} · ${siteName.value}兰花品种`
    : `兰花品种 · ${siteName.value}`,
  description: orchid.value?.summary || `按兰种与花型浏览${siteName.value}的兰花品种。`,
  image: orchid.value?.cover || orchid.value?.images?.[0] || '',
  type: 'product',
  schema: orchid.value
    ? {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: orchid.value.name,
      description: orchid.value.summary || '',
      image: orchid.value.cover || orchid.value.images?.[0] || '',
      brand: { '@type': 'Organization', name: siteName.value }
    }
    : undefined
}))

watch(orchid, (v) => {
  if (v?.images?.length) activeIndex.value = 0
})

const images = computed(() => orchid.value?.images || [])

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
      <NuxtLink to="/products" class="tap-text mt-4 text-sm text-brand-600 hover:underline">
        返回兰花品种列表
      </NuxtLink>
    </div>

    <div v-else class="relative mx-auto max-w-6xl px-4 pb-12 pt-4 md:px-6 md:py-10">
      <!-- 装饰底纹 -->
      <!-- <div class="decor-section pointer-events-none absolute inset-0 opacity-60" aria-hidden="true" />
      <div class="pointer-events-none absolute inset-0 bg-cream/55" aria-hidden="true" /> -->

      <!-- 面包屑 -->
      <!-- <nav class="relative mb-0 flex min-w-0 items-center text-xs text-brand-800/70 md:mb-5 md:text-xs">
        <NuxtLink to="/" class="tap-expand shrink-0 hover:underline">首页</NuxtLink>
        <span class="mx-1 shrink-0">/</span>
        <NuxtLink to="/products" class="tap-expand shrink-0 hover:underline">兰花品种</NuxtLink>
        <span class="mx-1 shrink-0">/</span>
        <span class="truncate text-brand-800/80">{{ orchid.name }}</span>
      </nav> -->
      <div class="flex justify-between">
        <nav class="relative mb-0 flex min-w-0 items-center text-xs text-brand-800 md:mb-5 md:text-xs">
          <NuxtLink to="/" class="tap-expand shrink-0 hover:underline">首页</NuxtLink>
          <span class="mx-1 shrink-0">/</span>
          <NuxtLink to="/products" class="tap-expand shrink-0 hover:underline">兰花</NuxtLink>
          <span class="mx-1 shrink-0">/</span>
          <span class="truncate text-brand-800">{{ orchid.name }}</span>
        </nav>
        <div class="flex flex-wrap items-center gap-2">
          <NuxtLink v-if="orchid.category" :to="`/products?category=${orchid.category.id}`"
            class="card-tag-ink min-h-fit px-2 py-1">
            {{ orchid.category.name }}
          </NuxtLink>
          <NuxtLink v-if="orchid.type" :to="`/products?type=${orchid.type.id}`"
            class="card-tag-gold min-h-fit px-2 py-1">
            {{ orchid.type.name }}
          </NuxtLink>
        </div>
      </div>

      <div class="relative grid gap-2  md:grid-cols-2 md:gap-10">
        <!-- 商品式图库 -->
        <div class="min-w-0">
          <div class="orchid-gallery relative overflow-hidden rounded-2xl"
            :class="images.length ? 'cursor-zoom-in' : ''" @click="images.length && (galleryOpen = true)">
            <van-swipe v-if="images.length" ref="swipeRef" :autoplay="0" :show-indicators="false" class="h-full w-full"
              @change="activeIndex = $event">
              <van-swipe-item v-for="(img, i) in images" :key="i" class="h-full w-full p-4 overflow-hidden">
                <img :src="img" :alt="`${orchid.name} 图 ${i + 1}`"
                  class="h-full w-full md:p-0 rounded-2xl object-cover" />
              </van-swipe-item>
            </van-swipe>
            <div v-else class="flex h-full items-center justify-center text-brand-300">
              <OrchidDecor variant="flower" tone="dark" class="h-20 w-20 opacity-20" />
            </div>
            <span v-if="images.length > 1"
              class="absolute bottom-3 right-3 rounded-full bg-brand-900/55 px-2.5 py-1 text-xs text-white">
              {{ activeIndex + 1 }} / {{ images.length }}
            </span>
          </div>

          <div v-if="images.length > 1" class="mt-0 md:mt-3 flex flex-wrap gap-2 pb-1">
            <button v-for="(img, i) in images" :key="i" type="button"
              class="h-16 w-16 shrink-0 overflow-hidden rounded-lg border-2 transition"
              :class="activeIndex === i ? 'border-brand-600' : 'border-transparent opacity-70 hover:opacity-100'"
              @click="goImage(i)">
              <img :src="img" :alt="`缩略图 ${i + 1}`" class="h-full w-full object-cover" />
            </button>
          </div>
        </div>

        <!-- 商品信息 -->
        <div class="min-w-0">
          <div class="flex ">
            <div class="flex flex-wrap items-center gap-2">
            <NuxtLink v-if="orchid.category" :to="`/products?category=${orchid.category.id}`"
              class="card-tag-ink min-h-fit px-2 py-1">
              {{ orchid.category.name }}
            </NuxtLink>
            <NuxtLink v-if="orchid.type" :to="`/products?type=${orchid.type.id}`"
              class="card-tag-gold min-h-fit px-2 py-1">
              {{ orchid.type.name }}
            </NuxtLink>
          </div>
          
          <h1 class="mt-0 ml-3 md:mt-3 font-serif-cn text-xl font-semibold leading-snug text-brand-900 md:text-3xl">{{ orchid.name }}
          </h1>
          </div>
          <p v-if="orchid.summary" class="mt-3 text-sm leading-relaxed text-brand-800/70">
            简介：{{ orchid.summary }}
          </p>

          <div
            class="ink-wash relative mt-4 overflow-hidden rounded-2xl border border-brand-100 bg-white p-4 md:mt-5 md:p-5">
            <OrchidDecor variant="flower" tone="dark"
              class="pointer-events-none absolute -right-4 -top-6 h-28 w-28 opacity-[0.05]" />
            <div class="relative flex items-center gap-2 md:flex-row md:items-end justify-between md:gap-3">
              <div class="min-w-0 flex items-center">
                <p class="text-xs text-brand-800/70">参考价格</p>
                <p class="card-price ml-1 text-xl md:text-2xl">{{ priceLabel() }}</p>
              </div>

            </div>

            <div v-if="canViewStock" class="relative mt-3 border-t border-brand-100 pt-3">
              <div class="flex items-center justify-between gap-2 text-xs">
                <span class="flex items-center gap-1 font-medium text-brand-800/80">
                  <van-icon name="location-o" size="13" /> 库存存放
                </span>
                <span class="text-brand-800/60">共 {{ orchid.stock }} 盆</span>
              </div>
              <div v-if="stockLocationItems.length" class="mt-2 flex flex-wrap gap-1.5">
                <span v-for="loc in stockLocationItems" :key="loc.key" class="card-tag-paper">
                  {{ loc.greenhouse }} · {{ loc.row }} {{ loc.quantity }} 盆
                </span>
              </div>
              <p v-else class="mt-2 text-xs text-brand-800/55">暂无库位存放记录</p>
            </div>

            <div class="relative mt-4 grid grid-cols-2 gap-2 md:mt-5 md:gap-3">
              <NuxtLink :to="`/contact?orchid=${encodeURIComponent(orchid.name)}`" class="col-span-2">
                <van-button type="primary" block icon="chat-o">咨询 / 订购</van-button>
              </NuxtLink>
              <NuxtLink to="/products" class="min-w-0">
                <van-button plain block icon="arrow-left">返回列表</van-button>
              </NuxtLink>
              <ShareButton variant="paper" text="分享" class="w-full rounded-md" :image="orchid.cover || ''"
                :title="`${orchid.name} · ${siteName}`" :desc="orchid.summary || '按兰种与花型浏览蜀杨兰园的兰花品种。'" />
            </div>
            <p class="relative mt-3 text-xs leading-relaxed text-brand-800/65">
              价格与货况以实际沟通为准，支持到园看苗与视频看样。
            </p>
          </div>
          

          <!-- 养护小贴士 -->
          <div class="mt-4 flex items-start gap-3 rounded-xl border border-brand-100 bg-cream/80 px-4 py-3">
            <OrchidDecor variant="seal" text="雅" class="mt-0.5 h-8 w-8 shrink-0 text-sm" />
            <p class="text-sm leading-relaxed text-brand-800/78">
              国兰喜阴通风，忌强光直晒；浇水以「见干见湿、宁干勿湿」为要，春秋生长期可略施薄肥。
            </p>
          </div>
        </div>
      </div>

      <!-- 详细介绍 -->
      <section v-if="orchid.content" class="relative  pt-6 md:mt-10 md:pt-8">
        <h2
          class="mb-3 flex items-center gap-2 font-serif-cn text-sm font-semibold text-brand-900 md:mb-4 md:text-base">
          <span class="h-4 w-px bg-gold-500" aria-hidden="true" />
          品种详情
        </h2>
        <div
          class="ink-wash relative overflow-hidden rounded-2xl border border-brand-100 bg-white/75 px-4 py-5 md:px-6 md:py-6">
          <OrchidDecor variant="flower" tone="dark"
            class="pointer-events-none absolute -right-6 -top-8 h-32 w-32 opacity-[0.05]" />
          <div
            class="orchid-body relative font-serif-cn max-w-none text-sm leading-7 text-brand-900/90 md:text-[15px] md:leading-8"
            v-html="orchid.content" />
        </div>
      </section>
      <!-- 浏览发布信息 -->
          <div class="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-brand-800/70 md:gap-x-5 md:text-xs">
            <span class="flex items-center gap-1">
              <van-icon name="eye-o" size="13" /> {{ orchid.view_count }} 次浏览
            </span>
            <span class="flex items-center gap-1">
              <van-icon name="calendar-o" size="13" /> 上架于 {{ fmtDate(orchid.published_at || orchid.created_at) }}
            </span>
          </div>

      <!-- 相似品种 -->
      <section v-if="related.length" class="relative  pt-6 md:mt-10 md:pt-8">
        <h2
          class="mb-3 flex items-center gap-2 font-serif-cn text-sm font-semibold text-brand-900 md:mb-4 md:text-base">
          <span class="h-4 w-px bg-gold-500" aria-hidden="true" />
          相似品种
        </h2>
        <div class="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:gap-3 lg:grid-cols-6">
          <NuxtLink v-for="r in related" :key="r.id" :to="`/orchids/${r.id}`"
            class="lift group overflow-hidden rounded-xl border border-brand-100 bg-white">
            <div class="aspect-[4/3] overflow-hidden bg-brand-50 sm:aspect-square">
              <img v-if="r.cover" :src="r.cover" :alt="r.name"
                class="h-full w-full object-cover transition group-hover:scale-105" loading="lazy" />
              <div v-else class="flex h-full items-center justify-center text-brand-300">
                <OrchidDecor variant="flower" tone="dark" class="h-12 w-12 opacity-20" />
              </div>
            </div>
            <div class="p-2 md:p-2.5">
              <p class="truncate text-xs font-medium text-brand-900">{{ r.name }}</p>
              <p class="mt-0.5 truncate text-xs text-gold-600">
                {{ r.price != null ? `¥${r.price}` : r.price_text || '价格面议' }}
              </p>
            </div>
          </NuxtLink>
        </div>
      </section>
    </div>

    <!-- 全屏看图 -->
    <van-popup v-model:show="galleryOpen" position="bottom" teleport="body"
      class="!h-screen !w-screen !max-w-none rounded-none bg-black/90" :style="{ height: '100dvh' }">
      <van-icon name="cross" size="24" class="absolute right-4 top-4 z-10 cursor-pointer p-2 text-white/80"
        @click="galleryOpen = false" />
      <van-swipe :initial-swipe="activeIndex" :autoplay="0" class="h-full w-full" @change="activeIndex = $event">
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

.orchid-body :deep(p) {
  margin: 0.9em 0;
}

.orchid-body :deep(h2) {
  font-size: 1.2rem;
  font-weight: 600;
  margin: 1.4em 0 0.6em;
}

.orchid-body :deep(h3) {
  font-size: 1.05rem;
  font-weight: 600;
  margin: 1.2em 0 0.5em;
}

.orchid-body :deep(img) {
  max-width: 100%;
  height: auto;
  display: block;
  margin: 1em 0;
  border-radius: 8px;
}

.orchid-body :deep(ul),
.orchid-body :deep(ol) {
  padding-left: 1.5em;
  margin: 0.9em 0;
}

.orchid-body :deep(a) {
  color: #3c6a50;
  text-decoration: underline;
}

.orchid-body :deep(blockquote) {
  border-left: 3px solid #d6c28a;
  padding: 0.2em 1em;
  margin: 1em 0;
  color: rgba(42, 64, 48, 0.7);
  background: rgba(214, 194, 138, 0.08);
}
</style>
