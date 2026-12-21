<script setup>
const { settings, load, applyTheme } = useSiteSettings()

await load()

watch(
  () => settings.value?.theme,
  () => applyTheme(),
  { immediate: true }
)

const title = computed(() => settings.value?.seoTitle || settings.value?.siteName || '蜀杨兰园')
const favicon = computed(() => settings.value?.favicon || '/favicon.ico')

useHead({
  titleTemplate: (t) => (t ? `${t} · ${settings.value?.siteName || '蜀杨兰园'}` : title.value),
  link: [{ rel: 'icon', href: favicon }]
})

// 全站分享卡片兜底：各页面可通过 useShareMeta 覆盖自己的标题/描述/封面
useShareMeta()
</script>

<template>
  <div class="flex min-h-screen flex-col paper-texture">
    <SiteHeader />
    <main class="flex-1">
      <slot />
    </main>
    <SiteFooter />
    <!-- 移动端底部导航：PC 端不显示 -->
    <MobileTabBar />
    <!-- 全站悬浮客服电话：号码取自后台站点设置 -->
    <PhoneContactButton />
  </div>
</template>
