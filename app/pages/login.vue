<script setup>
import { showToast } from 'vant'

useHead({ title: '登录 / 注册 · 蜀杨兰园' })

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
  <div class="mx-auto max-w-md px-4 py-10 md:py-16">
    <div class="rounded-2xl border border-brand-100 bg-white p-6 md:p-8">
      <div class="flex items-center gap-3">
        <span class="flex h-10 w-10 items-center justify-center rounded-full bg-brand-700 text-sm text-cream">
          兰
        </span>
        <div>
          <p class="text-base font-semibold">欢迎回到蜀杨兰园</p>
          <p class="text-xs text-brand-500">登录后可留痕、收藏与留言</p>
        </div>
      </div>

      <van-tabs v-model:active="tab" class="mt-5" shrink>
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

      <div class="mt-4 flex items-center justify-between text-xs text-brand-800/50">
        <NuxtLink to="/" class="hover:text-brand-700">返回首页</NuxtLink>
        <NuxtLink to="/admin/login" class="hover:text-brand-700">后台入口</NuxtLink>
      </div>
    </div>
  </div>
</template>
