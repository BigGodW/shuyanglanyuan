<script setup>
definePageMeta({ layout: 'admin', middleware: 'admin-auth' })

useHead({ title: '站点设置 · 蜀杨兰园后台' })

const requestFetch = useRequestFetch()

const { data: staff } = await useStaffUser()
const isAdmin = computed(() => staff.value?.role === 'admin')

const { data: config } = await useAsyncData('admin-config', async () => {
  if (!isAdmin.value) return null
  try {
    return await requestFetch('/api/admin/config')
  } catch {
    return null
  }
})

const { data: health } = await useAsyncData('admin-settings-health', () =>
  requestFetch('/api/health')
)
</script>

<template>
  <div class="space-y-5">
    <header>
      <h1 class="text-xl font-semibold md:text-2xl">站点设置</h1>
      <p class="mt-1 text-xs text-brand-800/55">运行配置概览（敏感字段已隐藏），后续在此维护站点信息</p>
    </header>

    <van-notice-bar
      v-if="!isAdmin"
      left-icon="info-o"
      text="站点设置仅管理员可查看，当前账号权限不足。"
      class="rounded-lg"
    />

    <template v-if="isAdmin">
      <section class="rounded-xl border border-brand-100 bg-white p-4 md:p-5">
        <h2 class="text-sm font-medium">数据库</h2>
        <van-cell-group :border="false" class="mt-2">
          <van-cell title="主机" :value="`${config?.db?.host}:${config?.db?.port}`" />
          <van-cell title="数据库" :value="config?.db?.database" />
          <van-cell title="连接状态">
            <template #value>
              <van-tag :type="health?.db?.ok ? 'success' : 'danger'">
                {{ health?.db?.ok ? '正常' : '异常' }}
              </van-tag>
            </template>
          </van-cell>
        </van-cell-group>
      </section>

      <section class="rounded-xl border border-brand-100 bg-white p-4 md:p-5">
        <h2 class="text-sm font-medium">七牛云存储</h2>
        <van-cell-group :border="false" class="mt-2">
          <van-cell title="空间" :value="config?.qiniu?.bucket" />
          <van-cell title="访问域名" :value="config?.qiniu?.domain" />
          <van-cell title="存储区域" :value="config?.qiniu?.zone" />
          <van-cell title="AccessKey" :value="`****${config?.qiniu?.accessKeyTail || ''}`" />
        </van-cell-group>
      </section>

      <section class="rounded-xl border border-brand-100 bg-white p-4 md:p-5">
        <h2 class="text-sm font-medium">当前账号</h2>
        <van-cell-group :border="false" class="mt-2">
          <van-cell title="账号" :value="staff?.username" />
          <van-cell title="昵称" :value="staff?.nickname || '—'" />
          <van-cell title="角色" :value="staff?.role === 'admin' ? '管理员' : '编辑'" />
        </van-cell-group>
      </section>
    </template>
  </div>
</template>
