<script setup>
import { showToast } from 'vant'

useHead({ title: '联系我们' })

const { settings } = useSiteSettings()
const contact = computed(() => settings.value?.contact || {})

useShareMeta(() => ({
  title: `${contact.value.title || '联系我们'} · ${settings.value?.siteName || '蜀杨兰园'}`,
  description: contact.value.desc || settings.value?.seoDescription || ''
}))

const route = useRoute()
const orchidName = computed(() => (route.query.orchid ? String(route.query.orchid) : ''))
const form = reactive({
  name: '',
  phone: '',
  message: orchidName.value ? `我想咨询「${orchidName.value}」的价格与购买事宜。` : ''
})
const submitting = ref(false)

async function onSubmit() {
  if (submitting.value) return
  submitting.value = true
  try {
    await $fetch('/api/messages', {
      method: 'POST',
      body: {
        name: form.name.trim(),
        phone: form.phone.trim(),
        message: form.message.trim(),
        orchid_name: orchidName.value,
        source: 'web'
      }
    })
    showToast({ type: 'success', message: '留言已提交，园主会尽快查看' })
    form.message = ''
    form.name = ''
    form.phone = ''
  } catch (e) {
    showToast(e?.data?.message || '提交失败，请稍后重试')
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <div>
    <PageBanner
      :eyebrow="contact.eyebrow || 'CONTACT'"
      :title="contact.title || '联系我们'"
      :desc="contact.desc"
    />

    <div class="relative mx-auto grid max-w-6xl gap-6 px-4 py-8 md:grid-cols-2 md:gap-10 md:px-6 md:py-14">
      <!-- 装饰底纹 -->
      <div class="decor-section pointer-events-none absolute inset-0 opacity-45" aria-hidden="true" />
      <div class="pointer-events-none absolute inset-0 bg-cream/45" aria-hidden="true" />

      <!-- 留言表单 -->
      <div class="ink-wash relative overflow-hidden rounded-2xl border border-brand-100 bg-white p-5 md:p-8">
        <OrchidDecor variant="leaves" tone="dark" class="pointer-events-none absolute -bottom-8 -left-6 h-32 w-24 opacity-[0.05]" />
        <h2 class="relative font-serif-cn text-lg font-medium">留言</h2>
        <p class="relative mt-1 font-serif-cn text-xs tracking-[0.25em] text-brand-400">LEAVE A MESSAGE</p>
        <div class="ink-divider relative mt-4 w-14" />
        <van-form class="relative mt-6" @submit="onSubmit">
          <van-cell-group inset :border="false">
            <van-field v-model="form.name" name="name" label="称呼" placeholder="怎么称呼您" :rules="[{ required: true, message: '请填写称呼' }]" />
            <van-field v-model="form.phone" name="phone" label="电话" placeholder="方便联系的电话" />
            <van-field
              v-model="form.message"
              name="message"
              label="留言"
              type="textarea"
              rows="3"
              autosize
              placeholder="想了解的品种或养护问题"
              :rules="[{ required: true, message: '请填写留言内容' }]"
            />
          </van-cell-group>
          <van-button type="primary" block native-type="submit" :loading="submitting" class="mt-5">提交留言</van-button>
        </van-form>
        <p class="relative mt-4 flex items-center justify-center gap-2 text-center font-serif-cn text-xs tracking-widest text-brand-400">
          <OrchidDecor variant="seal" text="契" class="h-7 w-7 text-xs" />
          以兰会友，静候知音
        </p>
      </div>

      <!-- 联系方式 -->
      <div class="space-y-4">
        <div class="relative overflow-hidden rounded-2xl border border-brand-100 bg-white p-5 md:p-8">
          <OrchidDecor variant="flower" tone="dark" class="pointer-events-none absolute -right-6 -top-8 h-32 w-32 opacity-[0.05]" />
          <span class="absolute right-6 top-3 font-serif-cn text-6xl text-brand-100 select-none">契</span>
          <h2 class="relative font-serif-cn text-lg font-medium">联系方式</h2>
          <div class="ink-divider relative mt-3 w-14" />
          <ul class="relative mt-5 space-y-4 text-sm text-brand-800/80">
            <li v-if="contact.address" class="flex gap-3"><van-icon name="location-o" class="mt-0.5 shrink-0 text-brand-500" /> {{ contact.address }}</li>
            <li v-if="contact.phone" class="flex gap-3"><van-icon name="phone-o" class="mt-0.5 shrink-0 text-brand-500" /> {{ contact.phone }}</li>
            <li v-if="contact.email && contact.email !== '待补充'" class="flex gap-3"><van-icon name="envelop-o" class="mt-0.5 shrink-0 text-brand-500" /> {{ contact.email }}</li>
            <li v-if="contact.wechat" class="flex gap-3"><van-icon name="chat-o" class="mt-0.5 shrink-0 text-brand-500" /> {{ contact.wechat }}</li>
            <li v-if="contact.visitNote" class="flex gap-3"><van-icon name="clock-o" class="mt-0.5 shrink-0 text-brand-500" /> {{ contact.visitNote }}</li>
          </ul>
        </div>

        <!-- 地图位 -->
        <div class="ink-wash relative flex aspect-[4/3] flex-col items-center justify-center overflow-hidden rounded-2xl border border-brand-100 bg-brand-50/50 md:aspect-[3/2]">
          <OrchidDecor variant="pot" tone="dark" class="absolute -bottom-6 h-32 w-36 opacity-[0.08]" />
          <OrchidDecor variant="grid" tone="dark" class="absolute inset-0 h-full w-full opacity-[0.05]" />
          <van-icon name="location-o" size="32" class="relative text-brand-300" />
          <p class="relative mt-2 font-serif-cn text-sm text-brand-500">蜀中兰园 · 静候知音</p>
          <p class="relative mt-1 text-xs text-brand-800/65">{{ contact.address }}</p>
        </div>

        <!-- 前往方式 -->
        <div class="rounded-2xl border border-brand-100 bg-cream/70 px-4 py-4 md:px-6 md:py-5">
          <p class="font-serif-cn text-sm font-medium text-brand-800">到访贴士</p>
          <ul class="mt-3 space-y-2 text-xs leading-relaxed text-brand-800/78">
            <li class="flex gap-2"><span class="text-gold-600">·</span> 参观请提前电话或微信预约，以便园主备好茶点与当季花苗。</li>
            <li class="flex gap-2"><span class="text-gold-600">·</span> 园内可看苗、闻香、赏花，欢迎爱兰之人同坐品茗。</li>
          </ul>
        </div>
      </div>
    </div>
  </div>
</template>
