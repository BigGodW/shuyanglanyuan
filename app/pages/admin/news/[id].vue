<script setup>
definePageMeta({ layout: 'admin', middleware: 'admin-auth' })
useHead({ title: '编辑资讯 · 蜀杨兰园后台' })

const route = useRoute()
const newsId = computed(() => String(route.params.id || ''))
</script>

<template>
  <NewsForm :news-id="newsId" />
</template>
