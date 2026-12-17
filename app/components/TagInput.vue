<script setup>
import { showToast } from 'vant'

/**
 * 标签选择器：v-model 为选中的标签 id 数组（字符串）。
 * 拉取后台标签列表渲染可选项，支持输入新建标签，已选标签可移除。
 */
const props = defineProps({
  modelValue: { type: Array, default: () => [] }
})
const emit = defineEmits(['update:modelValue'])

const tags = ref([])
const loading = ref(false)
const input = ref('')
const creating = ref(false)

const selected = computed(() => props.modelValue || [])

async function load() {
  loading.value = true
  try {
    const r = await $fetch('/api/admin/news/tags')
    tags.value = r?.tags || []
  } catch (e) {
    showToast({ type: 'fail', message: e?.data?.message || '加载标签失败' })
  } finally {
    loading.value = false
  }
}
onMounted(load)

function toggle(id) {
  const arr = [...selected.value]
  const i = arr.indexOf(id)
  if (i >= 0) arr.splice(i, 1)
  else arr.push(id)
  emit('update:modelValue', arr)
}

async function create() {
  const name = input.value.trim()
  if (!name) return
  creating.value = true
  try {
    const r = await $fetch('/api/admin/news/tags', { method: 'POST', body: { name } })
    const t = r?.tag
    if (t) {
      if (!tags.value.some((x) => x.id === t.id)) tags.value.push(t)
      if (!selected.value.includes(t.id)) {
        emit('update:modelValue', [...selected.value, t.id])
      }
      input.value = ''
    }
  } catch (e) {
    showToast({ type: 'fail', message: e?.data?.message || '创建标签失败' })
  } finally {
    creating.value = false
  }
}
</script>

<template>
  <div class="rounded-xl border border-brand-100 bg-white p-3">
    <div class="mb-2 flex items-center justify-between">
      <span class="text-xs font-medium text-brand-800/70">标签</span>
      <span class="text-[11px] text-brand-800/40">已选 {{ selected.length }} 个</span>
    </div>

    <!-- 已选 -->
    <div v-if="selected.length" class="mb-2 flex flex-wrap gap-1.5">
      <van-tag
        v-for="id in selected"
        :key="id"
        class="cursor-pointer"
        closeable
        type="primary"
        @close="toggle(id)"
      >
        {{ tags.find((t) => t.id === id)?.name || '标签' }}
      </van-tag>
    </div>

    <!-- 可选 -->
    <div class="flex flex-wrap gap-1.5">
      <van-tag
        v-for="t in tags"
        :key="t.id"
        class="cursor-pointer"
        :type="selected.includes(t.id) ? 'primary' : 'default'"
        :plain="!selected.includes(t.id)"
        @click="toggle(t.id)"
      >
        {{ t.name }}
      </van-tag>
    </div>

    <!-- 新建 -->
    <div class="mt-3 flex items-center gap-2">
      <input
        v-model="input"
        type="text"
        maxlength="20"
        placeholder="输入新标签名，回车创建"
        class="h-8 flex-1 rounded-lg border border-brand-100 bg-brand-50/30 px-3 text-sm outline-none focus:border-brand-400"
        @keyup.enter="create"
      />
      <van-button size="small" type="primary" plain :loading="creating" @click="create">
        新建
      </van-button>
    </div>
  </div>
</template>
