<script setup>
const { settings, load, applyTheme } = useSiteSettings()

await load()

watch(
  () => settings.value?.theme,
  () => applyTheme(),
  { immediate: true }
)

const title = computed(() => settings.value?.seoTitle || settings.value?.siteName || '蜀杨兰园')
const description = computed(() => settings.value?.seoDescription || '')
const favicon = computed(() => settings.value?.favicon || '/favicon.ico')

useHead({
  titleTemplate: (t) => (t ? `${t} · ${settings.value?.siteName || '蜀杨兰园'}` : title.value),
  meta: [{ name: 'description', content: description }],
  link: [{ rel: 'icon', href: favicon }]
})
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
  </div>
</template>
