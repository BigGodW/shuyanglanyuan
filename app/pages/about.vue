<script setup>
const { settings } = useSiteSettings()
const about = computed(() => settings.value?.about || {})
const siteName = computed(() => settings.value?.siteName || '蜀杨兰园')

useHead(() => ({ title: about.value.title || '兰园故事' }))

useShareMeta(() => ({
  title: `${about.value.title || '兰园故事'} · ${siteName.value}`,
  description: about.value.desc || settings.value?.seoDescription || ''
}))
</script>

<template>
  <div>
    <PageBanner
      :eyebrow="about.eyebrow || 'ABOUT US'"
      :title="about.title || '兰园故事'"
      :desc="about.desc"
    />

    <div class="relative mx-auto max-w-6xl px-4 py-8 md:px-6 md:py-16">
      <!-- 装饰底纹 -->
      <div class="decor-section pointer-events-none absolute inset-0 opacity-50" aria-hidden="true" />
      <div class="pointer-events-none absolute inset-0 bg-cream/40" aria-hidden="true" />

      <div class="relative grid gap-6 md:grid-cols-3 md:gap-10">
        <div class="md:col-span-2">
          <!-- 园史正文 -->
          <div class="ink-wash relative overflow-hidden rounded-2xl border border-brand-100 bg-white p-5 md:p-10">
            <OrchidDecor variant="ink" tone="dark" class="animate-sway pointer-events-none absolute -bottom-8 -right-6 hidden h-56 w-40 opacity-[0.07] lg:block" />
            <!-- 水印字移至右下，避免压住正文 -->
            <span class="pointer-events-none absolute -bottom-2 right-4 hidden select-none font-serif-cn text-6xl text-brand-100/70 md:block md:text-7xl" aria-hidden="true">韵</span>

            <div class="relative space-y-5 font-serif-cn text-[15px] leading-8 text-brand-800/80 md:text-base md:leading-9">
              <p v-for="(p, i) in about.story" :key="i" :class="i === 0 ? 'first-letter:float-left first-letter:mr-2 first-letter:mt-1 first-letter:font-serif-cn first-letter:text-5xl first-letter:leading-none first-letter:text-brand-700' : ''">
                {{ p }}
              </p>
            </div>
            <OrchidDecor variant="quote" text="以兰为媒，以文化为魂。" class="relative mt-7" />

            <div class="relative mt-7 flex items-center gap-3">
              <OrchidDecor variant="seal" text="兰" class="h-9 w-9" />
              <span class="font-serif-cn text-xs tracking-[0.25em] text-brand-500">{{ siteName }} · 记</span>
            </div>
          </div>

          <!-- 兰园纪事 -->
          <div class="mt-8">
            <h2 class="mb-5 flex items-center gap-2 font-serif-cn text-xl font-medium text-brand-800">
              <span class="h-4 w-px bg-gold-500" aria-hidden="true" />
              兰园纪事
            </h2>
            <ol class="relative space-y-4 border-l border-brand-200 pl-6">
              <li v-for="item in about.milestones" :key="item.year" class="relative">
                <span class="absolute -left-[30px] top-2 h-2 w-2 rounded-full bg-gold-500 ring-4 ring-cream" />
                <div class="lift rounded-xl border border-brand-100 bg-cream px-4 py-3.5 md:px-5 md:py-4">
                  <span class="font-serif-cn text-sm font-semibold text-brand-600">{{ item.year }}</span>
                  <p class="mt-1.5 text-sm leading-relaxed text-brand-800/80">{{ item.text }}</p>
                </div>
              </li>
            </ol>
          </div>

          <!-- 四时花信 -->
          <div class="mt-8 overflow-hidden rounded-2xl border border-brand-100 bg-white/80 p-4 md:p-8">
            <h2 class="flex items-center gap-2 font-serif-cn text-lg font-medium text-brand-800">
              <span class="h-4 w-px bg-gold-500" aria-hidden="true" />
              四时花信
            </h2>
            <div class="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div
                v-for="s in [
                  { season: '春', name: '春兰', text: '幽香初放，瓣厚色润' },
                  { season: '夏', name: '蕙兰', text: '一茎数花，清远绝尘' },
                  { season: '秋', name: '建兰', text: '长叶幽绿，岁寒常青' },
                  { season: '冬', name: '寒兰', text: '凌霜舒瓣，清芬可掬' }
                ]"
                :key="s.season"
                class="rounded-xl border border-brand-100 bg-cream/60 px-3 py-3 text-center md:px-4 md:py-4"
              >
                <span class="block font-serif-cn text-2xl text-brand-700">{{ s.season }}</span>
                <span class="mt-1 block font-serif-cn text-sm text-gold-600">{{ s.name }}</span>
                <span class="mt-2 block text-xs leading-relaxed text-brand-800/74">{{ s.text }}</span>
              </div>
            </div>
          </div>
        </div>

        <!-- 侧栏 -->
        <aside class="md:col-span-1">
          <div class="relative overflow-hidden rounded-2xl border border-brand-100 bg-white p-5 md:sticky md:top-24 md:p-6">
            <OrchidDecor variant="pot" tone="dark" class="pointer-events-none absolute -bottom-4 -right-4 h-28 w-32 opacity-[0.07]" />
            <h2 class="relative font-serif-cn text-lg font-medium">兰园信息</h2>
            <p class="relative mt-1 font-serif-cn text-xs tracking-[0.25em] text-brand-400">GARDEN INFO</p>
            <div class="ink-divider relative mt-4 w-14" />
            <van-cell-group :border="false" class="relative mt-3">
              <van-cell v-for="info in about.info" :key="info.label" :title="info.label" :value="info.value" />
            </van-cell-group>
            <van-button type="primary" block class="relative mt-5" to="/contact">预约到访</van-button>
            <div class="relative mt-5 flex items-center gap-3">
              <OrchidDecor variant="seal" text="雅" class="h-9 w-9" />
              <p class="font-serif-cn text-xs leading-5 tracking-widest text-brand-400">愿与知音，共赏幽兰</p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  </div>
</template>
