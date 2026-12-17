<script setup>
/** 访客分析面板：归属地 / 设备 / 客户端构成 */
const props = defineProps({
  overview: { type: Object, default: null }
})

const deviceChips = computed(() => {
  const map = Object.fromEntries((props.overview?.audience?.devices || []).map((i) => [i.key, i.count]))
  return ['android', 'ios', 'desktop'].map((key) => ({
    key,
    label: DEVICE_LABEL[key],
    value: map[key] || 0
  }))
})
const clientChips = computed(() => {
  const map = Object.fromEntries((props.overview?.audience?.clients || []).map((i) => [i.key, i.count]))
  return ['wechat', 'douyin', 'web'].map((key) => ({
    key,
    label: CLIENT_LABEL[key],
    value: map[key] || 0
  }))
})
const locationChips = computed(() => {
  const counts = {}
  for (const item of props.overview?.visits || []) {
    const loc = item?.location
    const name = loc?.province || loc?.country
    if (name) counts[name] = (counts[name] || 0) + 1
  }
  return Object.entries(counts)
    .map(([label, value]) => ({ label, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 12)
})
const hasLocation = computed(() => locationChips.value.length > 0)
</script>

<template>
  <div class="space-y-5">
    <section class="rounded-xl border border-brand-100 bg-white p-4 md:p-5">
      <h2 class="text-sm font-medium">访客构成（全部访问记录）</h2>
      <div v-if="hasLocation" class="mt-3">
        <p class="mb-2 text-xs text-brand-800/50">访问归属地（最近记录 IP 定位）</p>
        <div class="flex flex-wrap gap-2">
          <span
            v-for="chip in locationChips"
            :key="chip.label"
            class="rounded-full border border-brand-100 bg-brand-50/40 px-3 py-1 text-xs text-brand-700"
          >
            {{ chip.label }} <span class="ml-1 font-semibold">{{ chip.value }}</span>
          </span>
        </div>
      </div>
      <van-empty v-else description="暂无归属地数据" />

      <div class="mt-5 grid gap-4 md:grid-cols-2">
        <div>
          <p class="mb-2 text-xs text-brand-800/50">设备</p>
          <div class="grid grid-cols-3 gap-2">
            <div
              v-for="chip in deviceChips"
              :key="chip.key"
              class="rounded-lg border border-brand-100 bg-brand-50/40 px-2 py-2.5 text-center"
            >
              <p class="text-xs text-brand-800/70">{{ chip.label }}</p>
              <p class="mt-1 text-sm font-semibold text-brand-800">{{ chip.value }}</p>
            </div>
          </div>
        </div>
        <div>
          <p class="mb-2 text-xs text-brand-800/50">客户端</p>
          <div class="grid grid-cols-3 gap-2">
            <div
              v-for="chip in clientChips"
              :key="chip.key"
              class="rounded-lg border border-brand-100 bg-brand-50/40 px-2 py-2.5 text-center"
            >
              <p class="text-xs text-brand-800/70">{{ chip.label }}</p>
              <p class="mt-1 text-sm font-semibold text-brand-800">{{ chip.value }}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>
