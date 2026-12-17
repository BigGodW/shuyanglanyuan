<script setup>
import { showToast, showConfirmDialog, showDialog } from 'vant'

definePageMeta({ layout: 'admin', middleware: 'admin-auth' })

useHead({ title: '素材库 · 蜀杨兰园后台' })

const requestFetch = useRequestFetch()

const prefix = ref('uploads/')
const page = ref(1)
const PAGE_SIZE = 20

const { data, refresh, pending } = await useAsyncData(
  'admin-media',
  () =>
    requestFetch('/api/admin/media', {
      query: { prefix: prefix.value, page: page.value, pageSize: PAGE_SIZE }
    }),
  { watch: [prefix, page] }
)

watch(prefix, () => {
  page.value = 1
})

const folderDialog = ref(false)
const folderName = ref('')
const creating = ref(false)
const testing = ref(false)
const deleting = ref(false)
const deletingFile = ref('')

const editorOpen = ref(false)
const editorFile = ref(null)
const uploadFiles = ref([])
const uploading = ref(false)

const previewOpen = ref(false)
const previewIndex = ref(0)

const renameDialog = ref(false)
const renameType = ref('folder')
const renameTarget = ref(null)
const renameName = ref('')
const renaming = ref(false)

const files = computed(() => data.value?.files || [])
const folders = computed(() => data.value?.folders || [])
const imageUrls = computed(() => files.value.filter((item) => item.isImage).map((item) => item.url))
const total = computed(() => data.value?.total || 0)
const totalPages = computed(() => data.value?.totalPages || 1)

const crumbs = computed(() => {
  const current = data.value?.prefix || prefix.value
  const segments = current.split('/').filter(Boolean)
  const list = [{ label: '素材库', prefix: 'uploads/' }]

  let acc = 'uploads/'
  for (const segment of segments.slice(1)) {
    acc += `${segment}/`
    list.push({ label: segment, prefix: acc })
  }
  return list
})

function formatSize(bytes) {
  if (!bytes) return '0 B'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`
}

function enterFolder(item) {
  prefix.value = item.prefix
}

function goPrefix(target) {
  prefix.value = target
}

function goParent() {
  if (data.value?.parent) prefix.value = data.value.parent
}

function goPage(target) {
  page.value = Math.min(totalPages.value, Math.max(1, target))
}

function openRenameFolder(folder) {
  renameType.value = 'folder'
  renameTarget.value = folder
  renameName.value = folder.name || ''
  renameDialog.value = true
}

function openRenameFile(file) {
  renameType.value = 'file'
  renameTarget.value = file
  // 文件名输入框只填主名，重命名接口会保留原扩展名
  renameName.value = String(file.name || '').replace(/\.[^.]+$/, '')
  renameDialog.value = true
}

async function submitRename() {
  const name = renameName.value.trim()
  const target = renameTarget.value
  if (!target || !name) {
    showToast('请输入新名称')
    return false
  }

  renaming.value = true
  try {
    if (renameType.value === 'folder') {
      await $fetch('/api/admin/media/folder', {
        method: 'PATCH',
        body: { prefix: target.prefix, name }
      })
      showToast({ type: 'success', message: '文件夹已重命名' })
    } else {
      const result = await $fetch('/api/admin/media', {
        method: 'PATCH',
        body: { key: target.key, name }
      })
      showToast({
        type: 'success',
        message: result?.references ? `已重命名，同步更新 ${result.references} 处引用` : '文件已重命名'
      })
    }
    renameDialog.value = false
    await refresh()
  } catch (error) {
    showToast({ type: 'fail', message: error?.data?.message || '重命名失败' })
  } finally {
    renaming.value = false
  }
}

async function createFolder() {
  const name = folderName.value.trim()
  if (!name) {
    showToast('请输入文件夹名称')
    return false
  }

  creating.value = true
  try {
    await $fetch('/api/admin/media/folder', {
      method: 'POST',
      body: { prefix: data.value?.prefix || prefix.value, name }
    })
    showToast({ type: 'success', message: '文件夹已创建（同步到七牛云）' })
    folderName.value = ''
    await refresh()
  } catch (error) {
    showToast({ type: 'fail', message: error?.data?.message || '创建失败' })
  } finally {
    creating.value = false
  }
}

async function deleteFolder(folder) {
  try {
    await showConfirmDialog({
      title: '删除文件夹',
      message: `确定删除「${folder.name}」吗？该目录及其所有子目录、文件将从七牛云永久删除，无法恢复。`,
      confirmButtonText: '永久删除',
      confirmButtonColor: '#ee0a24'
    })
  } catch {
    return
  }

  deleting.value = true
  try {
    const res = await $fetch('/api/admin/media/folder', {
      method: 'DELETE',
      body: { prefix: folder.prefix }
    })
    showToast({
      type: 'success',
      message: `已删除（同步删除七牛对象 ${res.deleted} 个）`
    })
    await refresh()
  } catch (error) {
    showToast({ type: 'fail', message: error?.data?.message || '删除失败' })
  } finally {
    deleting.value = false
  }
}

async function deleteFile(file) {
  try {
    await showConfirmDialog({
      title: '删除文件',
      message: `确定删除「${file.name}」吗？将从七牛云永久删除，无法恢复。`,
      confirmButtonText: '永久删除',
      confirmButtonColor: '#ee0a24'
    })
  } catch {
    return
  }

  deletingFile.value = file.key
  try {
    await $fetch('/api/admin/media', {
      method: 'DELETE',
      body: { key: file.key }
    })
    showToast({ type: 'success', message: '已删除' })
    await refresh()
  } catch (error) {
    const refs = error?.data?.references
    if (Array.isArray(refs) && refs.length) {
      await showDialog({
        title: '无法删除',
        message: `该文件被 ${refs.length} 处引用，请先解除引用：${refs.map((r) => r.label).join('；')}`
      })
    } else {
      showToast({ type: 'fail', message: error?.data?.message || '删除失败' })
    }
  } finally {
    deletingFile.value = ''
  }
}

function pickFile(item) {
  if (!item?.file) return
  if (!item.file.type.startsWith('image/')) {
    showToast('目前仅支持图片')
    uploadFiles.value = []
    return
  }
  editorFile.value = item.file
  uploadFiles.value = []
  editorOpen.value = true
}

async function uploadCompressed(payload) {
  uploading.value = true
  try {
    const baseName = String(editorFile.value?.name || 'image').replace(/\.[^.]+$/, '').slice(0, 40)
    const filename = `${baseName}-${Date.now()}.${payload.ext}`

    const ticket = await $fetch('/api/admin/upload-token', {
      query: { filename, dir: data.value?.prefix || prefix.value }
    })

    const formData = new FormData()
    formData.append('token', ticket.token)
    formData.append('key', ticket.key)
    formData.append('file', new File([payload.blob], filename, { type: payload.blob.type }))

    const res = await fetch(ticket.uploadUrl, { method: 'POST', body: formData })
    const result = await res.json()
    if (!res.ok) throw new Error(result?.error || `上传失败（${res.status}）`)

    await $fetch('/api/admin/media', {
      method: 'POST',
      body: {
        key: ticket.key,
        name: filename,
        size: payload.blob.size,
        mime: payload.blob.type
      }
    })

    showToast({
      type: 'success',
      message: `已上传 ${payload.width}×${payload.height} · ${formatSize(payload.blob.size)}`
    })
    await refresh()
  } catch (error) {
    showToast({ type: 'fail', message: error?.data?.message || error?.message || '上传失败' })
  } finally {
    uploading.value = false
    editorFile.value = null
  }
}

function openPreview(file, index) {
  if (!file.isImage) {
    window.open(file.url, '_blank', 'noopener')
    return
  }
  const position = imageUrls.value.indexOf(file.url)
  previewIndex.value = position >= 0 ? position : index
  previewOpen.value = true
}

async function testQiniu() {
  testing.value = true
  try {
    const res = await $fetch('/api/admin/upload-test', { method: 'POST' })
    showToast({ type: 'success', message: `七牛连通正常（${res.bucket}）` })
  } catch (error) {
    showToast({ type: 'fail', message: error?.data?.message || '七牛检测失败' })
  } finally {
    testing.value = false
  }
}
</script>

<template>
  <div class="space-y-5">
    <header class="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 class="text-xl font-semibold md:text-2xl">素材库</h1>
        <p class="mt-1 text-xs text-brand-800/55">
          目录与七牛云空间一一对应；列表用缩略图，点击可查看原图
        </p>
      </div>
      <div class="flex gap-2">
        <van-button size="small" :loading="testing" plain @click="testQiniu">七牛连通检测</van-button>
        <van-button size="small" plain @click="refresh()">刷新</van-button>
      </div>
    </header>

    <section class="rounded-xl border border-brand-100 bg-white p-3 md:p-4">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="flex min-w-0 flex-wrap items-center gap-1 text-xs">
          <template v-for="(crumb, index) in crumbs" :key="crumb.prefix">
            <span v-if="index" class="text-brand-800/25">/</span>
            <button
              type="button"
              class="rounded px-1.5 py-0.5 transition"
              :class="index === crumbs.length - 1 ? 'font-medium text-brand-800' : 'text-brand-800/55 hover:bg-brand-50'"
              @click="goPrefix(crumb.prefix)"
            >
              {{ crumb.label }}
            </button>
          </template>
        </div>

        <div class="flex items-center gap-2">
          <van-button v-if="data?.parent" size="mini" plain icon="arrow-left" @click="goParent">
            上一级
          </van-button>
          <van-button size="mini" type="primary" plain icon="plus" @click="folderDialog = true">
            新建文件夹
          </van-button>
        </div>
      </div>
    </section>

    <section class="rounded-xl border border-brand-100 bg-white p-4 md:p-5">
      <div class="flex flex-col items-start gap-4 md:flex-row md:items-center">
        <van-uploader
          v-model:file-list="uploadFiles"
          :after-read="pickFile"
          :max-count="1"
          accept="image/*"
          :disabled="uploading"
          reupload
        >
          <div
            class="flex h-24 w-24 flex-col items-center justify-center rounded-xl border border-dashed border-brand-300 text-brand-500 transition hover:border-brand-500"
          >
            <van-icon name="photograph" size="22" />
            <span class="mt-1 text-[11px]">上传图片</span>
          </div>
        </van-uploader>
        <div class="text-xs leading-relaxed text-brand-800/55">
          <p>上传前可裁剪、旋转并压缩（WebP/JPEG，最长边可选）后再直传七牛。</p>
          <p>当前目录：<span class="text-brand-700">{{ data?.prefix || prefix }}</span></p>
          <p v-if="uploading" class="text-brand-600">正在上传压缩后的图片…</p>
        </div>
      </div>
    </section>

    <section class="rounded-xl border border-brand-100 bg-white">
      <div class="flex items-center justify-between border-b border-brand-50 px-4 py-3">
        <h2 class="text-sm font-medium">
          文件夹 <span class="text-brand-800/40">（{{ folders.length }}）</span>
        </h2>
        <van-loading v-if="pending" size="16" />
      </div>

      <div v-if="folders.length" class="grid grid-cols-1 gap-2 p-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
        <div
          v-for="folder in folders"
          :key="folder.prefix"
          class="flex items-center gap-1 rounded-lg border border-brand-100 bg-brand-50/30 py-2 pl-3 pr-1.5 transition hover:border-brand-300"
        >
          <button
            type="button"
            class="flex min-w-0 flex-1 items-center gap-2 text-left"
            @click="enterFolder(folder)"
          >
            <van-icon name="sign" size="20" class="shrink-0 text-gold-500" />
            <span class="min-w-0 flex-1 truncate text-xs text-brand-800/80">{{ folder.name }}</span>
          </button>
          <div class="flex shrink-0 items-center gap-0.5">
            <button
              type="button"
              class="flex h-7 w-7 items-center justify-center rounded-md text-brand-400 transition hover:bg-white hover:text-brand-700"
              :aria-label="`重命名文件夹 ${folder.name}`"
              :disabled="renaming || deleting"
              @click.stop="openRenameFolder(folder)"
            >
              <van-icon name="edit" size="14" />
            </button>
            <button
              type="button"
              class="flex h-7 w-7 items-center justify-center rounded-md text-brand-400 transition hover:bg-red-50 hover:text-red-500"
              :aria-label="`删除文件夹 ${folder.name}`"
              :disabled="deleting"
              @click.stop="deleteFolder(folder)"
            >
              <van-icon name="cross" size="14" />
            </button>
          </div>
        </div>
      </div>
      <p v-else class="px-4 py-5 text-xs text-brand-800/40">当前目录下还没有子文件夹</p>
    </section>

    <section class="rounded-xl border border-brand-100 bg-white">
      <div class="flex items-center justify-between border-b border-brand-50 px-4 py-3">
        <h2 class="text-sm font-medium">
          文件 <span class="text-brand-800/40">（{{ total }}）</span>
        </h2>
      </div>

      <div v-if="files.length" class="grid grid-cols-2 gap-3 p-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
        <div
          v-for="(file, index) in files"
          :key="file.key"
          class="group relative overflow-hidden rounded-lg border border-brand-100 text-left transition hover:border-brand-300"
        >
          <button type="button" class="block w-full text-left" @click="openPreview(file, index)">
            <div class="flex aspect-square items-center justify-center bg-brand-50/50">
              <img
                v-if="file.isImage"
                :src="file.thumb"
                :alt="file.name"
                loading="lazy"
                class="h-full w-full object-cover"
              />
              <van-icon v-else name="description" size="26" class="text-brand-300" />
            </div>
            <div class="px-2 py-1.5">
              <p class="truncate text-[11px] text-brand-800/75">{{ file.name }}</p>
              <p class="text-[10px] text-brand-800/40">{{ formatSize(file.size) }}</p>
            </div>
          </button>
          <div
            class="absolute right-1 top-1 flex items-center gap-0.5 rounded-lg bg-white/85 p-0.5 shadow-sm backdrop-blur transition sm:opacity-0 sm:group-hover:opacity-100"
            :class="{ 'sm:opacity-100': deletingFile === file.key }"
          >
            <button
              type="button"
              class="flex h-6 w-6 items-center justify-center rounded-md text-brand-500 transition hover:bg-brand-50 hover:text-brand-700"
              :aria-label="`重命名文件 ${file.name}`"
              :disabled="renaming || !!deletingFile"
              @click.stop="openRenameFile(file)"
            >
              <van-icon name="edit" size="13" />
            </button>
            <button
              type="button"
              class="flex h-6 w-6 items-center justify-center rounded-md text-brand-500 transition hover:bg-red-50 hover:text-red-500"
              :aria-label="`删除文件 ${file.name}`"
              :disabled="!!deletingFile"
              @click.stop="deleteFile(file)"
            >
              <van-icon name="cross" size="13" />
            </button>
          </div>
        </div>
      </div>
      <van-empty v-else description="当前目录暂无文件" />

      <div
        v-if="totalPages > 1"
        class="flex flex-wrap items-center justify-center gap-3 border-t border-brand-50 px-4 py-3"
      >
        <van-button size="mini" plain :disabled="page <= 1" @click="goPage(page - 1)">上一页</van-button>
        <span class="text-xs text-brand-800/60">{{ page }} / {{ totalPages }} · 共 {{ total }} 个文件</span>
        <van-button size="mini" plain :disabled="page >= totalPages" @click="goPage(page + 1)">下一页</van-button>
      </div>
    </section>

    <!-- 新建文件夹 -->
    <van-dialog
      v-model:show="folderDialog"
      title="新建文件夹"
      show-cancel-button
      @confirm="createFolder"
    >
      <div class="p-4">
        <van-field v-model="folderName" placeholder="例如：兰展 2026" maxlength="40" />
        <p class="mt-2 text-[11px] text-brand-800/45">
          将在七牛空间创建 {{ data?.prefix || 'uploads/' }}&lt;名称&gt;/ 目录
        </p>
        <p v-if="creating" class="mt-1 text-[11px] text-brand-600">创建中…</p>
      </div>
    </van-dialog>

    <!-- 重命名 -->
    <van-dialog
      v-model:show="renameDialog"
      :title="renameType === 'folder' ? '重命名文件夹' : '重命名文件'"
      show-cancel-button
      @confirm="submitRename"
    >
      <div class="p-4">
        <van-field
          v-model="renameName"
          :placeholder="renameType === 'folder' ? '请输入新的文件夹名称' : '请输入新的文件名（无需扩展名）'"
          :maxlength="renameType === 'folder' ? 40 : 100"
        />
        <p class="mt-2 text-[11px] leading-relaxed text-brand-800/45">
          {{
            renameType === 'folder'
              ? '将移动该目录下所有对象到新目录；被引用的文件会阻止重命名。'
              : '文件扩展名保持不变；引用了该文件的文章/品种会自动更新链接。'
          }}
        </p>
      </div>
    </van-dialog>

    <!-- 裁剪压缩 -->
    <ImageCropDialog
      v-model="editorOpen"
      :file="editorFile"
      :folder="data?.prefix || prefix"
      @confirm="uploadCompressed"
    />

    <!-- 原图预览 -->
    <van-image-preview
      v-model:show="previewOpen"
      :images="imageUrls"
      :start-position="previewIndex"
      teleport="body"
      closeable=true
    />
  </div>
</template>
