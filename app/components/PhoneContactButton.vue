<script setup>
/**
 * 全站悬浮客服电话按钮。
 * 号码取自站点设置 contact.phone（后台「联系方式」中配置），点击直接唤起拨号；
 * 未配置号码时退化为跳转联系页，避免出现「点了没反应」的入口。
 */
const { settings } = useSiteSettings()

const visible = computed(() => settings.value?.contact?.showPhoneContact !== false)
const phone = computed(() => (settings.value?.contact?.phone || '').trim())

// tel: 仅保留数字、+、*、#、逗号与分号（后两者为部分机型的拨号停顿符）
const telHref = computed(() => {
  if (!phone.value) return '/contact'
  const dial = phone.value.replace(/[^\d+*#,;]/g, '')
  return dial ? `tel:${dial}` : '/contact'
})

const label = computed(() => (phone.value ? `拨打客服电话 ${phone.value}` : '联系客服'))
</script>

<template>
  <a v-if="visible" :href="telHref" :aria-label="label" :title="label" class="phone-fab">
    <span class="phone-fab__label" aria-hidden="true">{{ phone || '联系客服' }}</span>
    <span class="phone-fab__body">
      <span class="phone-fab__pulse" aria-hidden="true" />
      <van-icon name="phone-o" class="phone-fab__icon" />
    </span>
  </a>
</template>
