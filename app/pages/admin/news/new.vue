<script setup>
definePageMeta({ layout: 'admin', middleware: 'admin-auth' })
useHead({ title: '新建资讯 · 蜀杨兰园后台' })
</script>

<template>
  <NewsForm />
</template>
