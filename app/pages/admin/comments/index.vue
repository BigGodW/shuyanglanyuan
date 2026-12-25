<script setup>
import { showToast, showConfirmDialog } from 'vant'

definePageMeta({ layout: 'admin', middleware: 'admin-auth' })
useHead({ title: '评论管理 · 蜀杨兰园后台' })

const requestFetch = useRequestFetch()
const PAGE_SIZE = 12

const filters = reactive({ status: '', source: '', q: '', page: 1 })
const keyword = ref('')

const { data, refresh, pending } = await useAsyncData('admin-comments-list', () =>
  requestFetch('/api/admin/comments', {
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

const reviewEnabled = ref(true)
const switching = ref(false)
watch(
  () => data.value?.reviewEnabled,
  (v) => { if (typeof v === 'boolean') reviewEnabled.value = v },
  { immediate: true }
)

async function toggleReview(value) {
  if (switching.value) return
  const previous = reviewEnabled.value
  reviewEnabled.value = value
  switching.value = true
  try {
    await $fetch('/api/admin/comments/settings', {
      method: 'PATCH',
      body: { reviewEnabled: value }
    })
    showToast({ type: 'success', message: value ? '已开启评论审核' : '已关闭评论审核，新评论将直接公开' })
    await refresh()
  } catch (e) {
    reviewEnabled.value = previous
    showToast(e?.data?.message || '设置失败')
  } finally {
    switching.value = false
  }
}

const STATUS_LABEL = { pending: '待审核', approved: '已通过', hidden: '已隐藏' }
const STATUS_TYPE = { pending: 'warning', approved: 'success', hidden: 'default' }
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

const detail = ref(null)
const savingId = ref(null)

async function setStatus(item, status) {
  if (savingId.value) return
  savingId.value = item.id
  try {
    const res = await $fetch(`/api/admin/comments/${item.id}`, {
      method: 'PATCH',
      body: { status }
    })
    Object.assign(item, res.comment)
    if (detail.value?.id === item.id) Object.assign(detail.value, res.comment)
    showToast({ type: 'success', message: status === 'approved' ? '已通过审核' : status === 'hidden' ? '已隐藏评论' : '已设为待审核' })
    await refresh()
  } catch (e) {
    showToast(e?.data?.message || '操作失败')
  } finally {
    savingId.value = null
  }
}

async function removeComment(item) {
  try {
    await showConfirmDialog({
      title: '删除评论',
      message: `确定删除「${item.author}」的这条评论吗？其下的回复也会一并删除，且不可恢复。`,
      confirmButtonColor: '#ee0a24'
    })
  } catch {
    return
  }
  try {
    await $fetch(`/api/admin/comments/${item.id}`, { method: 'DELETE' })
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
        <h1 class="text-lg font-semibold text-brand-900">评论管理</h1>
        <p class="mt-0.5 text-xs text-brand-800/50">
          共 {{ total }} 条评论 · {{ reviewEnabled ? '已开启审核，新评论需审核通过后展示' : '已关闭审核，新评论发布后立即展示' }}
        </p>
      </div>
      <van-cell-group :border="false" class="w-full rounded-lg border border-brand-100 bg-white sm:w-auto sm:min-w-[320px]">
        <van-cell center title="开启评论审核" label="关闭后新评论无需审核直接公开；已隐藏的评论仍不展示">
          <template #right-icon>
            <van-switch :model-value="reviewEnabled" size="22" :loading="switching" @update:model-value="toggleReview" />
          </template>
        </van-cell>
      </van-cell-group>
    </div>

    <!-- 筛选条 -->
    <div class="mb-4 flex flex-wrap items-center gap-2 rounded-xl border border-brand-100 bg-white p-3">
      <select
        v-model="filters.status"
        class="h-9 rounded-lg border border-brand-100 bg-white px-2 text-xs outline-none focus:border-brand-400"
        @change="filters.page = 1"
      >
        <option value="">全部状态</option>
        <option value="pending">待审核</option>
        <option value="approved">已通过</option>
        <option value="hidden">已隐藏</option>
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
          placeholder="搜索称呼 / 内容 / 文章标题"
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
      <van-empty v-else-if="!items.length" description="暂无评论" />
      <table v-else class="w-full min-w-[880px] text-sm">
        <thead>
          <tr class="border-b border-brand-100 bg-brand-50/40 text-left text-xs text-brand-800/60">
            <th class="px-3 py-2.5 font-medium">称呼</th>
            <th class="px-3 py-2.5 font-medium">所属文章</th>
            <th class="px-3 py-2.5 font-medium">评论内容</th>
            <th class="px-3 py-2.5 font-medium">来源</th>
            <th class="px-3 py-2.5 font-medium">状态</th>
            <th class="px-3 py-2.5 font-medium">提交时间</th>
            <th class="px-3 py-2.5 text-right font-medium">操作</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="c in items"
            :key="c.id"
            class="cursor-pointer border-b border-brand-50 last:border-0 hover:bg-brand-50/30"
            @click="detail = c"
          >
            <td class="px-3 py-2.5 font-medium text-brand-900">
              {{ c.author }}
              <span v-if="c.parent_id" class="ml-1 text-xs font-normal text-brand-800/50">· 回复</span>
            </td>
            <td class="max-w-[180px] px-3 py-2.5 text-brand-800/70">
              <p class="truncate">{{ c.news_title || `文章 #${c.news_id}` }}</p>
            </td>
            <td class="max-w-[280px] px-3 py-2.5 text-brand-800/80">
              <p class="truncate">{{ c.content }}</p>
              <p v-if="c.reply_to" class="mt-0.5 truncate text-xs text-gold-600">回复 @{{ c.reply_to }}</p>
            </td>
            <td class="px-3 py-2.5 text-brand-800/70">{{ SOURCE_LABEL[c.source] || c.source }}</td>
            <td class="px-3 py-2.5">
              <van-tag :type="STATUS_TYPE[c.status] || 'default'" size="medium">
                {{ STATUS_LABEL[c.status] || c.status }}
              </van-tag>
            </td>
            <td class="px-3 py-2.5 text-xs text-brand-800/50">{{ fmtDate(c.created_at) }}</td>
            <td class="px-3 py-2.5" @click.stop>
              <div class="flex justify-end gap-1.5">
                <van-button
                  v-if="c.status !== 'approved'"
                  size="mini"
                  type="primary"
                  plain
                  :loading="savingId === c.id"
                  @click="setStatus(c, 'approved')" 
                >
                  通过
                </van-button>
                <van-button
                  v-if="c.status !== 'hidden'"
                  size="mini"
                  plain
                  :loading="savingId === c.id"
                  @click="setStatus(c, 'hidden')"
                >
                  隐藏
                </van-button>
                <van-button
                  v-if="c.status !== 'pending'"
                  size="mini"
                  plain
                  :loading="savingId === c.id"
                  @click="setStatus(c, 'pending')"
                >
                  待审
                </van-button>
                <van-button size="mini" type="danger" plain @click="removeComment(c)">删除</van-button>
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

    <!-- 详情弹窗 -->
    <van-popup
      v-model:show="detail"
      position="bottom"
      round
      :style="{ maxHeight: '85vh', padding: '20px' }"
      @closed="detail = null"
    >
      <div v-if="detail" class="space-y-4">
        <div class="flex items-center justify-between">
          <h2 class="text-base font-semibold text-brand-900">评论详情</h2>
          <van-icon name="cross" size="18" class="text-brand-800/50" @click="detail = null" />
        </div>

        <div class="space-y-1 rounded-lg bg-brand-50/60 p-3 text-xs text-brand-800/70">
          <div><span class="text-brand-800/50">称呼：</span>{{ detail.author }}</div>
          <div><span class="text-brand-800/50">所属文章：</span>{{ detail.news_title || `文章 #${detail.news_id}` }}</div>
          <div v-if="detail.reply_to"><span class="text-brand-800/50">回复对象：</span>{{ detail.reply_to }}</div>
          <div><span class="text-brand-800/50">来源：</span>{{ SOURCE_LABEL[detail.source] || detail.source }}</div>
          <div><span class="text-brand-800/50">状态：</span>{{ STATUS_LABEL[detail.status] || detail.status }}</div>
          <div><span class="text-brand-800/50">提交时间：</span>{{ fmtDate(detail.created_at) }}</div>
          <div v-if="detail.ip"><span class="text-brand-800/50">IP：</span>{{ detail.ip }}</div>
        </div>

        <div>
          <p class="mb-1 text-xs font-medium text-brand-800/60">评论内容</p>
          <p class="whitespace-pre-wrap rounded-lg border border-brand-100 bg-white p-3 text-sm leading-relaxed text-brand-900">{{ detail.content }}</p>
        </div>

        <div class="flex flex-wrap justify-end gap-2">
          <van-button v-if="detail.status !== 'approved'" size="small" type="primary" @click="setStatus(detail, 'approved')">通过</van-button>
          <van-button v-if="detail.status !== 'hidden'" size="small" plain @click="setStatus(detail, 'hidden')">隐藏</van-button>
          <van-button v-if="detail.status !== 'pending'" size="small" plain @click="setStatus(detail, 'pending')">设为待审</van-button>
          <van-button size="small" type="danger" plain @click="removeComment(detail)">删除</van-button>
        </div>
      </div>
    </van-popup>
  </div>
</template>
