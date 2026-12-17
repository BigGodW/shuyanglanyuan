<script setup>
import { showToast, showConfirmDialog } from 'vant'

definePageMeta({ layout: 'admin', middleware: 'admin-auth' })
useHead({ title: '分类与标签 · 蜀杨兰园后台' })

// ---- 分类 ----
const categories = ref([])
const catLoading = ref(false)
const newCatName = ref('')
const newCatSort = ref(0)
const savingCat = ref(false)

async function loadCategories() {
  catLoading.value = true
  try {
    const r = await $fetch('/api/admin/news/categories')
    categories.value = (r?.categories || []).map((c) => ({ ...c, editing: false }))
  } catch (e) {
    showToast({ type: 'fail', message: e?.data?.message || '加载分类失败' })
  } finally {
    catLoading.value = false
  }
}

async function addCategory() {
  const name = newCatName.value.trim()
  if (!name) return showToast('请输入分类名称')
  savingCat.value = true
  try {
    await $fetch('/api/admin/news/categories', {
      method: 'POST',
      body: { name, sort: Number(newCatSort.value) || 0 }
    })
    showToast({ type: 'success', message: '已添加' })
    newCatName.value = ''
    newCatSort.value = 0
    await loadCategories()
  } catch (e) {
    showToast({ type: 'fail', message: e?.data?.message || '添加失败' })
  } finally {
    savingCat.value = false
  }
}

async function saveCategory(c) {
  try {
    await $fetch(`/api/admin/news/categories/${c.id}`, {
      method: 'PATCH',
      body: { name: c.name, sort: Number(c.sort) || 0 }
    })
    c.editing = false
    showToast({ type: 'success', message: '已保存' })
  } catch (e) {
    showToast({ type: 'fail', message: e?.data?.message || '保存失败' })
  }
}

async function deleteCategory(c) {
  try {
    await showConfirmDialog({
      title: '删除分类',
      message: `确定删除「${c.name}」吗？`,
      confirmButtonColor: '#ee0a24'
    })
  } catch {
    return
  }
  try {
    await $fetch(`/api/admin/news/categories/${c.id}`, { method: 'DELETE' })
    showToast({ type: 'success', message: '已删除' })
    await loadCategories()
  } catch (e) {
    showToast({ type: 'fail', message: e?.data?.message || '删除失败' })
  }
}

// ---- 标签 ----
const tags = ref([])
const tagLoading = ref(false)
const newTagName = ref('')
const savingTag = ref(false)

async function loadTags() {
  tagLoading.value = true
  try {
    const r = await $fetch('/api/admin/news/tags')
    tags.value = r?.tags || []
  } catch (e) {
    showToast({ type: 'fail', message: e?.data?.message || '加载标签失败' })
  } finally {
    tagLoading.value = false
  }
}

async function addTag() {
  const name = newTagName.value.trim()
  if (!name) return showToast('请输入标签名称')
  savingTag.value = true
  try {
    await $fetch('/api/admin/news/tags', { method: 'POST', body: { name } })
    showToast({ type: 'success', message: '已添加' })
    newTagName.value = ''
    await loadTags()
  } catch (e) {
    showToast({ type: 'fail', message: e?.data?.message || '添加失败' })
  } finally {
    savingTag.value = false
  }
}

async function deleteTag(t) {
  try {
    await showConfirmDialog({
      title: '删除标签',
      message: `确定删除「${t.name}」吗？`,
      confirmButtonColor: '#ee0a24'
    })
  } catch {
    return
  }
  try {
    await $fetch(`/api/admin/news/tags/${t.id}`, { method: 'DELETE' })
    showToast({ type: 'success', message: '已删除' })
    await loadTags()
  } catch (e) {
    showToast({ type: 'fail', message: e?.data?.message || '删除失败' })
  }
}

onMounted(() => {
  loadCategories()
  loadTags()
})
</script>

<template>
  <div>
    <div class="mb-5 flex items-center justify-between">
      <div>
        <h1 class="text-lg font-semibold text-brand-900">分类与标签</h1>
        <p class="mt-0.5 text-xs text-brand-800/50">被文章引用的分类 / 标签不可删除</p>
      </div>
      <NuxtLink to="/admin/news" class="text-xs text-brand-600 hover:underline">返回资讯列表</NuxtLink>
    </div>

    <div class="grid grid-cols-1 gap-5 lg:grid-cols-2">
      <!-- 分类 -->
      <section class="rounded-xl border border-brand-100 bg-white p-4">
        <h2 class="mb-3 text-sm font-semibold text-brand-900">资讯分类</h2>

        <div class="mb-3 flex gap-2">
          <input
            v-model="newCatName"
            type="text"
            maxlength="30"
            placeholder="分类名称"
            class="h-9 flex-1 rounded-lg border border-brand-100 bg-brand-50/30 px-3 text-sm outline-none focus:border-brand-400"
            @keyup.enter="addCategory"
          />
          <input
            v-model.number="newCatSort"
            type="number"
            placeholder="排序"
            class="h-9 w-20 rounded-lg border border-brand-100 bg-brand-50/30 px-2 text-sm outline-none focus:border-brand-400"
          />
          <van-button size="small" type="primary" :loading="savingCat" @click="addCategory">添加</van-button>
        </div>

        <van-loading v-if="catLoading" class="py-6" vertical />
        <van-empty v-else-if="!categories.length" description="暂无分类" />
        <ul v-else class="divide-y divide-brand-50">
          <li v-for="c in categories" :key="c.id" class="flex items-center gap-2 py-2.5">
            <template v-if="c.editing">
              <input
                v-model="c.name"
                type="text"
                maxlength="30"
                class="h-8 flex-1 rounded border border-brand-200 px-2 text-sm outline-none"
              />
              <input
                v-model.number="c.sort"
                type="number"
                class="h-8 w-16 rounded border border-brand-200 px-2 text-sm outline-none"
              />
              <van-button size="mini" type="primary" @click="saveCategory(c)">保存</van-button>
              <van-button size="mini" plain @click="c.editing = false">取消</van-button>
            </template>
            <template v-else>
              <span class="flex-1 text-sm text-brand-900">{{ c.name }}</span>
              <span class="text-xs text-brand-800/40">排序 {{ c.sort }} · {{ c.news_count }} 篇</span>
              <van-button size="mini" plain @click="c.editing = true">编辑</van-button>
              <van-button size="mini" type="danger" plain @click="deleteCategory(c)">删除</van-button>
            </template>
          </li>
        </ul>
      </section>

      <!-- 标签 -->
      <section class="rounded-xl border border-brand-100 bg-white p-4">
        <h2 class="mb-3 text-sm font-semibold text-brand-900">资讯标签</h2>

        <div class="mb-3 flex gap-2">
          <input
            v-model="newTagName"
            type="text"
            maxlength="20"
            placeholder="标签名称"
            class="h-9 flex-1 rounded-lg border border-brand-100 bg-brand-50/30 px-3 text-sm outline-none focus:border-brand-400"
            @keyup.enter="addTag"
          />
          <van-button size="small" type="primary" :loading="savingTag" @click="addTag">添加</van-button>
        </div>

        <van-loading v-if="tagLoading" class="py-6" vertical />
        <van-empty v-else-if="!tags.length" description="暂无标签" />
        <div v-else class="flex flex-wrap gap-2">
          <div
            v-for="t in tags"
            :key="t.id"
            class="flex items-center gap-1.5 rounded-full border border-brand-100 bg-brand-50/40 py-1 pl-3 pr-1.5 text-sm"
          >
            <span class="text-brand-800">{{ t.name }}</span>
            <span class="text-xs text-brand-800/40">{{ t.news_count }}</span>
            <button
              type="button"
              class="flex h-5 w-5 items-center justify-center rounded-full text-brand-400 hover:bg-white hover:text-red-500"
              title="删除"
              @click="deleteTag(t)"
            >
              <van-icon name="cross" size="12" />
            </button>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>
