<script setup>
import { showToast } from 'vant'

/**
 * 兰花编辑表单：props.orchidId 为空则新建，否则加载并回填。
 * 聚合分类 / 类型下拉、价格与库存、多图画廊（MediaPickerDialog）、RichTextEditor。
 */
const props = defineProps({
  orchidId: { type: String, default: '' }
})
const router = useRouter()
const requestFetch = useRequestFetch()

const form = reactive({
  name: '',
  summary: '',
  content: '',
  category_id: '',
  type_id: '',
  price: '',
  price_text: '',
  stock: 0,
  images: [],
  status: 'draft'
})
const saving = ref(false)
const imagePicker = ref(false)

// 加载已有品种（编辑模式）
const { data: loaded, pending } = await useAsyncData(
  () => `orchid-form-${props.orchidId || 'new'}`,
  () => (props.orchidId ? requestFetch(`/api/admin/orchids/${props.orchidId}`) : Promise.resolve(null))
)

watch(
  loaded,
  (v) => {
    const o = v?.orchid
    if (!o) return
    Object.assign(form, {
      name: o.name || '',
      summary: o.summary || '',
      content: o.content || '',
      category_id: o.category?.id || '',
      type_id: o.type?.id || '',
      price: o.price == null ? '' : o.price,
      price_text: o.price_text || '',
      stock: o.stock ?? 0,
      images: o.images || [],
      status: o.status || 'draft'
    })
  },
  { immediate: true }
)

// 分类 / 类型下拉
const { data: catData } = await useAsyncData('orchid-form-cats', () =>
  requestFetch('/api/admin/orchids/categories')
)
const { data: typeData } = await useAsyncData('orchid-form-types', () =>
  requestFetch('/api/admin/orchids/types')
)
const categories = computed(() => catData.value?.categories || [])
const types = computed(() => typeData.value?.types || [])

function pickImage(img) {
  if (!form.images.includes(img.url)) form.images.push(img.url)
  imagePicker.value = false
}
function removeImage(index) {
  form.images.splice(index, 1)
}
function moveImage(index, delta) {
  const target = index + delta
  if (target < 0 || target >= form.images.length) return
  const arr = form.images.slice()
  ;[arr[index], arr[target]] = [arr[target], arr[index]]
  form.images = arr
}

async function submit(asStatus) {
  if (!form.name.trim()) {
    showToast('请填写品种名称')
    return
  }
  saving.value = true
  try {
    const body = {
      name: form.name.trim(),
      summary: form.summary,
      content: form.content,
      category_id: form.category_id || null,
      type_id: form.type_id || null,
      price: form.price === '' ? null : Number(form.price),
      price_text: form.price_text,
      stock: Number(form.stock) || 0,
      images: form.images,
      cover: form.images[0] || '',
      status: asStatus
    }
    const isEdit = !!props.orchidId
    await $fetch(isEdit ? `/api/admin/orchids/${props.orchidId}` : '/api/admin/orchids', {
      method: isEdit ? 'PATCH' : 'POST',
      body
    })
    showToast({ type: 'success', message: asStatus === 'published' ? '已发布' : '草稿已保存' })
    router.push('/admin/orchids')
  } catch (e) {
    showToast({ type: 'fail', message: e?.data?.message || '保存失败' })
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div class="mx-auto max-w-3xl">
    <div class="mb-5 flex items-center justify-between">
      <h1 class="text-lg font-semibold text-brand-900">{{ orchidId ? '编辑兰花品种' : '新建兰花品种' }}</h1>
      <NuxtLink to="/admin/orchids" class="text-xs text-brand-600 hover:underline">返回列表</NuxtLink>
    </div>

    <van-loading v-if="pending" class="py-10" vertical>加载中…</van-loading>

    <div v-else class="space-y-4">
      <!-- 名称 -->
      <div>
        <label class="mb-1 block text-xs font-medium text-brand-800/70">品种名称 <span class="text-red-500">*</span></label>
        <input
          v-model="form.name"
          type="text"
          maxlength="60"
          placeholder="如：宋梅、大一品"
          class="h-10 w-full rounded-lg border border-brand-100 bg-white px-3 text-sm outline-none focus:border-brand-400"
        />
      </div>

      <!-- 分类 / 类型 -->
      <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <label class="mb-1 block text-xs font-medium text-brand-800/70">分类（兰种）</label>
          <select
            v-model="form.category_id"
            class="h-10 w-full rounded-lg border border-brand-100 bg-white px-3 text-sm outline-none focus:border-brand-400"
          >
            <option value="">未分类</option>
            <option v-for="c in categories" :key="c.id" :value="c.id">{{ c.name }}</option>
          </select>
        </div>
        <div>
          <label class="mb-1 block text-xs font-medium text-brand-800/70">类型（花型）</label>
          <select
            v-model="form.type_id"
            class="h-10 w-full rounded-lg border border-brand-100 bg-white px-3 text-sm outline-none focus:border-brand-400"
          >
            <option value="">未设置</option>
            <option v-for="t in types" :key="t.id" :value="t.id">{{ t.name }}</option>
          </select>
        </div>
      </div>

      <!-- 价格 / 库存 -->
      <div class="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div>
          <label class="mb-1 block text-xs font-medium text-brand-800/70">价格（元）</label>
          <input
            v-model="form.price"
            type="number"
            min="0"
            step="0.01"
            placeholder="留空表示面议"
            class="h-10 w-full rounded-lg border border-brand-100 bg-white px-3 text-sm outline-none focus:border-brand-400"
          />
        </div>
        <div>
          <label class="mb-1 block text-xs font-medium text-brand-800/70">价格说明</label>
          <input
            v-model="form.price_text"
            type="text"
            maxlength="40"
            placeholder="如：价格面议 / 会员价"
            class="h-10 w-full rounded-lg border border-brand-100 bg-white px-3 text-sm outline-none focus:border-brand-400"
          />
        </div>
        <div>
          <label class="mb-1 block text-xs font-medium text-brand-800/70">库存（盆）</label>
          <input
            v-model.number="form.stock"
            type="number"
            min="0"
            step="1"
            class="h-10 w-full rounded-lg border border-brand-100 bg-white px-3 text-sm outline-none focus:border-brand-400"
          />
        </div>
      </div>

      <!-- 简介 -->
      <div>
        <label class="mb-1 block text-xs font-medium text-brand-800/70">简介</label>
        <textarea
          v-model="form.summary"
          rows="2"
          maxlength="200"
          placeholder="一句话简介，列表展示用"
          class="w-full resize-none rounded-lg border border-brand-100 bg-white px-3 py-2 text-sm outline-none focus:border-brand-400"
        />
      </div>

      <!-- 多图画廊 -->
      <div>
        <label class="mb-1 block text-xs font-medium text-brand-800/70">
          图片画廊 <span class="text-brand-800/40">（第一张为封面，最多 12 张）</span>
        </label>
        <div class="flex flex-wrap gap-3">
          <div
            v-for="(img, i) in form.images"
            :key="`${img}-${i}`"
            class="group relative h-24 w-24 overflow-hidden rounded-lg border border-brand-100 bg-brand-50"
          >
            <img :src="img" :alt="`图 ${i + 1}`" class="h-full w-full object-cover" />
            <span v-if="i === 0" class="absolute left-1 top-1 rounded bg-brand-900/60 px-1 text-[10px] text-white">封面</span>
            <div class="absolute inset-x-0 bottom-0 flex justify-center gap-1 bg-black/45 py-1 opacity-0 transition group-hover:opacity-100">
              <button type="button" class="text-white disabled:opacity-30" :disabled="i === 0" title="前移" @click="moveImage(i, -1)">
                <van-icon name="arrow-left" size="12" />
              </button>
              <button type="button" class="text-white" title="移除" @click="removeImage(i)">
                <van-icon name="cross" size="12" />
              </button>
              <button type="button" class="text-white disabled:opacity-30" :disabled="i === form.images.length - 1" title="后移" @click="moveImage(i, 1)">
                <van-icon name="arrow" size="12" />
              </button>
            </div>
          </div>
          <button
            v-if="form.images.length < 12"
            type="button"
            class="flex h-24 w-24 flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-brand-200 bg-white text-brand-400 hover:border-brand-400 hover:text-brand-600"
            @click="imagePicker = true"
          >
            <van-icon name="plus" size="20" />
            <span class="text-xs">添加图片</span>
          </button>
        </div>
      </div>

      <!-- 正文 -->
      <div>
        <label class="mb-1 block text-xs font-medium text-brand-800/70">品种详情</label>
        <RichTextEditor v-model="form.content" placeholder="在此输入品种详情，可插入图片…" />
      </div>

      <!-- 操作 -->
      <div class="flex items-center justify-end gap-2 border-t border-brand-100 pt-4">
        <van-button plain @click="router.push('/admin/orchids')">取消</van-button>
        <van-button :loading="saving" @click="submit('draft')">保存草稿</van-button>
        <van-button type="primary" :loading="saving" @click="submit('published')">
          {{ orchidId ? '保存并发布' : '发布' }}
        </van-button>
      </div>
    </div>

    <MediaPickerDialog v-model:show="imagePicker" initial-prefix="uploads/orchids/" @select="pickImage" />
  </div>
</template>
