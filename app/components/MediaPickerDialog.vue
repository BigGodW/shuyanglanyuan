<script setup>
import { showToast } from 'vant'

/**
 * 素材选择弹层：浏览素材库（文件夹 + 图片），可选已有图或上传新图。
 * 选中后 emit('select', { key, url, thumb, name })。
 * 上传复用 ImageCropDialog（本地裁剪压缩）→ 七牛直传 → 登记 sym_media。
 */
const props = defineProps({
  modelValue: { type: Boolean, default: false },
  initialPrefix: { type: String, default: 'uploads/news/' }
})
const emit = defineEmits(['update:modelValue', 'select'])

const show = computed({
  get: () => props.modelValue,
  set: (v) => emit('update:modelValue', v)
})

const prefix = ref(props.initialPrefix)
const data = ref(null)
const pending = ref(false)
const fileInput = ref(null)

const cropOpen = ref(false)
const cropFile = ref(null)
const uploading = ref(false)

const folders = computed(() => data.value?.folders || [])
const files = computed(() => data.value?.files || [])

const crumbs = computed(() => {
  const current = data.value?.prefix || prefix.value
  const segments = current.split('/').filter(Boolean)
  const list = [{ label: '素材库', prefix: 'uploads/' }]
  let acc = 'uploads/'
  for (const seg of segments.slice(1)) {
    acc += `${seg}/`
    list.push({ label: seg, prefix: acc })
  }
  return list
})

async function load() {
  pending.value = true
  try {
    data.value = await $fetch('/api/admin/media', { query: { prefix: prefix.value } })
  } catch (e) {
    showToast({ type: 'fail', message: e?.data?.message || '加载素材失败' })
  } finally {
    pending.value = false
  }
}

watch(
  () => props.modelValue,
  (v) => {
    if (v) {
      prefix.value = props.initialPrefix
      load()
    }
  }
)

function goPrefix(target) {
  prefix.value = target
  load()
}

function pickFile(f) {
  emit('select', { key: f.key, url: f.url, thumb: f.thumb, name: f.name })
  show.value = false
}

function triggerUpload() {
  fileInput.value?.click()
}

function onFileChange(e) {
  const f = e.target.files?.[0]
  e.target.value = ''
  if (!f) return
  if (!f.type.startsWith('image/')) {
    showToast('目前仅支持图片')
    return
  }
  cropFile.value = f
  cropOpen.value = true
}

async function onCropConfirm(payload) {
  uploading.value = true
  try {
    const baseName = String(cropFile.value?.name || 'image')
      .replace(/\.[^.]+$/, '')
      .slice(0, 40)
    const filename = `${baseName}-${Date.now()}.${payload.ext}`

    const ticket = await $fetch('/api/admin/upload-token', {
      query: { filename, dir: prefix.value }
    })

    const fd = new FormData()
    fd.append('token', ticket.token)
    fd.append('key', ticket.key)
    fd.append('file', new File([payload.blob], filename, { type: payload.blob.type }))

    const res = await fetch(ticket.uploadUrl, { method: 'POST', body: fd })
    const result = await res.json()
    if (!res.ok) throw new Error(result?.error || `上传失败（${res.status}）`)

    await $fetch('/api/admin/media', {
      method: 'POST',
      body: { key: ticket.key, name: filename, size: payload.blob.size, mime: payload.blob.type }
    })

    showToast({ type: 'success', message: '上传成功' })
    await load()
    const fresh = (data.value?.files || []).find((x) => x.key === ticket.key)
    if (fresh) pickFile(fresh)
  } catch (e) {
    showToast({ type: 'fail', message: e?.data?.message || e?.message || '上传失败' })
  } finally {
    uploading.value = false
    cropFile.value = null
  }
}
</script>

<template>
  <van-popup
    v-model:show="show"
    position="bottom"
    teleport="body"
    class="h-[85vh] rounded-t-2xl bg-brand-50/40 md:h-[80vh]"
    :style="{ maxHeight: '85vh' }"
  >
    <div class="flex h-full flex-col">
      <!-- 顶栏 -->
      <div class="flex items-center justify-between border-b border-brand-100 bg-white px-4 py-3">
        <div class="flex items-center gap-2 text-sm">
          <van-icon name="description" class="text-brand-600" />
          <span class="font-medium">选择图片</span>
        </div>
        <van-icon name="cross" class="cursor-pointer text-brand-400" @click="show = false" />
      </div>

      <!-- 面包屑 + 上传 -->
      <div class="flex items-center justify-between gap-2 bg-white px-4 py-2 text-xs">
        <div class="flex flex-wrap items-center gap-1 text-brand-800/60">
          <template v-for="(c, i) in crumbs" :key="c.prefix">
            <button
              v-if="i < crumbs.length - 1"
              type="button"
              class="rounded px-1 py-0.5 hover:bg-brand-50"
              @click="goPrefix(c.prefix)"
            >
              {{ c.label }}
            </button>
            <span v-else class="font-medium text-brand-800">{{ c.label }}</span>
            <span v-if="i < crumbs.length - 1" class="text-brand-300">/</span>
          </template>
        </div>
        <button
          type="button"
          class="flex items-center gap-1 rounded-full bg-brand-600 px-3 py-1 text-xs text-cream"
          :disabled="uploading"
          @click="triggerUpload"
        >
          <van-icon name="photograph" size="14" />
          {{ uploading ? '上传中…' : '上传图片' }}
        </button>
        <input ref="fileInput" type="file" accept="image/*" class="hidden" @change="onFileChange" />
      </div>

      <!-- 内容区 -->
      <div class="flex-1 overflow-y-auto px-3 py-3">
        <van-loading v-if="pending" class="py-10" vertical>加载中…</van-loading>

        <template v-else>
          <!-- 文件夹 -->
          <div v-if="folders.length" class="mb-3 grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6">
            <button
              v-for="f in folders"
              :key="f.prefix"
              type="button"
              class="flex flex-col items-center gap-1 rounded-lg border border-brand-100 bg-white p-3 text-center transition hover:border-brand-300"
              @click="goPrefix(f.prefix)"
            >
              <van-icon name="folder-o" size="26" class="text-gold-500" />
              <span class="w-full truncate text-xs text-brand-800/80">{{ f.name }}</span>
            </button>
          </div>

          <!-- 图片 -->
          <div v-if="files.length" class="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6">
            <button
              v-for="f in files"
              :key="f.key"
              type="button"
              class="group relative aspect-square overflow-hidden rounded-lg border border-brand-100 bg-white"
              @click="pickFile(f)"
            >
              <img
                v-if="f.isImage"
                :src="f.thumb || f.url"
                :alt="f.name"
                class="h-full w-full object-cover transition group-hover:scale-105"
                loading="lazy"
              />
              <div v-else class="flex h-full items-center justify-center text-brand-300">
                <van-icon name="photo-o" size="22" />
              </div>
            </button>
          </div>

          <van-empty v-if="!folders.length && !files.length" description="该目录暂无图片" />
        </template>
      </div>
    </div>

    <ImageCropDialog
      v-model="cropOpen"
      :file="cropFile"
      :folder="prefix"
      @confirm="onCropConfirm"
    />
  </van-popup>
</template>
