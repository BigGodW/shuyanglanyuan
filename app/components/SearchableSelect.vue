<script setup>
/**
 * 可搜索下拉选择器：点击展开面板，输入关键词实时过滤选项。
 * options: [{ value, label, keyword? }] —— keyword 不传时按 label 过滤。
 */
const props = defineProps({
  modelValue: { type: [String, Number], default: '' },
  options: { type: Array, default: () => [] },
  placeholder: { type: String, default: '请选择' },
  searchPlaceholder: { type: String, default: '输入关键词搜索' }
})
const emit = defineEmits(['update:modelValue'])

const open = ref(false)
const keyword = ref('')
const root = ref(null)
const searchInput = ref(null)

const selected = computed(() =>
  props.options.find((o) => String(o.value) === String(props.modelValue))
)
const display = computed(() => selected.value?.label || props.placeholder)

const filtered = computed(() => {
  const q = keyword.value.trim().toLowerCase()
  if (!q) return props.options
  return props.options.filter((o) =>
    String(o.keyword ?? o.label).toLowerCase().includes(q)
  )
})

function toggle() {
  open.value = !open.value
  if (open.value) {
    keyword.value = ''
    nextTick(() => searchInput.value?.focus())
  }
}

function select(option) {
  emit('update:modelValue', option.value)
  open.value = false
}

function onDocClick(e) {
  if (root.value && !root.value.contains(e.target)) open.value = false
}

onMounted(() => document.addEventListener('click', onDocClick))
onBeforeUnmount(() => document.removeEventListener('click', onDocClick))
</script>

<template>
  <div ref="root" class="relative">
    <button
      type="button"
      class="flex h-9 w-full items-center justify-between rounded-lg border bg-white px-2 text-left text-sm outline-none transition"
      :class="open ? 'border-brand-400' : 'border-brand-100'"
      @click="toggle"
    >
      <span :class="selected ? 'text-brand-900' : 'text-brand-800/40'" class="truncate">{{ display }}</span>
      <van-icon name="arrow-down" class="ml-1 shrink-0 text-brand-800/50" :class="open ? 'rotate-180' : ''" />
    </button>

    <div v-if="open" class="absolute z-30 mt-1 w-full overflow-hidden rounded-lg border border-brand-100 bg-white shadow-lg">
      <div class="border-b border-brand-50 p-2">
        <input
          ref="searchInput"
          v-model="keyword"
          type="text"
          :placeholder="searchPlaceholder"
          class="h-8 w-full rounded-md border border-brand-100 bg-brand-50/30 px-2 text-sm outline-none focus:border-brand-400"
        />
      </div>
      <div class="max-h-60 overflow-y-auto py-1">
        <button
          v-for="option in filtered"
          :key="option.value"
          type="button"
          class="flex w-full items-center justify-between px-3 py-2 text-left text-sm transition hover:bg-brand-50"
          :class="String(option.value) === String(modelValue) ? 'bg-brand-50 font-medium text-brand-700' : 'text-brand-800'"
          @click="select(option)"
        >
          <span class="truncate">{{ option.label }}</span>
          <van-icon v-if="String(option.value) === String(modelValue)" name="success" class="shrink-0 text-brand-600" />
        </button>
        <div v-if="!filtered.length" class="px-3 py-4 text-center text-xs text-brand-800/50">没有匹配的选项</div>
      </div>
    </div>
  </div>
</template>
