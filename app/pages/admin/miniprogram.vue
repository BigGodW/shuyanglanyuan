<script setup>
import { showToast, showConfirmDialog } from 'vant'

definePageMeta({ layout: 'admin', middleware: 'admin-auth' })

useHead({ title: '小程序管理 · 蜀杨兰园后台' })

const requestFetch = useRequestFetch()
const { data: staff } = await useStaffUser()
const { settings } = useSiteSettings()
const isAdmin = computed(() => staff.value?.role === 'admin')

// 运行配置（含小程序 AppID / 是否已配置密钥）
const { data: config, refresh: refreshConfig } = await useAsyncData('admin-config-mp', async () => {
  if (!isAdmin.value) return null
  try {
    return await requestFetch('/api/admin/config')
  } catch {
    return null
  }
})

// 微信绑定用户列表
const { data: wxData, refresh: refreshWxUsers } = await useAsyncData('admin-wechat-users', async () => {
  if (!isAdmin.value) return null
  try {
    return await requestFetch('/api/admin/wechat-users')
  } catch {
    return { items: [], summary: { total: 0, bound: 0, staff: 0 } }
  }
})

const wxItems = computed(() => wxData.value?.items || [])
const wxSummary = computed(() => wxData.value?.summary || { total: 0, bound: 0, staff: 0 })

// 站点设置中的 miniProgram 表单
const form = reactive({})
const loading = ref(true)
const saving = ref(false)

const ROLE_LABEL = { admin: '管理员', editor: '编辑', user: '登录用户' }

function replaceForm(src) {
  for (const key of Object.keys(form)) delete form[key]
  Object.assign(form, JSON.parse(JSON.stringify(src || {})))
}

async function loadSettings() {
  if (!isAdmin.value) return
  loading.value = true
  try {
    const data = await requestFetch('/api/admin/site')
    replaceForm(data?.settings?.miniProgram)
    settings.value = data?.settings || settings.value
  } catch {
    replaceForm(null)
    showToast({ type: 'fail', message: '小程序设置加载失败' })
  } finally {
    loading.value = false
  }
}

await loadSettings()

const tabs = [
  { key: 'config', label: '配置与开关', icon: 'setting-o' },
  { key: 'basic', label: '基本信息', icon: 'info-o' },
  { key: 'display', label: '展示设置', icon: 'eye-o' },
  { key: 'bind', label: '微信绑定管理', icon: 'friends-o' }
]
const activeTab = ref('config')

async function save() {
  if (saving.value) return
  saving.value = true
  try {
    const res = await $fetch('/api/admin/site', {
      method: 'PUT',
      body: { settings: { ...(settings.value || {}), miniProgram: form } }
    })
    settings.value = res.settings
    replaceForm(res.settings?.miniProgram)
    showToast({ type: 'success', message: '已保存，小程序端下次请求生效' })
  } catch (e) {
    showToast({ type: 'fail', message: e?.data?.message || '保存失败' })
  } finally {
    saving.value = false
  }
}

// 管理员手动绑定 / 解绑 openid
const bindOpen = ref(false)
const bindForm = reactive({ userId: '', openid: '' })
const bindSaving = ref(false)

function openBind(userId = '') {
  Object.assign(bindForm, { userId, openid: '' })
  bindOpen.value = true
}

async function submitBind() {
  if (bindSaving.value) return
  if (!bindForm.userId || !bindForm.openid.trim()) {
    showToast({ type: 'fail', message: '请选择账号并填写 openid' })
    return
  }
  bindSaving.value = true
  try {
    await $fetch('/api/admin/wechat-bind', {
      method: 'POST',
      body: { userId: bindForm.userId, openid: bindForm.openid.trim() }
    })
    bindOpen.value = false
    showToast({ type: 'success', message: '绑定成功' })
    await refreshWxUsers()
  } catch (e) {
    showToast({ type: 'fail', message: e?.data?.message || '绑定失败' })
  } finally {
    bindSaving.value = false
  }
}

async function unbind(item) {
  try {
    await showConfirmDialog({
      title: '解除微信绑定',
      message: `确定解除「${item.username}」的微信绑定吗？该账号将无法再凭此微信登录。`
    })
    await $fetch('/api/admin/wechat-unbind', { method: 'POST', body: { userId: item.id } })
    showToast({ type: 'success', message: '已解绑' })
    await refreshWxUsers()
  } catch (e) {
    if (e?.data) showToast({ type: 'fail', message: e.data.message || '解绑失败' })
  }
}

async function setRole(item, role) {
  if (!role || role === item.role) return
  try {
    await $fetch(`/api/admin/users/${item.id}`, { method: 'PATCH', body: { role } })
    showToast({ type: 'success', message: `已将「${item.username}」设为${ROLE_LABEL[role]}` })
    await refreshWxUsers()
  } catch (e) {
    showToast({ type: 'fail', message: e?.data?.message || '角色设置失败' })
    await refreshWxUsers()
  }
}

async function refreshAll() {
  await Promise.all([loadSettings(), refreshConfig(), refreshWxUsers()])
}
</script>

<template>
  <div class="space-y-5">
    <header class="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 class="text-xl font-semibold md:text-2xl">小程序管理</h1>
        <p class="mt-1 text-xs text-brand-800/55">配置小程序登录与展示、管理微信账号绑定；小程序端复用官网数据与接口</p>
      </div>
      <div class="flex items-center gap-2">
        <van-button v-if="isAdmin" size="small" plain @click="refreshAll">刷新</van-button>
        <van-button v-if="isAdmin" size="small" type="primary" icon="check" :loading="saving" @click="save">保存更改</van-button>
      </div>
    </header>

    <van-notice-bar
      v-if="!isAdmin"
      left-icon="info-o"
      text="小程序管理仅管理员可操作，当前账号权限不足。"
      class="rounded-lg"
    />

    <template v-if="isAdmin && !loading">
      <nav class="mb-5 flex gap-1 overflow-x-auto border-b border-brand-100">
        <button
          v-for="t in tabs"
          :key="t.key"
          type="button"
          class="-mb-px flex shrink-0 items-center gap-1.5 border-b-2 px-4 py-2.5 text-sm transition"
          :class="activeTab === t.key
            ? 'border-brand-600 font-medium text-brand-700'
            : 'border-transparent text-brand-800/60 hover:border-brand-200 hover:text-brand-700'"
          @click="activeTab = t.key"
        >
          <van-icon :name="t.icon" size="16" /> {{ t.label }}
        </button>
      </nav>

      <div class="min-w-0 rounded-xl border border-brand-100 bg-white p-4 md:p-6">
        <!-- 配置与开关 -->
        <section v-if="activeTab === 'config'" class="space-y-5">
          <div>
            <h2 class="text-sm font-medium">运行状态</h2>
            <p class="mt-1 text-xs text-brand-800/50">小程序密钥在服务器环境变量中配置，此处仅显示状态，不展示 AppSecret。</p>
          </div>
          <div class="grid gap-3 sm:grid-cols-2">
            <div class="rounded-lg border border-brand-100 bg-brand-50/40 p-3">
              <p class="text-[11px] text-brand-800/55">小程序 AppID</p>
              <p class="mt-1 break-all text-sm font-medium text-brand-800">{{ config?.wechatMini?.appId || '未配置' }}</p>
            </div>
            <div class="rounded-lg border border-brand-100 bg-brand-50/40 p-3">
              <p class="text-[11px] text-brand-800/55">微信登录密钥</p>
              <p class="mt-1 text-sm font-medium">
                <van-tag :type="config?.wechatMini?.configured ? 'success' : 'warning'">
                  {{ config?.wechatMini?.configured ? '已配置' : '未配置' }}
                </van-tag>
              </p>
            </div>
          </div>
          <van-notice-bar
            v-if="!config?.wechatMini?.configured"
            left-icon="warning-o"
            text="需在服务器设置 NUXT_WECHAT_MINI_APP_ID 与 NUXT_WECHAT_MINI_APP_SECRET 并重启后端，微信登录才能生效。"
            wrapable
            class="rounded-lg"
          />

          <div class="space-y-3 border-t border-brand-100 pt-4">
            <h2 class="text-sm font-medium">登录开关</h2>
            <van-cell-group :border="false">
              <van-cell center title="允许微信登录" label="关闭后小程序端禁止微信一键登录与账号绑定">
                <template #right-icon>
                  <van-switch v-model="form.wechatLoginEnabled" size="22" />
                </template>
              </van-cell>
            </van-cell-group>
            <p class="text-[11px] text-brand-800/50">关闭仅拦截登录，不影响游客浏览公开内容；编辑 / 管理员已建立的会话不受影响。</p>
          </div>
        </section>

        <!-- 基本信息 -->
        <section v-else-if="activeTab === 'basic'" class="space-y-4">
          <h2 class="text-sm font-medium">小程序基本信息</h2>
          <p class="text-xs text-brand-800/50">用于小程序「我的」页与分享文案展示；小程序名称需在微信公众平台后台修改后才会变更。</p>
          <label class="block text-xs"><span class="mb-1 block text-brand-800/60">小程序展示名称</span><input v-model="form.name" class="h-9 w-full rounded-lg border border-brand-100 px-2 text-sm outline-none focus:border-brand-400" /></label>
          <label class="block text-xs"><span class="mb-1 block text-brand-800/60">登录页简介</span><textarea v-model="form.intro" rows="2" class="w-full rounded-lg border border-brand-100 px-2 py-2 text-sm outline-none focus:border-brand-400" /></label>
          <label class="block text-xs"><span class="mb-1 block text-brand-800/60">默认分享标题</span><input v-model="form.shareTitle" class="h-9 w-full rounded-lg border border-brand-100 px-2 text-sm outline-none focus:border-brand-400" /></label>
        </section>

        <!-- 展示设置 -->
        <section v-else-if="activeTab === 'display'" class="space-y-4">
          <h2 class="text-sm font-medium">小程序展示设置</h2>
            <van-cell-group :border="false">
              <van-cell center title="显示电话咨询入口" label="控制品种详情页的「电话咨询 / 订购」按钮">
                <template #right-icon>
                  <van-switch v-model="form.showPhoneConsult" size="22" />
                </template>
              </van-cell>
              <van-cell center title="允许后台人员查看库存" label="关闭后编辑 / 管理员也无法在小程序看到库存与库位">
                <template #right-icon>
                  <van-switch v-model="form.showStock" size="22" />
                </template>
              </van-cell>
            </van-cell-group>
          <label class="block text-xs"><span class="mb-1 block text-brand-800/60">首页公告（留空不显示）</span><textarea v-model="form.notice" rows="2" placeholder="如：春节期间预约参观安排" class="w-full rounded-lg border border-brand-100 px-2 py-2 text-sm outline-none focus:border-brand-400" /></label>
          <label class="block text-xs"><span class="mb-1 block text-brand-800/60">联系页补充说明（留空则用小程序默认提示）</span><textarea v-model="form.contactTip" rows="2" class="w-full rounded-lg border border-brand-100 px-2 py-2 text-sm outline-none focus:border-brand-400" /></label>
          <p class="text-[11px] text-brand-800/50">保存后小程序下次请求 /api/site 即生效；已打开的小程序下拉刷新或重新进入即可看到。</p>
        </section>

        <!-- 微信绑定管理 -->
        <section v-else-if="activeTab === 'bind'" class="space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 class="text-sm font-medium">微信绑定管理</h2>
              <p class="mt-1 text-xs text-brand-800/50">共 {{ wxSummary.total }} 个账号，{{ wxSummary.bound }} 个已绑定微信。编辑 / 管理员绑定微信后，在小程序登录即获得对应权限。</p>
            </div>
            <van-button size="tiny" type="primary" icon="plus" @click="openBind()">绑定 openid</van-button>
          </div>
          <van-notice-bar left-icon="info-o" text="可直接为任意账号设置角色：设为「编辑 / 管理员」后，该账号在小程序登录即可查看库存等内部数据；微信用户也可在此绑定或解绑 openid。" wrapable class="rounded-lg" />

          <div class="overflow-x-auto">
            <table class="w-full min-w-[620px] text-left text-xs">
              <thead>
                <tr class="border-b border-brand-100 text-brand-800/55">
                  <th class="py-2 pr-3 font-medium">账号</th>
                  <th class="py-2 pr-3 font-medium">昵称</th>
                  <th class="py-2 pr-3 font-medium">角色</th>
                  <th class="py-2 pr-3 font-medium">微信绑定</th>
                  <th class="py-2 font-medium text-right">操作</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="item in wxItems" :key="item.id" class="border-b border-brand-50">
                  <td class="py-2.5 pr-3 font-medium">
                    {{ item.username }}
                    <van-tag v-if="item.username.startsWith('wx_')" plain size="mini" type="primary">微信用户</van-tag>
                  </td>
                  <td class="py-2.5 pr-3">{{ item.wx_nickname || item.nickname || '—' }}</td>
                  <td class="py-2.5 pr-3">
                    <select
                      :value="item.role"
                      class="h-7 rounded border border-brand-100 bg-white px-1.5 text-xs outline-none focus:border-brand-400"
                      @change="setRole(item, $event.target.value)"
                    >
                      <option value="user">登录用户</option>
                      <option value="editor">编辑</option>
                      <option value="admin">管理员</option>
                    </select>
                  </td>
                  <td class="py-2.5 pr-3">
                    <span v-if="item.openid" class="break-all font-mono text-[11px] text-brand-700" :title="item.openid">{{ item.openid.slice(0, 12) }}…</span>
                    <span v-else class="text-brand-800/40">未绑定</span>
                  </td>
                  <td class="py-2.5 text-right">
                    <button v-if="item.openid" type="button" class="text-red-500" @click="unbind(item)">解绑</button>
                    <button v-else type="button" class="text-brand-600" @click="openBind(item.id)">绑定</button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </template>

    <van-popup v-model:show="bindOpen" position="center" round class="w-[min(92vw,420px)] p-5">
      <h3 class="text-sm font-medium">绑定微信 openid</h3>
      <p class="mt-1 text-xs text-brand-800/55">openid 可在小程序「我的」页查看并复制，或由微信登录接口返回。</p>
      <div class="mt-4 space-y-3">
        <label class="block text-xs"><span class="mb-1 block text-brand-800/60">选择账号</span>
          <select v-model="bindForm.userId" class="h-9 w-full rounded-lg border border-brand-100 px-2 text-sm outline-none focus:border-brand-400">
            <option value="">请选择</option>
            <option v-for="u in wxItems" :key="u.id" :value="u.id">{{ u.username }}（{{ ROLE_LABEL[u.role] || u.role }}）</option>
          </select>
        </label>
        <label class="block text-xs"><span class="mb-1 block text-brand-800/60">微信 openid</span>
          <input v-model="bindForm.openid" placeholder="粘贴 10-64 位 openid" class="h-9 w-full rounded-lg border border-brand-100 px-2 font-mono text-sm outline-none focus:border-brand-400" />
        </label>
      </div>
      <div class="mt-5 flex justify-end gap-2">
        <van-button size="small" plain @click="bindOpen = false">取消</van-button>
        <van-button size="small" type="primary" :loading="bindSaving" @click="submitBind">确认绑定</van-button>
      </div>
    </van-popup>
  </div>
</template>
