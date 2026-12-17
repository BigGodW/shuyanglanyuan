<script setup>
import { showToast, showConfirmDialog } from 'vant'

definePageMeta({ layout: 'admin', middleware: 'admin-auth' })
useHead({ title: '兰花分类与类型 · 蜀杨兰园后台' })

/** 分类（兰种）/ 类型（花型）共用的管理面板 */
function useTaxonomy(apiPath, label) {
  const items = ref([])
  const loading = ref(false)
  const newName = ref('')
  const newSort = ref(0)
  const saving = ref(false)

  async function load() {
    loading.value = true
    try {
      const r = await $fetch(apiPath)
      items.value = (r?.[apiPath.endsWith('categories') ? 'categories' : 'types'] || []).map((c) => ({
        ...c,
        editing: false
      }))
    } catch (e) {
      showToast({ type: 'fail', message: e?.data?.message || `加载${label}失败` })
    } finally {
      loading.value = false
    }
  }

  async function add() {
    const name = newName.value.trim()
    if (!name) return showToast(`请输入${label}名称`)
    saving.value = true
    try {
      await $fetch(apiPath, {
        method: 'POST',
        body: { name, sort: Number(newSort.value) || 0 }
      })
      showToast({ type: 'success', message: '已添加' })
      newName.value = ''
      newSort.value = 0
      await load()
    } catch (e) {
      showToast({ type: 'fail', message: e?.data?.message || '添加失败' })
    } finally {
      saving.value = false
    }
  }

  async function save(item) {
    try {
      await $fetch(`${apiPath}/${item.id}`, {
        method: 'PATCH',
        body: { name: item.name, sort: Number(item.sort) || 0 }
      })
      item.editing = false
      showToast({ type: 'success', message: '已保存' })
    } catch (e) {
      showToast({ type: 'fail', message: e?.data?.message || '保存失败' })
    }
  }

  async function remove(item) {
    try {
      await showConfirmDialog({
        title: `删除${label}`,
        message: `确定删除「${item.name}」吗？`,
        confirmButtonColor: '#ee0a24'
      })
    } catch {
      return
    }
    try {
      await $fetch(`${apiPath}/${item.id}`, { method: 'DELETE' })
      showToast({ type: 'success', message: '已删除' })
      await load()
    } catch (e) {
      showToast({ type: 'fail', message: e?.data?.message || '删除失败' })
    }
  }

  return { items, loading, newName, newSort, saving, load, add, save, remove }
}

const cat = useTaxonomy('/api/admin/orchids/categories', '分类')
const typ = useTaxonomy('/api/admin/orchids/types', '类型')

onMounted(() => {
  cat.load()
  typ.load()
})
</script>

<template>
  <div>
    <div class="mb-5 flex items-center justify-between">
      <div>
        <h1 class="text-lg font-semibold text-brand-900">兰花分类与类型</h1>
        <p class="mt-0.5 text-xs text-brand-800/50">
          分类为兰种（春兰 / 蕙兰等），类型为花型（梅瓣 / 荷瓣等）；被引用的项不可删除
        </p>
      </div>
      <NuxtLink to="/admin/orchids" class="text-xs text-brand-600 hover:underline">返回品种列表</NuxtLink>
    </div>

    <div class="grid grid-cols-1 gap-5 lg:grid-cols-2">
      <!-- 分类 -->
      <section class="rounded-xl border border-brand-100 bg-white p-4">
        <h2 class="mb-3 text-sm font-semibold text-brand-900">兰花分类（兰种）</h2>

        <div class="mb-3 flex gap-2">
          <input
            v-model="cat.newName.value"
            type="text"
            maxlength="30"
            placeholder="分类名称"
            class="h-9 flex-1 rounded-lg border border-brand-100 bg-brand-50/30 px-3 text-sm outline-none focus:border-brand-400"
            @keyup.enter="cat.add"
          />
          <input
            v-model.number="cat.newSort.value"
            type="number"
            placeholder="排序"
            class="h-9 w-20 rounded-lg border border-brand-100 bg-brand-50/30 px-2 text-sm outline-none focus:border-brand-400"
          />
          <van-button size="small" type="primary" :loading="cat.saving.value" @click="cat.add">添加</van-button>
        </div>

        <van-loading v-if="cat.loading.value" class="py-6" vertical />
        <van-empty v-else-if="!cat.items.value.length" description="暂无分类" />
        <ul v-else class="divide-y divide-brand-50">
          <li v-for="c in cat.items.value" :key="c.id" class="flex items-center gap-2 py-2.5">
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
              <van-button size="mini" type="primary" @click="cat.save(c)">保存</van-button>
              <van-button size="mini" plain @click="c.editing = false">取消</van-button>
            </template>
            <template v-else>
              <span class="flex-1 text-sm text-brand-900">{{ c.name }}</span>
              <span class="text-xs text-brand-800/40">排序 {{ c.sort }} · {{ c.orchid_count }} 个品种</span>
              <van-button size="mini" plain @click="c.editing = true">编辑</van-button>
              <van-button size="mini" type="danger" plain @click="cat.remove(c)">删除</van-button>
            </template>
          </li>
        </ul>
      </section>

      <!-- 类型 -->
      <section class="rounded-xl border border-brand-100 bg-white p-4">
        <h2 class="mb-3 text-sm font-semibold text-brand-900">兰花类型（花型）</h2>

        <div class="mb-3 flex gap-2">
          <input
            v-model="typ.newName.value"
            type="text"
            maxlength="30"
            placeholder="类型名称"
            class="h-9 flex-1 rounded-lg border border-brand-100 bg-brand-50/30 px-3 text-sm outline-none focus:border-brand-400"
            @keyup.enter="typ.add"
          />
          <input
            v-model.number="typ.newSort.value"
            type="number"
            placeholder="排序"
            class="h-9 w-20 rounded-lg border border-brand-100 bg-brand-50/30 px-2 text-sm outline-none focus:border-brand-400"
          />
          <van-button size="small" type="primary" :loading="typ.saving.value" @click="typ.add">添加</van-button>
        </div>

        <van-loading v-if="typ.loading.value" class="py-6" vertical />
        <van-empty v-else-if="!typ.items.value.length" description="暂无类型" />
        <ul v-else class="divide-y divide-brand-50">
          <li v-for="t in typ.items.value" :key="t.id" class="flex items-center gap-2 py-2.5">
            <template v-if="t.editing">
              <input
                v-model="t.name"
                type="text"
                maxlength="30"
                class="h-8 flex-1 rounded border border-brand-200 px-2 text-sm outline-none"
              />
              <input
                v-model.number="t.sort"
                type="number"
                class="h-8 w-16 rounded border border-brand-200 px-2 text-sm outline-none"
              />
              <van-button size="mini" type="primary" @click="typ.save(t)">保存</van-button>
              <van-button size="mini" plain @click="t.editing = false">取消</van-button>
            </template>
            <template v-else>
              <span class="flex-1 text-sm text-brand-900">{{ t.name }}</span>
              <span class="text-xs text-brand-800/40">排序 {{ t.sort }} · {{ t.orchid_count }} 个品种</span>
              <van-button size="mini" plain @click="t.editing = true">编辑</van-button>
              <van-button size="mini" type="danger" plain @click="typ.remove(t)">删除</van-button>
            </template>
          </li>
        </ul>
      </section>
    </div>
  </div>
</template>
