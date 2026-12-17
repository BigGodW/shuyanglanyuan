<script setup>
useHead({ title: '蜀杨兰园 · 蜀中兰韵，一叶知春' })

const features = [
  { title: '国兰培育', desc: '春兰、蕙兰、建兰、寒兰等传统名品的引种与驯化。', icon: 'flower-o' },
  { title: '兰文化传播', desc: '兰展、雅集、线上课堂，让更多人读懂一株兰。', icon: 'bookmark-o' },
  { title: '园主服务', desc: '选苗咨询、养护指导、售后期跟踪的一对一服务。', icon: 'service-o' }
]

const sections = [
  { label: '兰园故事', to: '/about', desc: '从一方小院到成片兰棚的二十年' },
  { label: '兰花品种', to: '/products', desc: '按品类浏览兰园在售与珍藏品种' },
  { label: '资讯动态', to: '/news', desc: '花期播报、养护札记与兰界见闻' }
]
</script>

<template>
  <div>
    <section class="relative overflow-hidden bg-brand-900">
      <div
        class="absolute inset-0 opacity-30 bg-[url(https://img.shuyanglanyuan.cn/uploads/web/1797489617269-169b06dc.webp)]
        bg-center bg-cover
        "
        
      />
      <div class="relative mx-auto max-w-6xl px-4 py-20 md:px-6 md:py-32">
        <p class="text-xs tracking-[0.35em] text-gold-400 md:text-sm">SHUYANG ORCHID GARDEN</p>
        <h1 class="mt-4 text-3xl font-semibold leading-snug text-cream md:text-5xl">
          蜀中兰韵<br class="md:hidden" />
          <span class="text-brand-200"> · 一叶知春</span>
        </h1>
        <p class="mt-5 max-w-xl text-sm leading-relaxed text-brand-100/80 md:text-base">
          蜀杨兰园坐落于四川，专注于国兰的引种、培育与文化传播。愿以一园兰草，
          与爱兰之人共享四时花信。
        </p>
        <div class="mt-8 flex flex-wrap gap-3">
          <NuxtLink
            to="/products"
            class="rounded-full bg-gold-500 px-6 py-2.5 text-sm font-medium text-brand-900 transition hover:bg-gold-400"
          >
            浏览兰花品种
          </NuxtLink>
          <NuxtLink
            to="/contact"
            class="rounded-full border border-brand-200/40 px-6 py-2.5 text-sm text-cream transition hover:bg-brand-800"
          >
            联系园主
          </NuxtLink>
        </div>
      </div>
    </section>

    <section class="mx-auto max-w-6xl px-4 py-14 md:px-6 md:py-20">
      <div class="grid gap-4 md:grid-cols-3 md:gap-6">
        <div
          v-for="item in features"
          :key="item.title"
          class="rounded-2xl border border-brand-100 bg-white p-5 transition hover:border-brand-200 hover:shadow-sm md:p-6"
        >
          <span class="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
            <van-icon :name="item.icon" size="20" />
          </span>
          <h2 class="mt-4 text-base font-medium">{{ item.title }}</h2>
          <p class="mt-2 text-sm leading-relaxed text-brand-800/70">{{ item.desc }}</p>
        </div>
      </div>
    </section>

    <section class="bg-white/60 py-14 md:py-20">
      <div class="mx-auto max-w-6xl px-4 md:px-6">
        <h2 class="text-xl font-semibold md:text-2xl">走进兰园</h2>
        <p class="mt-2 text-sm text-brand-800/60">当前为项目骨架页面，内容可在后台接入后替换。</p>
        <div class="mt-6 grid gap-3 md:grid-cols-3 md:gap-5">
          <NuxtLink
            v-for="item in sections"
            :key="item.to"
            :to="item.to"
            class="group flex items-center justify-between rounded-2xl border border-brand-100 bg-cream px-5 py-6 transition hover:border-brand-300"
          >
            <span>
              <span class="block text-base font-medium">{{ item.label }}</span>
              <span class="mt-1 block text-xs text-brand-800/60">{{ item.desc }}</span>
            </span>
            <van-icon name="arrow" class="text-brand-400 transition group-hover:translate-x-1" />
          </NuxtLink>
        </div>
      </div>
    </section>
  </div>
</template>
