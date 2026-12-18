<script setup>
defineProps({
  eyebrow: { type: String, default: '' },
  title: { type: String, required: true },
  desc: { type: String, default: '' }
})
</script>

<template>
  <section class="relative overflow-hidden border-b border-brand-100 bg-cream">
    <!-- 装饰底图：public/decor/banner-soft.webp（可自行替换） -->
    <div class="decor-banner absolute inset-0 opacity-90" aria-hidden="true" />
    <!-- 左侧可读性蒙版，保证标题清晰 -->
    <div class="decor-mask-light absolute inset-0" aria-hidden="true" />
    <!-- 水墨晕染底 -->
    <div class="ink-wash absolute inset-0 opacity-70" aria-hidden="true" />

    <!-- 桌面端：右侧竖排题字 + 兰花 + 印章 -->
    <div class="pointer-events-none absolute right-10 top-0 hidden h-full flex-col items-center justify-center gap-4 md:flex" aria-hidden="true">
      <span class="vertical-text font-serif-cn text-xs tracking-[0.5em] text-brand-300">幽兰生谷</span>
      <OrchidDecor variant="flower" tone="dark" class="h-32 w-32 opacity-10" />
    </div>
    <span class="seal pointer-events-none absolute right-6 top-6 hidden h-9 w-9 rotate-6 text-xs md:flex" aria-hidden="true">兰</span>
    <OrchidDecor variant="leaves" tone="dark" class="pointer-events-none absolute -bottom-10 left-0 hidden h-44 w-32 opacity-[0.06] lg:block" />

    <div class="relative mx-auto max-w-6xl px-4 py-8 md:px-6 md:py-16">
      <p v-if="eyebrow" class="font-serif-cn text-xs tracking-[0.3em] text-gold-600">{{ eyebrow }}</p>
      <h1 class="mt-2 font-serif-cn text-2xl font-semibold md:text-4xl">{{ title }}</h1>
      <div class="ink-divider mt-3 w-20 md:mt-4" />
      <p v-if="desc" class="mt-3 max-w-2xl text-sm leading-relaxed text-brand-800/74 md:mt-4 md:text-base">
        {{ desc }}
      </p>
    </div>
  </section>
</template>
