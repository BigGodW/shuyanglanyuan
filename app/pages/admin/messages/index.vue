<script setup>
import { showToast, showConfirmDialog } from 'vant'

definePageMeta({ layout: 'admin', middleware: 'admin-auth' })
useHead({ title: '留言管理 · 蜀杨兰园后台' })

const requestFetch = useRequestFetch()
const PAGE_SIZE = 12

const filters = reactive({ status: '', source: '', q: '', page: 1 })
const keyword = ref('')

const { data, refresh, pending } = await useAsyncData('admin-messages-list', () =>
  requestFetch('/api/admin/messages', {
    query: {
      status: filters.status || undefined,
      source: filters.source || undefined,
      q: filters.q || undefined,
      page: filters.page,
      pageSize: PAGE_SIZE
    }
  })
)

watch(
  [() => filters.status, () => filters.source, () => filters.q, () => filters.page],
  () => refresh()
)

const items = computed(() => data.value?.items || [])
const total = computed(() => data.value?.total || 0)
const totalPages = computed(() => Math.max(1, Math.ceil(total.value / PAGE_SIZE)))

const STATUS_LABEL = { new: '未读', read: '已读', replied: '已回复' }
const SOURCE_LABEL = { web: '官网', miniprogram: '小程序' }

function fmtDate(iso) {
  if (!iso) return '—'
  const d = new Date(iso)
  if (isNaN(d.getTime())) return '—'
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
}

function applySearch() {
  filters.q = keyword.value.trim()
  filters.page = 1
}
function resetFilters() {
  filters.status = ''
  filters.source = ''
  filters.q = ''
  keyword.value = ''
  filters.page = 1
}
function goPage(p) {
  const target = Math.min(totalPages.value, Math.max(1, p))
  if (target !== filters.page) filters.page = target
}

// 详情 / 回复弹窗
const detail = ref(null)
const replyText = ref('')
const saving = ref(false)

function openDetail(item) {
  detail.value = item
  replyText.value = item.reply || ''
  if (item.status === 'new') markRead(item)
}

async function markRead(item) {
  if (item.status !== 'new') return
  try {
    await $fetch(`/api/admin/messages/${item.id}`, { method: 'PATCH', body: { status: 'read' } })
    item.status = 'read'
  } catch (e) {
    showToast(e?.data?.message || '操作失败')
  }
}

async function saveReply() {
  if (!detail.value || saving.value) return
  const text = replyText.value.trim()
  if (!text) {
    showToast('请输入回复内容')
    return
  }
  saving.value = true
  try {
    const res = await $fetch(`/api/admin/messages/${detail.value.id}`, {
      method: 'PATCH',
      body: { reply: text }
    })
    Object.assign(detail.value, res.message)
    showToast({ type: 'success', message: '已保存回复' })
    await refresh()
  } catch (e) {
    showToast(e?.data?.message || '保存失败')
  } finally {
    saving.value = false
  }
}

async function clearReply() {
  if (!detail.value || saving.value) return
  saving.value = true
  try {
    const res = await $fetch(`/api/admin/messages/${detail.value.id}`, {
      method: 'PATCH',
      body: { reply: '' }
    })
    Object.assign(detail.value, res.message)
    replyText.value = ''
    showToast({ type: 'success', message: '已清除回复' })
    await refresh()
  } catch (e) {
    showToast(e?.data?.message || '操作失败')
  } finally {
    saving.value = false
  }
}

async function removeMessage(item) {
  try {
    await showConfirmDialog({
      title: '删除留言',
      message: `确定删除「${item.name}」的这条留言吗？删除后不可恢复。`,
      confirmButtonColor: '#ee0a24'
    })
  } catch {
    return
  }
  try {
    await $fetch(`/api/admin/messages/${item.id}`, { method: 'DELETE' })
    if (detail.value?.id === item.id) detail.value = null
    showToast({ type: 'success', message: '已删除' })
    await refresh()
  } catch (e) {
    showToast(e?.data?.message || '删除失败')
  }
}
</script>

<template>
  <div>
    <div class="mb-5 flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 class="text-lg font-semibold text-brand-900">留言管理</h1>
        <p class="mt-0.5 text-xs text-brand-800/50">共 {{ total }} 条访客留言 · 仅后台可见</p>
      </div>
    </div>

    <!-- 筛选条 -->
    <div class="mb-4 flex flex-wrap items-center gap-2 rounded-xl border border-brand-100 bg-white p-3">
      <select
        v-model="filters.status"
        class="h-9 rounded-lg border border-brand-100 bg-white px-2 text-xs outline-none focus:border-brand-400"
        @change="filters.page = 1"
      >
        <option value="">全部状态</option>
        <option value="new">未读</option>
        <option value="read">已读</option>
        <option value="replied">已回复</option>
      </select>

      <select
        v-model="filters.source"
        class="h-9 rounded-lg border border-brand-100 bg-white px-2 text-xs outline-none focus:border-brand-400"
        @change="filters.page = 1"
      >
        <option value="">全部来源</option>
        <option value="web">官网</option>
        <option value="miniprogram">小程序</option>
      </select>

      <div class="flex flex-1 items-center gap-1">
        <input
          v-model="keyword"
          type="text"
          placeholder="搜索称呼 / 电话 / 留言内容"
          class="h-9 min-w-0 flex-1 rounded-lg border border-brand-100 bg-white px-3 text-sm outline-none focus:border-brand-400"
          @keyup.enter="applySearch"
        />
        <van-button size="small" type="primary" @click="applySearch">搜索</van-button>
      </div>

      <van-button size="small" plain @click="resetFilters">重置</van-button>
    </div>

    <!-- 列表 -->
    <div class="overflow-x-auto rounded-xl border border-brand-100 bg-white">
      <van-loading v-if="pending" class="py-10" vertical>加载中…</van-loading>
      <van-empty v-else-if="!items.length" description="暂无留言" />
      <table v-else class="w-full min-w-[760px] text-sm">
        <thead>
          <tr class="border-b border-brand-100 bg-brand-50/40 text-left text-xs text-brand-800/60">
            <th class="px-3 py-2.5 font-medium">称呼</th>
            <th class="px-3 py-2.5 font-medium">电话</th>
            <th class="px-3 py-2.5 font-medium">留言内容</th>
            <th class="px-3 py-2.5 font-medium">来源</th>
            <th class="px-3 py-2.5 font-medium">状态</th>
            <th class="px-3 py-2.5 font-medium">提交时间</th>
            <th class="px-3 py-2.5 text-right font-medium">操作</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="m in items"
            :key="m.id"
            class="cursor-pointer border-b border-brand-50 last:border-0 hover:bg-brand-50/30"
            @click="openDetail(m)"
          >
            <td class="px-3 py-2.5 font-medium text-brand-900">
              {{ m.name }}
              <span v-if="m.orchid_name" class="ml-1 text-xs font-normal text-brand-800/50">· {{ m.orchid_name }}</span>
            </td>
            <td class="px-3 py-2.5 text-brand-800/70">{{ m.phone || '—' }}</td>
            <td class="max-w-[280px] px-3 py-2.5 text-brand-800/80">
              <p class="truncate">{{ m.message }}</p>
              <p v-if="m.reply" class="mt-0.5 truncate text-xs text-gold-600">回复：{{ m.reply }}</p>
            </td>
            <td class="px-3 py-2.5 text-brand-800/70">{{ SOURCE_LABEL[m.source] || m.source }}</td>
            <td class="px-3 py-2.5">
              <van-tag :type="m.status === 'new' ? 'danger' : m.status === 'replied' ? 'success' : 'default'" size="medium">
                {{ STATUS_LABEL[m.status] || m.status }}
              </van-tag>
            </td>
            <td class="px-3 py-2.5 text-xs text-brand-800/50">{{ fmtDate(m.created_at) }}</td>
            <td class="px-3 py-2.5" @click.stop>
              <div class="flex justify-end gap-2">
                <van-button size="mini" plain @click="openDetail(m)">查看 / 回复</van-button>
                <van-button size="mini" type="danger" plain @click="removeMessage(m)">删除</van-button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- 分页 -->
    <div v-if="totalPages > 1" class="mt-4 flex items-center justify-center gap-2">
      <van-button size="small" plain :disabled="filters.page <= 1" @click="goPage(filters.page - 1)">
        上一页
      </van-button>
      <span class="text-xs text-brand-800/60">{{ filters.page }} / {{ totalPages }}</span>
      <van-button size="small" plain :disabled="filters.page >= totalPages" @click="goPage(filters.page + 1)">
        下一页
      </van-button>
    </div>

    <!-- 详情 / 回复弹窗 -->
    <van-popup
      v-model:show="detail"
      position="bottom"
      round
      :style="{ maxHeight: '85vh', padding: '20px' }"
      @closed="detail = null"
    >
      <div v-if="detail" class="space-y-4">
        <div class="flex items-center justify-between">
          <h2 class="text-base font-semibold text-brand-900">留言详情</h2>
          <van-icon name="cross" size="18" class="text-brand-800/50" @click="detail = null" />
        </div>

        <div class="space-y-1 rounded-lg bg-brand-50/60 p-3 text-xs text-brand-800/70">
          <div><span class="text-brand-800/50">称呼：</span>{{ detail.name }}</div>
          <div v-if="detail.phone"><span class="text-brand-800/50">电话：</span>{{ detail.phone }}</div>
          <div v-if="detail.orchid_name"><span class="text-brand-800/50">咨询品种：</span>{{ detail.orchid_name }}</div>
          <div><span class="text-brand-800/50">来源：</span>{{ SOURCE_LABEL[detail.source] || detail.source }}</div>
          <div><span class="text-brand-800/50">提交时间：</span>{{ fmtDate(detail.created_at) }}</div>
          <div v-if="detail.ip"><span class="text-brand-800/50">IP：</span>{{ detail.ip }}</div>
        </div>

        <div>
          <p class="mb-1 text-xs font-medium text-brand-800/60">留言内容</p>
          <p class="whitespace-pre-wrap rounded-lg border border-brand-100 bg-white p-3 text-sm leading-relaxed text-brand-900">{{ detail.message }}</p>
        </div>

        <div>
          <p class="mb-1 text-xs font-medium text-brand-800/60">回复（仅内部记录，访客不可见）</p>
          <van-field
            v-model="replyText"
            type="textarea"
            rows="3"
            autosize
            placeholder="记录回复内容或处理结果…"
            class="rounded-lg border border-brand-100"
          />
          <div class="mt-2 flex justify-end gap-2">
            <van-button v-if="detail.reply" size="small" plain @click="clearReply">清除回复</van-button>
            <van-button size="small" type="primary" :loading="saving" @click="saveReply">保存回复</van-button>
          </div>
        </div>
      </div>
    </van-popup>
  </div>
</template>
