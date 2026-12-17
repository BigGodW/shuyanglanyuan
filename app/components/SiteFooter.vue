<template>
  <footer class="mt-16 border-t border-brand-100 bg-brand-900 text-brand-100">
    <div class="relative overflow-hidden">
      <!-- 背景图与压暗遮罩：与内容分层，避免文字一起变透明 -->
      <div
        class="absolute inset-0 bg-[url(https://img.shuyanglanyuan.cn/uploads/web/1797490089647-31693237.webp)] bg-center bg-cover opacity-30"
        aria-hidden="true"
      />
      <div class="absolute inset-0 bg-black/15" aria-hidden="true" />

      <div class="relative z-10 mx-auto grid max-w-6xl gap-2 px-4 py-2 sm:grid-cols-2 md:grid-cols-3 md:gap-8 md:px-6 md:py-14">
        <!-- 品牌 -->
        <div class="pt-2 sm:col-span-2 sm:border-b-0 md:col-span-1 ">
          <div class="flex items-center gap-3">
            <span class="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white/10 ring-1 ring-white/25">
              <van-image width="34" height="34" fit="contain" src="/logo.png" />
            </span>
            <span class="text-base font-semibold tracking-wide text-cream drop-shadow">蜀杨兰园</span>
          </div>
          <p class="mt-3 text-[13px] leading-6 text-brand-100/85">
            蜀中兰韵，一叶知春。专注国兰培育与兰文化传播，愿以一方兰园，静候知音。
          </p>
        </div>

        <!-- 快速导航 -->
        <div class="pt-2">
          <h3 class="mb-3 text-sm font-medium text-cream drop-shadow">快速导航</h3>
          <ul class="grid grid-cols-2 gap-x-4 gap-y-2.5 text-[13px]">
            <li>
              <NuxtLink to="/about" class="text-brand-100/80 transition-colors hover:text-cream">兰园故事</NuxtLink>
            </li>
            <li>
              <NuxtLink to="/products" class="text-brand-100/80 transition-colors hover:text-cream">兰花品种</NuxtLink>
            </li>
            <li>
              <NuxtLink to="/news" class="text-brand-100/80 transition-colors hover:text-cream">资讯动态</NuxtLink>
            </li>
            <li>
              <NuxtLink to="/contact" class="text-brand-100/80 transition-colors hover:text-cream">联系我们</NuxtLink>
            </li>
          </ul>
        </div>

        <!-- 联系方式 -->
        <div class="pt-2 sm:col-span-2 md:col-span-1 ">
          <h3 class="mb-3 text-sm font-medium text-cream drop-shadow">联系方式</h3>
          <ul class="space-y-2 text-[13px] text-brand-100/80">
            <li>地址：四川省 · 蜀杨兰园</li>
            <li>电话：17323131723</li>
            <li>邮箱：待补充</li>
          </ul>
        </div>
      </div>

      <div class="relative z-10 border-t border-white/10 px-4 py-4 text-center text-[11px] text-brand-200/70 md:px-6">
        © {{ new Date().getFullYear() }} 蜀杨兰园 · 保留所有权利
      </div>
    </div>
  </footer>
</template>
