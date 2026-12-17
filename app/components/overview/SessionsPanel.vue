<script setup>
/** 在线会话面板：近 30 分钟活跃会话 */
const props = defineProps({
  overview: { type: Object, default: null },
  ready: { type: Boolean, default: false }
})

const sessions = computed(() => props.overview?.sessions || [])
</script>

<template>
  <section class="rounded-xl border border-brand-100 bg-white">
    <div class="flex items-center justify-between border-b border-brand-50 px-4 py-3">
      <h2 class="text-sm font-medium">在线访客（近 30 分钟活跃会话）</h2>
      <van-tag plain size="medium">{{ sessions.length }} 条</van-tag>
    </div>

    <div class="overflow-x-auto">
      <table class="w-full min-w-[640px] text-left text-xs">
        <thead class="bg-brand-50/50 text-brand-800/50">
          <tr>
            <th class="px-4 py-2 font-normal">身份</th>
            <th class="px-4 py-2 font-normal">用户</th>
            <th class="px-4 py-2 font-normal">访问路径</th>
            <th class="px-4 py-2 font-normal">IP / 归属地 / 终端</th>
            <th class="px-4 py-2 font-normal">PV</th>
            <th class="px-4 py-2 font-normal">最后活跃</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-brand-50">
          <tr v-for="item in sessions" :key="item.sid">
            <td class="px-4 py-2.5">
              <van-tag :type="ROLE_TYPE[item.role] || 'default'" size="medium">
                {{ ROLE_LABEL[item.role] || item.role }}
              </van-tag>
            </td>
            <td class="px-4 py-2.5 text-brand-800/80">
              <span class="flex items-center gap-1.5">
                <span
                  class="h-1.5 w-1.5 rounded-full"
                  :class="item.is_online ? 'bg-emerald-500' : 'bg-brand-200'"
                />
                {{ item.nickname || item.username || '未登录' }}
              </span>
            </td>
            <td class="max-w-[200px] truncate px-4 py-2.5 text-brand-800/60">{{ item.last_path || '/' }}</td>
            <td class="px-4 py-2.5 text-brand-800/60">
              <p>{{ item.ip || '—' }}</p>
              <p v-if="locationText(item)" class="mt-0.5 text-[11px] text-brand-700/70">
                <van-icon name="location-o" class="mr-0.5" />{{ locationText(item) }}
              </p>
              <p class="text-[11px] text-brand-800/40">
                {{ DEVICE_LABEL[item.device_type] || '电脑' }} / {{ CLIENT_LABEL[item.client_type] || '网页' }} · {{ shortUA(item.ua) }}
              </p>
            </td>
            <td class="px-4 py-2.5 text-brand-800/60">{{ item.pv }}</td>
            <td class="px-4 py-2.5 text-brand-800/50">{{ ready ? timeAgo(item.last_seen_at) : '—' }}</td>
          </tr>
        </tbody>
      </table>
    </div>
    <van-empty v-if="!sessions.length" description="暂无访问会话" />
  </section>
</template>
