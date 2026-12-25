<script setup>
/** 概览面板：统计卡片 + 当前在线分布 + 服务状态与快捷入口 */
const props = defineProps({
  overview: { type: Object, default: null },
  health: { type: Object, default: null }
})

const online = computed(() => props.overview?.online || {})

const cards = computed(() => [
  { label: '实时在线', value: online.value.total ?? 0, suffix: '人', hint: `${online.value.windowMinutes || 2} 分钟内活跃` },
  { label: '今日访问量 PV', value: props.overview?.today?.pv ?? 0, suffix: '次' },
  { label: '今日独立访客 UV', value: props.overview?.today?.uv ?? 0, suffix: '人' },
  { label: '注册用户', value: props.overview?.totals?.users ?? 0, suffix: '个', hint: `普通用户 ${props.overview?.totals?.members ?? 0}` },
  { label: '素材总数', value: props.overview?.totals?.media ?? 0, suffix: '个' },
  { label: '资讯总数', value: props.overview?.totals?.news ?? 0, suffix: '条' },
  { label: '未读留言', value: props.overview?.totals?.new_messages ?? 0, suffix: '条', hint: '待查看的访客留言' },
  { label: '待审核评论', value: props.overview?.totals?.pending_comments ?? 0, suffix: '条', hint: '审核通过后前台展示' }
])

const roleChips = computed(() => [
  { label: '游客', value: online.value.guest || 0, role: 'guest' },
  { label: '登录用户', value: online.value.user || 0, role: 'user' },
  { label: '编辑', value: online.value.editor || 0, role: 'editor' },
  { label: '管理员', value: online.value.admin || 0, role: 'admin' }
])

const services = computed(() => [
  { label: 'PostgreSQL', ok: props.health?.db?.ok, detail: props.health?.db?.ok ? props.health.db.database : '连接异常' },
  { label: '七牛云存储', ok: props.health?.qiniu?.ok, detail: props.health?.qiniu?.bucket ? `空间 ${props.health.qiniu.bucket}` : '未配置' }
])
</script>

<template>
  <div class="space-y-5">
    <div class="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4">
      <div v-for="card in cards" :key="card.label" class="rounded-xl border border-brand-100 bg-white p-4">
        <p class="text-xs text-brand-800/55">{{ card.label }}</p>
        <p class="mt-2 text-2xl font-semibold text-brand-800">
          {{ card.value }}
          <span class="text-xs font-normal text-brand-800/45">{{ card.suffix }}</span>
        </p>
        <p v-if="card.hint" class="mt-1 text-[11px] text-brand-800/40">{{ card.hint }}</p>
      </div>
    </div>

    <section class="rounded-xl border border-brand-100 bg-white p-4 md:p-5">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h2 class="text-sm font-medium">当前在线分布</h2>
        <span class="flex items-center gap-1.5 text-xs text-brand-800/50">
          <span class="h-1.5 w-1.5 animate-pulse rounded-full bg-brand-500" />
          近 {{ online.windowMinutes || 2 }} 分钟活跃
        </span>
      </div>
      <div class="mt-3 grid grid-cols-2 gap-2 md:grid-cols-4">
        <div
          v-for="chip in roleChips"
          :key="chip.role"
          class="flex items-center justify-between rounded-lg border border-brand-100 bg-brand-50/40 px-3 py-2.5"
        >
          <span class="text-xs text-brand-800/70">{{ chip.label }}</span>
          <span class="text-sm font-semibold text-brand-800">{{ chip.value }}</span>
        </div>
      </div>
    </section>

    <section class="rounded-xl border border-brand-100 bg-white p-4 md:p-5">
      <h2 class="text-sm font-medium">服务连接状态</h2>
      <ul class="mt-3 divide-y divide-brand-50">
        <li v-for="item in services" :key="item.label" class="flex items-center justify-between gap-3 py-3">
          <div class="min-w-0">
            <p class="text-sm">{{ item.label }}</p>
            <p class="truncate text-xs text-brand-800/50">{{ item.detail }}</p>
          </div>
          <van-tag :type="item.ok ? 'success' : 'danger'" size="medium">
            {{ item.ok ? '已连接' : '异常' }}
          </van-tag>
        </li>
      </ul>

      <div class="mt-4 grid gap-2 sm:grid-cols-2">
        <NuxtLink
          to="/admin/media"
          class="rounded-lg border border-brand-100 px-3 py-2.5 text-sm transition hover:border-brand-300"
        >
          素材库 · 文件夹与图片管理
        </NuxtLink>
        <NuxtLink
          to="/admin/users"
          class="rounded-lg border border-brand-100 px-3 py-2.5 text-sm transition hover:border-brand-300"
        >
          用户管理 · 角色与状态
        </NuxtLink>
      </div>
    </section>
  </div>
</template>
