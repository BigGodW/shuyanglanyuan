<script setup>
const { settings } = useSiteSettings()

const hero = computed(() => settings.value?.hero || {})
const features = computed(() => settings.value?.features || [])
const intro = computed(() => settings.value?.intro || {})
const slogan = computed(() => settings.value?.slogan || '蜀中兰韵 · 一叶知春')

const sections = [
  { label: '兰园故事', to: '/about', desc: '从一方小院到成片兰棚的二十年', icon: 'manager-o', decor: 'ink' },
  { label: '兰花品种', to: '/products', desc: '按品类浏览兰园在售与珍藏品种', icon: 'flower-o', decor: 'flower' },
  { label: '资讯动态', to: '/news', desc: '花期播报、养护札记与兰界见闻', icon: 'newspaper-o', decor: 'branch' }
]

// 兰之四德 —— 国兰文化中常被引述的四种品格
const virtues = [
  { char: '幽', pinyin: 'YOU', text: '生于深谷，不为无人而不芳。' },
  { char: '香', pinyin: 'XIANG', text: '香而清，妙在若有若无之间。' },
  { char: '清', pinyin: 'QING', text: '不染尘俗，素心自持。' },
  { char: '雅', pinyin: 'YA', text: '叶有风骨，花有韵度。' }
]

// 竖排题字按分隔符拆成多列（传统竖排自右向左阅读）
const sloganParts = computed(() => {
  const parts = String(slogan.value)
    .split(/[·|｜\-—]+/)
    .map((s) => s.trim())
    .filter(Boolean)
  return parts.length ? parts : [slogan.value]
})

const heroStyle = computed(() => {
  const url = hero.value?.image
  return url ? { backgroundImage: `url(${url})` } : {}
})

// 首页分享卡片：用后台配置的头图作为封面
useShareMeta(() => ({
  title: [hero.value?.title, hero.value?.titleAccent].filter(Boolean).join(' · ') || settings.value?.siteName || '蜀杨兰园',
  description: hero.value?.desc || settings.value?.seoDescription || '',
  image: hero.value?.image || settings.value?.logo || ''
}))
</script>

<template>
  <div class="paper-texture">
    <!-- 主视觉：水墨兰园 -->
    <section class="relative overflow-hidden bg-brand-900">
      <!-- 后台自定义图片：置于装饰图之下作为补充底纹 -->
      <div v-if="hero.image" class="absolute inset-0 bg-center bg-cover opacity-25" :style="heroStyle" aria-hidden="true" />
      <!-- 装饰底图：public/decor/hero-ink.webp（可自行替换） -->
      <div class="decor-hero absolute inset-0 opacity-95" aria-hidden="true" />
      <!-- 深色蒙版：左重右轻，保证左侧文字清晰的同时露出右侧水墨兰花 -->
      <div
        class="absolute inset-0"
        style="background-image: linear-gradient(100deg, rgba(16,26,20,.93) 0%, rgba(16,26,20,.82) 42%, rgba(16,26,20,.5) 72%, rgba(16,26,20,.32) 100%)"
        aria-hidden="true"
      />
      <div class="ink-deep absolute inset-0 opacity-30" aria-hidden="true" />

      <!-- 兰草纹样装饰 -->
      <svg class="pointer-events-none absolute -right-10 top-0 h-full w-1/2 opacity-[0.07]" viewBox="0 0 400 600" fill="none" aria-hidden="true">
        <path d="M330 600C300 430 355 250 240 60" stroke="currentColor" stroke-width="2" class="text-cream" />
        <path d="M310 470C250 430 210 380 200 320M318 400C380 370 400 320 400 270M285 340C235 320 205 290 190 250M305 250C350 230 370 190 375 150" stroke="currentColor" stroke-width="1.5" class="text-cream" />
      </svg>

      <div class="relative mx-auto max-w-6xl px-4 py-14 md:px-6 md:py-32">
        <div class="flex items-start justify-between gap-6">
          <div class="max-w-2xl">
            <p class="animate-ink text-xs tracking-[0.4em] text-gold-400 md:text-sm">{{ hero.eyebrow }}</p>
            <h1 class="animate-ink animate-ink-1 mt-5 font-serif-cn text-4xl font-semibold leading-tight text-cream md:mt-6 md:text-6xl">
              {{ hero.title }}
            </h1>
            <p class="animate-ink animate-ink-2 mt-2 font-serif-cn text-2xl text-gold-400 md:text-3xl">{{ hero.titleAccent }}</p>
            <div class="animate-ink animate-ink-2 ink-divider mt-5 w-24 md:mt-6" />
            <p class="animate-ink animate-ink-3 mt-5 max-w-xl text-base leading-8 text-brand-100/85 md:mt-6 md:text-base">
              {{ hero.desc }}
            </p>
            <!-- 移动端按钮纵向铺满，便于单手点击；PC 端仍为横向并排 -->
            <div class="animate-ink animate-ink-4 mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap md:mt-9">
              <NuxtLink
                :to="hero.primaryTo || '/products'"
                class="btn-on-dark btn-on-dark-gold w-full justify-center sm:w-auto"
              >
                {{ hero.primaryText }}
              </NuxtLink>
              <NuxtLink
                :to="hero.secondaryTo || '/contact'"
                class="btn-on-dark btn-on-dark-line w-full justify-center sm:w-auto"
              >
                {{ hero.secondaryText }}
              </NuxtLink>
            </div>
          </div>

          <!-- 竖排题字 + 印章 + 园徽 -->
          <div class="hidden shrink-0 flex-col items-center gap-4 md:flex">
            <van-image class="h-28 w-28 opacity-90" src="/logo.png"></van-image>
            <div class="flex flex-row-reverse gap-3">
              <p
                v-for="(part, i) in sloganParts"
                :key="i"
                class="vertical-text font-serif-cn text-lg leading-relaxed text-brand-100/70"
              >
                {{ part }}
              </p>
            </div>
            <OrchidDecor variant="seal" text="兰" class="h-9 w-9" />
          </div>
        </div>
      </div>

      <!-- 底部回纹装饰条 -->
      <div class="relative border-t border-gold-500/20 py-2.5" aria-hidden="true">
        <OrchidDecor variant="lattice" tone="light" class="mx-auto h-[22px] w-56 opacity-40" />
      </div>
    </section>

    <!-- 后台配置的轮播图：无启用项时组件不渲染 -->
    <HomeCarousel />

    <!-- 兰之四德 -->
    <section class="relative overflow-hidden bg-white/60">
      <!-- 装饰底纹 -->
      <div class="decor-section absolute inset-0 opacity-60" aria-hidden="true" />
      <div class="absolute inset-0 bg-white/35" aria-hidden="true" />
      <div class="relative mx-auto max-w-6xl px-4 py-12 md:px-6 md:py-20">
        <div class="mb-8 text-center md:mb-14">
          <p class="font-serif-cn text-xs tracking-[0.4em] text-gold-600">FOUR VIRTUES</p>
          <h2 class="mt-3 font-serif-cn text-2xl font-semibold text-brand-800 md:text-3xl">兰之四德</h2>
          <div class="mx-auto mt-4 flex w-32 items-center gap-2" aria-hidden="true">
            <span class="h-px flex-1 bg-gold-500/50" />
            <OrchidDecor variant="seal" text="雅" class="h-7 w-7 text-xs" />
            <span class="h-px flex-1 bg-gold-500/50" />
          </div>
          <p class="mx-auto mt-4 max-w-md text-sm leading-relaxed text-brand-800/74">孔子曰：「芝兰生于深谷，不以无人而不芳。」</p>
        </div>

        <div class="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-5">
          <div
            v-for="(v, i) in virtues"
            :key="v.char"
            class="group relative flex flex-col items-center overflow-hidden rounded-2xl border border-brand-100 bg-white px-3 py-6 text-center transition hover:border-brand-300 hover:shadow-lg md:px-6 md:py-10"
          >
            <OrchidDecor
              variant="leaves"
              tone="dark"
              class="pointer-events-none absolute -bottom-8 -right-6 h-32 w-24 opacity-[0.1] transition group-hover:opacity-[0.16]"
            />
            <span class="relative font-serif-cn text-4xl text-brand-700 md:text-5xl">{{ v.char }}</span>
            <span class="relative mt-2 font-serif-cn text-xs tracking-[0.25em] text-gold-600 md:text-xs">{{ v.pinyin }}</span>
            <span class="relative mt-3 h-px w-8 bg-brand-200" aria-hidden="true" />
            <p class="relative mt-3 text-xs leading-relaxed text-brand-800/78 md:text-sm">{{ v.text }}</p>
            <span class="absolute right-3 top-3 font-serif-cn text-2xl text-brand-100">0{{ i + 1 }}</span>
          </div>
        </div>
      </div>
    </section>

    <!-- 特色：如兰之品 -->
    <section class="relative overflow-hidden border-y border-brand-100 bg-cream">
      <!-- 装饰底纹 -->
      <div class="decor-card absolute inset-0 opacity-70" aria-hidden="true" />
      <div class="absolute inset-0 bg-cream/45" aria-hidden="true" />
      <OrchidDecor variant="pot" tone="dark" class="animate-sway-slow pointer-events-none absolute -bottom-2 left-0 hidden h-60 w-64 opacity-[0.1] lg:block" />
      <div class="relative mx-auto max-w-6xl px-4 py-12 md:px-6 md:py-24">
        <div class="mb-8 text-center md:mb-10">
          <p class="font-serif-cn text-xs tracking-[0.4em] text-gold-600">THE WAY OF ORCHID</p>
          <h2 class="mt-3 font-serif-cn text-2xl font-semibold text-brand-800 md:text-3xl">如兰之品</h2>
          <p class="mx-auto mt-3 max-w-md text-sm leading-relaxed text-brand-800/74">空谷幽兰，不以无人而不芳。</p>
        </div>
        <div class="grid gap-4 md:grid-cols-3 md:gap-5">
          <div
            v-for="(item, i) in features"
            :key="i"
            class="lift group relative overflow-hidden rounded-2xl border border-brand-100 bg-white p-5 text-center md:p-7"
          >
            <OrchidDecor variant="flower" tone="dark" class="pointer-events-none absolute -bottom-4 -left-4 h-24 w-24 opacity-[0.08] transition group-hover:opacity-[0.14]" />
            <span class="relative mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-brand-50 text-brand-700 ring-1 ring-brand-100">
              <van-icon :name="item.icon || 'flower-o'" size="24" />
            </span>
            <h3 class="relative mt-5 font-serif-cn text-lg font-medium">{{ item.title }}</h3>
            <p class="relative mt-3 text-sm leading-relaxed text-brand-800/70">{{ item.desc }}</p>
            <span class="absolute right-4 top-4 font-serif-cn text-4xl text-brand-100">0{{ i + 1 }}</span>
          </div>
        </div>
      </div>
    </section>

    <!-- 走进兰园 -->
    <section class="relative overflow-hidden bg-white/70 py-12 md:py-24">
      <!-- 装饰底纹 -->
      <div class="decor-section absolute inset-0 opacity-50" aria-hidden="true" />
      <div class="absolute inset-0 bg-white/40" aria-hidden="true" />
      <OrchidDecor variant="ink" tone="dark" class="animate-sway pointer-events-none absolute -bottom-4 right-2 hidden h-64 w-48 opacity-[0.12] lg:block" />
      <div class="relative mx-auto max-w-6xl px-4 md:px-6">
        <div class="grid items-start gap-8 md:grid-cols-2 md:gap-10">
<div class="relative">
              <div class="ink-wash relative overflow-hidden rounded-2xl border border-brand-100 bg-cream p-5 md:p-10">
                <OrchidDecor variant="flower" tone="dark" class="pointer-events-none absolute -right-6 -top-8 hidden h-40 w-40 opacity-[0.06] md:block" />
                <p class="relative font-serif-cn text-xs tracking-[0.4em] text-gold-600">ENTER THE GARDEN</p>
                <h2 class="relative mt-3 font-serif-cn text-2xl font-semibold md:text-3xl">{{ intro.title }}</h2>
                <p class="relative mt-5 max-w-md text-sm leading-8 text-brand-800/70">{{ intro.desc }}</p>

                <OrchidDecor variant="quote" text="不要人夸好颜色，只留清气满乾坤。" class="relative mt-6">
                  —— 元 · 王冕《墨兰》
                </OrchidDecor>

                <div class="relative mt-7 flex items-center gap-3">
                  <OrchidDecor variant="seal" text="雅" class="h-9 w-9" />
                  <span class="font-serif-cn text-sm tracking-widest text-brand-600">以兰会友 · 静候知音</span>
                </div>
              </div>
            </div>

          <div class="grid gap-4">
            <NuxtLink
              v-for="item in sections"
              :key="item.to"
              :to="item.to"
              class="lift group relative flex items-center justify-between gap-3 overflow-hidden rounded-xl border border-brand-100 bg-cream px-4 py-4 md:gap-4 md:px-6 md:py-6"
            >
              <OrchidDecor
                :variant="item.decor"
                tone="dark"
                class="pointer-events-none absolute right-12 top-1/2 hidden h-16 w-16 -translate-y-1/2 opacity-[0.16] lg:block"
              />
              <span class="relative flex min-w-0 items-center gap-3 md:gap-4">
                <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-brand-600 ring-1 ring-brand-100">
                  <van-icon :name="item.icon" size="18" />
                </span>
                <span class="min-w-0">
                  <span class="block font-serif-cn text-base font-medium">{{ item.label }}</span>
                  <span class="mt-1 block text-xs text-brand-800/78">{{ item.desc }}</span>
                </span>
              </span>
              <van-icon name="arrow" class="relative shrink-0 text-brand-400 transition group-hover:translate-x-1" />
            </NuxtLink>

            <div class="ink-wash mt-2 flex items-center gap-3 rounded-xl border border-brand-100 bg-white/70 px-4 py-4 md:gap-4 md:px-6 md:py-5">
              <OrchidDecor variant="branch" tone="dark" class="h-12 w-20 shrink-0 opacity-40 md:h-14 md:w-24" />
              <p class="font-serif-cn text-xs leading-relaxed tracking-wide text-brand-800/78">
                一园兰草，四时花信。<br />
                春兰幽香，蕙兰清远，建兰长绿，寒兰凌霜。
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>
