<script setup>
import { showToast } from 'vant'

definePageMeta({ layout: false })

useHead({ title: '登录 · 蜀杨兰园后台' })

const route = useRoute()
const form = reactive({ username: '', password: '' })
const loading = ref(false)

async function onSubmit() {
  loading.value = true
  try {
    await $fetch('/api/admin/login', { method: 'POST', body: { ...form } })
    showToast({ type: 'success', message: '登录成功' })
    await refreshNuxtData('admin-me')
    const redirect = String(route.query.redirect || '/admin')
    await navigateTo(redirect, { external: false })
  } catch (error) {
    showToast({ type: 'fail', message: error?.data?.message || '登录失败' })
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="relative flex min-h-screen items-center justify-center bg-brand-900 px-4">
    <!-- 装饰底图：public/decor/footer-ink.webp（可自行替换） -->
    <div class="decor-footer absolute inset-0 opacity-90" aria-hidden="true" />
    <div class="absolute inset-0 bg-brand-900/60" aria-hidden="true" />

    <div class="relative w-full max-w-sm rounded-2xl bg-cream p-6 shadow-xl md:p-8">
      <div class="flex items-center gap-3">
        <span class="flex h-10 w-10 items-center justify-center rounded-full bg-brand-700 text-sm text-cream">
          兰
        </span>
        <div>
          <p class="text-base font-semibold">蜀杨兰园</p>
          <p class="text-xs tracking-widest text-brand-500">管理后台</p>
        </div>
      </div>

      <van-form class="mt-6" @submit="onSubmit">
        <van-cell-group inset :border="false">
          <van-field
            v-model="form.username"
            name="username"
            label="账号"
            placeholder="请输入管理员账号"
            :rules="[{ required: true, message: '请输入账号' }]"
          />
          <van-field
            v-model="form.password"
            name="password"
            type="password"
            label="密码"
            placeholder="请输入密码"
            :rules="[{ required: true, message: '请输入密码' }]"
          />
        </van-cell-group>

        <van-button type="primary" block native-type="submit" :loading="loading" class="mt-5">
          登录
        </van-button>
      </van-form>

      <div class="mt-4 flex items-center justify-between text-xs text-brand-800/50">
        <NuxtLink to="/" class="hover:text-brand-700">返回官网</NuxtLink>
        <span>管理员 / 编辑账号可登录</span>
      </div>
    </div>
  </div>
</template>
