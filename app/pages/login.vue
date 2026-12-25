<script setup>
import { showToast } from 'vant'

const { settings } = useSiteSettings()
const siteName = computed(() => settings.value?.siteName || '蜀杨兰园')
const page = computed(() => settings.value?.login || {})
const slogan = computed(() => settings.value?.slogan || '蜀中兰韵 · 一叶知春')

// 竖排题字按分隔符拆列（传统竖排自右向左阅读）
const sloganParts = computed(() => {
  const parts = String(slogan.value)
    .split(/[·|｜\-—]+/)
    .map((s) => s.trim())
    .filter(Boolean)
  return parts.length ? parts : [slogan.value]
})

useHead(() => ({ title: '登录 / 注册' }))

useShareMeta(() => ({
  title: `登录 / 注册 · ${siteName.value}`,
  description: `${page.value.welcome || '欢迎回到兰园'}，${page.value.desc || '登录后可留痕、收藏与留言'}`
}))

const route = useRoute()
const tab = ref('login')
const loading = ref(false)

const loginForm = reactive({ username: '', password: '' })
const registerForm = reactive({ username: '', password: '', nickname: '' })

async function afterAuth(user) {
  await refreshNuxtData('auth-me')
  showToast({ type: 'success', message: `欢迎，${user.nickname || user.username}` })
  if (user.role === 'admin' || user.role === 'editor') {
    await navigateTo('/admin')
    return
  }
  const redirect = route.query.redirect
  if (typeof redirect === 'string' && redirect.startsWith('/') && !redirect.startsWith('//')) {
    await navigateTo(redirect)
    return
  }
  await navigateTo('/')
}

async function submitLogin() {
  loading.value = true
  try {
    const res = await $fetch('/api/auth/login', {
      method: 'POST',
      body: { username: loginForm.username.trim(), password: loginForm.password }
    })
    await afterAuth(res.user)
  } catch (error) {
    showToast({ type: 'fail', message: error?.data?.message || '登录失败' })
  } finally {
    loading.value = false
  }
}

async function submitRegister() {
  loading.value = true
  try {
    const res = await $fetch('/api/auth/register', {
      method: 'POST',
      body: {
        username: registerForm.username.trim(),
        password: registerForm.password,
        nickname: registerForm.nickname.trim()
      }
    })
    await afterAuth(res.user)
  } catch (error) {
    showToast({ type: 'fail', message: error?.data?.message || '注册失败' })
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="relative">
    <!-- 装饰底图：public/decor/garden-soft.webp（可自行替换） -->
    <div class="decor-garden absolute inset-0 opacity-70" aria-hidden="true" />
    <div class="absolute inset-0 bg-cream/55" aria-hidden="true" />

    <div class="relative mx-auto max-w-md px-4 py-8 md:py-16">
    <span class="pointer-events-none absolute -left-2 -top-4 hidden font-serif-cn text-8xl text-brand-100 select-none md:block">兰</span>
    <OrchidDecor variant="leaves" tone="dark" class="animate-sway pointer-events-none absolute -bottom-10 -right-8 hidden h-52 w-36 opacity-[0.07] lg:block" />

    <div class="ink-wash relative overflow-hidden rounded-2xl border border-brand-100 bg-white p-5 md:p-8">
      <OrchidDecor variant="flower" tone="dark" class="pointer-events-none absolute -right-8 -top-10 h-36 w-36 opacity-[0.05]" />

      <div class="relative flex items-center justify-between gap-3">
        <div class="flex items-center gap-3">
          <OrchidDecor variant="seal" :text="page.seal || '兰'" class="h-11 w-11 text-lg" />
          <div>
            <p class="font-serif-cn text-base font-semibold">{{ page.welcome || '欢迎回到兰园' }}</p>
            <p class="mt-0.5 text-xs text-brand-500">{{ page.desc || '登录后可留痕、收藏与留言' }}</p>
          </div>
        </div>
        <p class="hidden shrink-0 self-center font-serif-cn text-xs leading-none tracking-[0.3em] text-brand-400 md:flex">
          <span v-for="(part, i) in sloganParts" :key="i" class="vertical-text">{{ part }}</span>
        </p>
      </div>

      <div class="ink-divider relative mt-5 w-14" />
      <p class="relative mt-4 text-center font-serif-cn text-xs tracking-[0.25em] text-brand-500">{{ siteName }}</p>

      <van-tabs v-model:active="tab" class="relative mt-5" shrink>
        <van-tab title="登录" name="login">
          <van-form class="mt-2" @submit="submitLogin">
            <van-cell-group inset :border="false">
              <van-field
                v-model="loginForm.username"
                name="username"
                label="账号"
                placeholder="请输入账号"
                :rules="[{ required: true, message: '请输入账号' }]"
              />
              <van-field
                v-model="loginForm.password"
                name="password"
                type="password"
                label="密码"
                placeholder="请输入密码"
                :rules="[{ required: true, message: '请输入密码' }]"
              />
            </van-cell-group>
            <van-button type="primary" block native-type="submit" :loading="loading" class="mt-4">
              登录
            </van-button>
          </van-form>
        </van-tab>

        <van-tab title="注册" name="register">
          <van-form class="mt-2" @submit="submitRegister">
            <van-cell-group inset :border="false">
              <van-field
                v-model="registerForm.username"
                name="username"
                label="账号"
                placeholder="3-20 位字母、数字或下划线"
                :rules="[{ required: true, message: '请输入账号' }]"
              />
              <van-field
                v-model="registerForm.nickname"
                name="nickname"
                label="昵称"
                placeholder="选填，展示用"
              />
              <van-field
                v-model="registerForm.password"
                name="password"
                type="password"
                label="密码"
                placeholder="至少 6 位"
                :rules="[{ required: true, message: '请输入密码' }]"
              />
            </van-cell-group>
            <van-button type="primary" block native-type="submit" :loading="loading" class="mt-4">
              注册并登录
            </van-button>
          </van-form>
        </van-tab>
      </van-tabs>

      <div class="relative mt-5 flex items-center justify-between border-t border-brand-100 pt-4 text-xs text-brand-800/70">
        <NuxtLink to="/" class="hover:text-brand-700">返回首页</NuxtLink>
        <NuxtLink to="/admin/login" class="hover:text-brand-700">后台入口</NuxtLink>
      </div>

      <div class="relative mt-5 flex items-center justify-center gap-3">
        <span class="h-px w-10 bg-brand-200" aria-hidden="true" />
        <p class="font-serif-cn text-xs tracking-[0.25em] text-brand-400">以兰会友 · 静候知音</p>
        <span class="h-px w-10 bg-brand-200" aria-hidden="true" />
      </div>
    </div>
    </div>
  </div>
</template>
