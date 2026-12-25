<script setup>
import { showToast, showConfirmDialog } from 'vant'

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

const saving = ref(false)
const mounted = ref(false)
onMounted(() => {
  mounted.value = true
})

// 编辑弹窗：mode = create | edit
const dialogOpen = ref(false)
const mode = ref('create')
const editingId = ref('')
const form = reactive({
  username: '',
  nickname: '',
  role: 'user',
  status: 'active',
  password: ''
})

function openCreate() {
  mode.value = 'create'
  editingId.value = ''
  Object.assign(form, { username: '', nickname: '', role: 'user', status: 'active', password: '' })
  dialogOpen.value = true
}

function openEdit(item) {
  mode.value = 'edit'
  editingId.value = item.id
  Object.assign(form, {
    username: item.username,
    nickname: item.nickname || '',
    role: item.role,
    status: item.status,
    password: ''
  })
  dialogOpen.value = true
}

async function submitDialog() {
  if (saving.value) return
  saving.value = true
  try {
    if (mode.value === 'create') {
      await $fetch('/api/admin/users', {
        method: 'POST',
        body: {
          username: form.username.trim(),
          nickname: form.nickname.trim(),
          role: form.role,
          status: form.status,
          password: form.password
        }
      })
      showToast({ type: 'success', message: '用户已创建' })
    } else {
      const patch = {
        nickname: form.nickname.trim(),
        role: form.role,
        status: form.status
      }
      if (form.password) patch.password = form.password
      await $fetch(`/api/admin/users/${editingId.value}`, { method: 'PATCH', body: patch })
      showToast({ type: 'success', message: '已保存' })
    }
    dialogOpen.value = false
    await refresh()
  } catch (error) {
    showToast({ type: 'fail', message: error?.data?.message || '保存失败' })
  } finally {
    saving.value = false
  }
}

async function removeUser(item) {
  try {
    await showConfirmDialog({
      title: '删除用户',
      message: `确定删除「${item.nickname || item.username}」吗？该用户的登录会话将失效。`,
      confirmButtonColor: '#ee0a24'
    })
  } catch {
    return
  }
  saving.value = true
  try {
    await $fetch(`/api/admin/users/${item.id}`, { method: 'DELETE' })
    showToast({ type: 'success', message: '已删除' })
    await refresh()
  } catch (error) {
    showToast({ type: 'fail', message: error?.data?.message || '删除失败' })
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div class="space-y-5">
    <header class="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 class="text-xl font-semibold md:text-2xl">用户管理</h1>
        <p class="mt-1 text-xs text-brand-800/55">管理员可新增、编辑、重置密码及删除用户；编辑角色无此权限</p>
      </div>
      <div class="flex items-center gap-2">
        <van-button v-if="isAdmin" size="small" type="primary" icon="plus" @click="openCreate">新增用户</van-button>
        <van-button size="small" plain @click="refresh()">刷新</van-button>
      </div>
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
        <table class="w-full min-w-[760px] text-left text-xs">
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
              <td class="px-4 py-3 font-medium text-brand-800">
                {{ item.username }}
                <van-tag v-if="item.openid" plain size="mini" type="success">微信</van-tag>
              </td>
              <td class="px-4 py-3 text-brand-800/70">{{ item.wx_nickname || item.nickname || '—' }}</td>
              <td class="px-4 py-3">
                <van-tag :type="item.role === 'admin' ? 'danger' : item.role === 'editor' ? 'warning' : 'primary'" plain size="medium">
                  {{ ROLE_LABEL[item.role] || item.role }}
                </van-tag>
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
                <div v-if="isAdmin" class="flex flex-wrap items-center gap-2">
                  <button type="button" class="text-brand-600 hover:underline" @click="openEdit(item)">编辑</button>
                  <button type="button" class="text-red-500 hover:underline" @click="removeUser(item)">删除</button>
                </div>
                <span v-else class="text-brand-800/35">—</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <van-empty v-if="!data?.items?.length" description="暂无用户" />
    </section>

    <!-- 新增 / 编辑弹窗 -->
    <van-dialog
      v-model:show="dialogOpen"
      :title="mode === 'create' ? '新增用户' : '编辑用户'"
      show-cancel-button
      :confirm-button-loading="saving"
      @confirm="submitDialog"
    >
      <div class="space-y-3 p-4">
        <label v-if="mode === 'create'" class="block text-xs">
          <span class="mb-1 block text-brand-800/60">账号</span>
          <input
            v-model="form.username"
            type="text"
            maxlength="32"
            placeholder="3-32 位字母、数字、下划线或连字符"
            class="h-9 w-full rounded-lg border border-brand-100 px-2 text-sm outline-none focus:border-brand-400"
          />
        </label>
        <label class="block text-xs">
          <span class="mb-1 block text-brand-800/60">昵称</span>
          <input
            v-model="form.nickname"
            type="text"
            maxlength="40"
            placeholder="用户昵称"
            class="h-9 w-full rounded-lg border border-brand-100 px-2 text-sm outline-none focus:border-brand-400"
          />
        </label>
        <div class="grid grid-cols-2 gap-3">
          <label class="block text-xs">
            <span class="mb-1 block text-brand-800/60">角色</span>
            <select v-model="form.role" class="h-9 w-full rounded-lg border border-brand-100 bg-white px-2 text-sm outline-none focus:border-brand-400">
              <option v-for="option in ROLE_OPTIONS" :key="option.value" :value="option.value">{{ option.label }}</option>
            </select>
          </label>
          <label class="block text-xs">
            <span class="mb-1 block text-brand-800/60">状态</span>
            <select v-model="form.status" class="h-9 w-full rounded-lg border border-brand-100 bg-white px-2 text-sm outline-none focus:border-brand-400">
              <option value="active">正常</option>
              <option value="disabled">已禁用</option>
            </select>
          </label>
        </div>
        <label class="block text-xs">
          <span class="mb-1 block text-brand-800/60">{{ mode === 'create' ? '密码' : '重置密码（留空则不修改）' }}</span>
          <input
            v-model="form.password"
            type="password"
            maxlength="64"
            :placeholder="mode === 'create' ? '至少 6 位' : '输入新密码则重置'"
            class="h-9 w-full rounded-lg border border-brand-100 px-2 text-sm outline-none focus:border-brand-400"
          />
        </label>
        <p v-if="mode === 'edit'" class="text-[11px] leading-relaxed text-brand-800/45">
          重置密码会使该用户的其它登录会话失效。不能降低自己的角色或禁用自己的账号。
        </p>
      </div>
    </van-dialog>
  </div>
</template>
