<script setup>
definePageMeta({ layout: 'admin', middleware: 'admin-auth' })
useHead({ title: '编辑兰花品种 · 蜀杨兰园后台' })

const route = useRoute()
const orchidId = computed(() => String(route.params.id || ''))
</script>

<template>
  <OrchidForm :orchid-id="orchidId" />
</template>
