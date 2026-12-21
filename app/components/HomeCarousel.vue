<script setup>
/**
 * 首页轮播图。
 * 数据在后台「站点设置 → 首页内容 → 首页轮播图」中维护，
 * 读取全站共享的站点设置，无需单独请求接口。
 */
const { settings } = useSiteSettings()

const banners = computed(() => {
  const list = settings.value?.banners
  if (!Array.isArray(list)) return []
  return list.filter((item) => item && item.image && item.status !== 'disabled')
})

const swipeRef = ref(null)

function isExternal(link) {
  return /^(https?:)?\/\//i.test(String(link || '').trim())
}

function linkTag(banner) {
  if (!banner.link) return 'div'
  return isExternal(banner.link) ? 'a' : 'nuxt-link'
}

function linkAttrs(banner) {
  const link = String(banner.link || '').trim()
  if (!link) return {}
  if (isExternal(link)) return { href: link, target: '_blank', rel: 'noopener noreferrer' }
  return { to: link }
}

function goTo(index) {
  swipeRef.value?.swipeTo(index)
}
</script>

<template>
  <section v-if="banners.length" class="bg-cream px-4 py-6 md:px-6 md:py-8" aria-label="首页轮播图">
    <div class="relative mx-auto max-w-6xl overflow-hidden rounded-2xl border border-brand-100 bg-brand-900 shadow-sm">
      <van-swipe
        ref="swipeRef"
        class="home-carousel"
        :autoplay="banners.length > 1 ? 4500 : 0"
        :loop="banners.length > 1"
        :show-indicators="false"
      >
        <van-swipe-item v-for="(banner, i) in banners" :key="`${banner.image}-${i}`">
          <div class="relative aspect-[4/3] w-full md:aspect-[21/9]">
            <img
              :src="banner.image"
              :alt="banner.title || ''"
              :loading="i === 0 ? 'eager' : 'lazy'"
              class="absolute inset-0 h-full w-full object-cover"
            />
            <div class="absolute inset-0 bg-gradient-to-r from-brand-900/90 via-brand-900/50 to-brand-900/10" aria-hidden="true" />

            <component
              :is="linkTag(banner)"
              v-bind="linkAttrs(banner)"
              class="absolute inset-0 z-10 flex flex-col justify-center px-6 md:px-12"
            >
              <p class="font-serif-cn text-xs tracking-[0.35em] text-gold-400">FEATURED</p>
              <h2 class="mt-2 font-serif-cn text-2xl font-semibold leading-snug text-cream md:text-4xl">{{ banner.title }}</h2>
              <p v-if="banner.subtitle" class="mt-2 max-w-lg text-sm leading-relaxed text-brand-100/85 md:text-base">{{ banner.subtitle }}</p>
              <span v-if="banner.link" class="mt-4 inline-flex items-center gap-1 text-sm text-gold-400">
                查看详情 <van-icon name="arrow" />
              </span>
            </component>
          </div>
        </van-swipe-item>

        <template #indicator="{ active }">
          <div class="absolute bottom-4 left-1/2 z-20 flex -translate-x-1/2 gap-2">
            <button
              v-for="(banner, i) in banners"
              :key="i"
              type="button"
              class="h-1.5 rounded-full transition-all duration-300"
              :class="active === i ? 'w-6 bg-gold-400' : 'w-1.5 bg-cream/60 hover:bg-cream/90'"
              :aria-label="`查看第 ${i + 1} 张轮播图`"
              @click="goTo(i)"
            />
          </div>
        </template>
      </van-swipe>
    </div>
  </section>
</template>
