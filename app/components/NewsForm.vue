<script setup>
import { showToast } from 'vant'

/**
 * 资讯编辑表单：props.newsId 为空则新建，否则加载并回填。
 * 聚合分类下拉、TagInput、封面选择（MediaPickerDialog）、RichTextEditor、推荐与隐藏开关。
 */
const props = defineProps({
  newsId: { type: String, default: '' }
})
const router = useRouter()
const requestFetch = useRequestFetch()
const staffUser = useState('staffUser')

const form = reactive({
  title: '',
  summary: '',
  content: '',
  cover: '',
  category_id: '',
  tag_ids: [],
  status: 'draft',
  author: '',
  is_recommended: false,
  is_hidden: false
})
const saving = ref(false)
const coverPicker = ref(false)

// 加载已有文章（编辑模式）
const { data: loaded, pending } = await useAsyncData(
  () => `news-form-${props.newsId || 'new'}`,
  () => (props.newsId ? requestFetch(`/api/admin/news/${props.newsId}`) : Promise.resolve(null))
)

watch(
  loaded,
  (v) => {
    const n = v?.news
    if (!n) return
    Object.assign(form, {
      title: n.title || '',
      summary: n.summary || '',
      content: n.content || '',
      cover: n.cover || '',
      category_id: n.category?.id || '',
      tag_ids: (n.tags || []).map((t) => t.id),
      status: n.status || 'draft',
      author: n.author || '',
      is_recommended: Boolean(n.is_recommended),
      is_hidden: Boolean(n.is_hidden)
    })
  },
  { immediate: true }
)

// 分类下拉
const { data: catData } = await useAsyncData('news-form-cats', () =>
  requestFetch('/api/admin/news/categories')
)
const categories = computed(() => catData.value?.categories || [])

onMounted(() => {
  if (!props.newsId && !form.author) {
    form.author = staffUser.value?.nickname || staffUser.value?.username || ''
  }
})

function pickCover(img) {
  form.cover = img.url
  coverPicker.value = false
}
function clearCover() {
  form.cover = ''
}

async function submit(asStatus) {
  if (!form.title.trim()) {
    showToast('请填写标题')
    return
  }
  saving.value = true
  try {
    const body = {
      title: form.title.trim(),
      summary: form.summary,
      content: form.content,
      cover: form.cover,
      category_id: form.category_id || null,
      tag_ids: form.tag_ids,
      author: form.author,
      is_recommended: form.is_recommended,
      is_hidden: form.is_hidden,
      status: asStatus
    }
    const isEdit = !!props.newsId
    const r = await $fetch(isEdit ? `/api/admin/news/${props.newsId}` : '/api/admin/news', {
      method: isEdit ? 'PATCH' : 'POST',
      body
    })
    showToast({
      type: 'success',
      message: asStatus === 'published' ? '已发布' : '草稿已保存'
    })
    router.push('/admin/news')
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
      <h1 class="text-lg font-semibold text-brand-900">
        {{ newsId ? '编辑资讯' : '新建资讯' }}
      </h1>
      <NuxtLink to="/admin/news" class="text-xs text-brand-600 hover:underline">返回列表</NuxtLink>
    </div>

    <van-loading v-if="pending" class="py-10" vertical>加载中…</van-loading>

    <div v-else class="space-y-4">
      <!-- 标题 -->
      <div>
        <label class="mb-1 block text-xs font-medium text-brand-800/70">标题 <span class="text-red-500">*</span></label>
        <input
          v-model="form.title"
          type="text"
          maxlength="80"
          placeholder="请输入资讯标题"
          class="h-10 w-full rounded-lg border border-brand-100 bg-white px-3 text-sm outline-none focus:border-brand-400"
        />
      </div>

      <!-- 分类 + 作者 -->
      <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <label class="mb-1 block text-xs font-medium text-brand-800/70">分类</label>
          <select
            v-model="form.category_id"
            class="h-10 w-full rounded-lg border border-brand-100 bg-white px-3 text-sm outline-none focus:border-brand-400"
          >
            <option value="">未分类</option>
            <option v-for="c in categories" :key="c.id" :value="c.id">{{ c.name }}</option>
          </select>
        </div>
        <div>
          <label class="mb-1 block text-xs font-medium text-brand-800/70">作者</label>
          <input
            v-model="form.author"
            type="text"
            maxlength="30"
            placeholder="作者署名"
            class="h-10 w-full rounded-lg border border-brand-100 bg-white px-3 text-sm outline-none focus:border-brand-400"
          />
        </div>
      </div>

      <!-- 标签 -->
      <TagInput v-model="form.tag_ids" />

      <!-- 摘要 -->
      <div>
        <label class="mb-1 block text-xs font-medium text-brand-800/70">摘要</label>
        <textarea
          v-model="form.summary"
          rows="2"
          maxlength="200"
          placeholder="一句话摘要，列表展示用"
          class="w-full resize-none rounded-lg border border-brand-100 bg-white px-3 py-2 text-sm outline-none focus:border-brand-400"
        />
      </div>

      <!-- 封面 -->
      <div>
        <label class="mb-1 block text-xs font-medium text-brand-800/70">封面图</label>
        <div class="flex items-start gap-3">
          <div
            class="flex aspect-[16/9] w-40 items-center justify-center overflow-hidden rounded-lg border border-brand-100 bg-brand-50"
          >
            <img v-if="form.cover" :src="form.cover" alt="封面" class="h-full w-full object-cover" />
            <van-icon v-else name="photo-o" size="26" class="text-brand-300" />
          </div>
          <div class="flex flex-col gap-2">
            <van-button size="small" type="primary" plain icon="photograph" @click="coverPicker = true">
              {{ form.cover ? '更换封面' : '选择封面' }}
            </van-button>
            <van-button v-if="form.cover" size="small" plain @click="clearCover">移除封面</van-button>
          </div>
        </div>
      </div>

      <!-- 正文 -->
      <div>
        <label class="mb-1 block text-xs font-medium text-brand-800/70">正文</label>
        <RichTextEditor v-model="form.content" placeholder="在此输入正文，可插入图片…" />
      </div>

      <!-- 推荐 / 隐藏 -->
      <van-cell-group :border="false" class="overflow-hidden rounded-lg bg-white">
        <van-cell center title="推荐资讯" label="开启后优先展示在官网与小程序首页「最新资讯」">
          <template #right-icon>
            <van-switch v-model="form.is_recommended" size="22" />
          </template>
        </van-cell>
        <van-cell center title="隐藏显示" label="开启后前台列表、详情与分类统计均不可见，后台仍可编辑">
          <template #right-icon>
            <van-switch v-model="form.is_hidden" size="22" />
          </template>
        </van-cell>
      </van-cell-group>

      <!-- 操作 -->
      <div class="flex items-center justify-end gap-2 border-t border-brand-100 pt-4">
        <van-button plain @click="router.push('/admin/news')">取消</van-button>
        <van-button :loading="saving" @click="submit('draft')">保存草稿</van-button>
        <van-button type="primary" :loading="saving" @click="submit('published')">
          {{ newsId ? '保存并发布' : '发布' }}
        </van-button>
      </div>
    </div>

    <MediaPickerDialog v-model:show="coverPicker" @select="pickCover" />
  </div>
</template>
