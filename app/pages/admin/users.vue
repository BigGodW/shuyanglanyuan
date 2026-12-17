<script setup>
import { showToast } from 'vant'

definePageMeta({ layout: 'admin', middleware: 'admin-auth' })

useHead({ title: '用户管理 · 蜀杨兰园后台' })

const requestFetch = useRequestFetch()

const { data, refresh } = await useAsyncData('admin-users', () => requestFetch('/api/admin/users'))
const { data: staff } = await useStaffUser()

const isAdmin = computed(() => staff.value?.role === 'admin')

const ROLE_LABEL = { admin: '管理员', editor: '编辑', user: '登录用户' }
const ROLE_OPTIONS = Object.entries(ROLE_LABEL).map(([value, label]) => ({ value, label }))

const summary = computed(() => {
  const items = data.value?.items || []
  return {
    total: items.length,
    admin: items.filter((item) => item.role === 'admin').length,
    editor: items.filter((item) => item.role === 'editor').length,
    user: items.filter((item) => item.role === 'user').length,
    disabled: items.filter((item) => item.status === 'disabled').length
  }
})

const saving = ref('')
const mounted = ref(false)
onMounted(() => {
  mounted.value = true
})

async function updateUser(item, patch) {
  saving.value = item.id
  try {
    await $fetch(`/api/admin/users/${item.id}`, { method: 'PATCH', body: patch })
    showToast({ type: 'success', message: '已更新' })
    await refresh()
  } catch (error) {
    showToast({ type: 'fail', message: error?.data?.message || '更新失败' })
    await refresh()
  } finally {
    saving.value = ''
  }
}

function onRoleChange(item, event) {
  const role = event.target.value
  if (role === item.role) return
  updateUser(item, { role })
}
</script>

<template>
  <div class="space-y-5">
    <header class="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 class="text-xl font-semibold md:text-2xl">用户管理</h1>
        <p class="mt-1 text-xs text-brand-800/55">管理员可调整角色与启用状态；编辑无此权限</p>
      </div>
      <van-button size="small" plain @click="refresh()">刷新</van-button>
    </header>

    <van-notice-bar
      v-if="!isAdmin"
      left-icon="info-o"
      text="当前账号没有用户管理权限，如需操作请使用管理员账号登录。"
      class="rounded-lg"
    />

    <div class="grid grid-cols-2 gap-3 md:grid-cols-4">
      <div class="rounded-xl border border-brand-100 bg-white p-4">
        <p class="text-xs text-brand-800/55">账号总数</p>
        <p class="mt-2 text-2xl font-semibold">{{ summary.total }}</p>
      </div>
      <div class="rounded-xl border border-brand-100 bg-white p-4">
        <p class="text-xs text-brand-800/55">管理员 / 编辑</p>
        <p class="mt-2 text-2xl font-semibold">{{ summary.admin }} / {{ summary.editor }}</p>
      </div>
      <div class="rounded-xl border border-brand-100 bg-white p-4">
        <p class="text-xs text-brand-800/55">登录用户</p>
        <p class="mt-2 text-2xl font-semibold">{{ summary.user }}</p>
      </div>
      <div class="rounded-xl border border-brand-100 bg-white p-4">
        <p class="text-xs text-brand-800/55">已禁用</p>
        <p class="mt-2 text-2xl font-semibold">{{ summary.disabled }}</p>
      </div>
    </div>

    <section class="rounded-xl border border-brand-100 bg-white">
      <div class="border-b border-brand-50 px-4 py-3">
        <h2 class="text-sm font-medium">账号列表</h2>
      </div>

      <div class="overflow-x-auto">
        <table class="w-full min-w-[680px] text-left text-xs">
          <thead class="bg-brand-50/50 text-brand-800/50">
            <tr>
              <th class="px-4 py-2 font-normal">账号</th>
              <th class="px-4 py-2 font-normal">昵称</th>
              <th class="px-4 py-2 font-normal">角色</th>
              <th class="px-4 py-2 font-normal">状态</th>
              <th class="px-4 py-2 font-normal">最近登录</th>
              <th class="px-4 py-2 font-normal">操作</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-brand-50">
            <tr v-for="item in data?.items || []" :key="item.id">
              <td class="px-4 py-3 font-medium text-brand-800">{{ item.username }}</td>
              <td class="px-4 py-3 text-brand-800/70">{{ item.nickname || '—' }}</td>
              <td class="px-4 py-3">
                <select
                  v-if="isAdmin"
                  class="rounded-md border border-brand-200 bg-white px-2 py-1 text-xs outline-none focus:border-brand-400"
                  :value="item.role"
                  :disabled="saving === item.id"
                  @change="onRoleChange(item, $event)"
                >
                  <option v-for="option in ROLE_OPTIONS" :key="option.value" :value="option.value">
                    {{ option.label }}
                  </option>
                </select>
                <van-tag v-else plain size="medium">{{ ROLE_LABEL[item.role] || item.role }}</van-tag>
              </td>
              <td class="px-4 py-3">
                <van-tag :type="item.status === 'active' ? 'success' : 'danger'" size="medium">
                  {{ item.status === 'active' ? '正常' : '已禁用' }}
                </van-tag>
              </td>
              <td class="px-4 py-3 text-brand-800/50">
                {{ item.last_login_at && mounted ? new Date(item.last_login_at).toLocaleString('zh-CN') : '—' }}
              </td>
              <td class="px-4 py-3">
                <van-button
                  v-if="isAdmin"
                  size="mini"
                  plain
                  :type="item.status === 'active' ? 'danger' : 'success'"
                  :loading="saving === item.id"
                  @click="updateUser(item, { status: item.status === 'active' ? 'disabled' : 'active' })"
                >
                  {{ item.status === 'active' ? '禁用' : '启用' }}
                </van-button>
                <span v-else class="text-brand-800/35">—</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <van-empty v-if="!data?.items?.length" description="暂无用户" />
    </section>
  </div>
</template>
