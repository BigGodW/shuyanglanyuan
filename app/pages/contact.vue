<script setup>
import { showToast } from 'vant'

useHead({ title: '联系我们' })

const { settings } = useSiteSettings()
const contact = computed(() => settings.value?.contact || {})

useShareMeta(() => ({
  title: `${contact.value.title || '联系我们'} · ${settings.value?.siteName || '蜀杨兰园'}`,
  description: contact.value.desc || settings.value?.seoDescription || ''
}))

// 高德地图 POI 定位：iframe 嵌入高德地点页，点击「高德导航」唤起高德 App / 网页导航
const mapEmbedUrl = computed(() => {
  const id = String(contact.value.amapPoiId || '').trim()
  const lng = String(contact.value.longitude || '').trim()
  const lat = String(contact.value.latitude || '').trim()
  if (!id || !lng || !lat) return ''
  const query = [
    `id=${encodeURIComponent(id)}`,
    `name=${encodeURIComponent(String(contact.value.amapName || '').trim())}`,
    `lng=${encodeURIComponent(lng)}`,
    `lat=${encodeURIComponent(lat)}`,
    `address=${encodeURIComponent(String(contact.value.amapAddress || '').trim())}`,
    'source=poi_detail',
    'platform=pc'
  ].join('&')
  return `https://gaode.com/ssr/embed/place?${query}`
})
const navigationUrl = computed(() => {
  const lng = String(contact.value.longitude || '').trim()
  const lat = String(contact.value.latitude || '').trim()
  const name = encodeURIComponent(
    String(contact.value.amapName || contact.value.mapName || settings.value?.siteName || '蜀杨兰园').trim()
  )
  if (lng && lat) {
    return `https://uri.amap.com/navigation?to=${lng},${lat},${name}&mode=car&src=shuyanglanyuan&coordinate=gaode&callnative=1`
  }
  const address = String(contact.value.address || '').trim()
  if (address) {
    return `https://uri.amap.com/search?keyword=${encodeURIComponent(address)}&src=shuyanglanyuan&callnative=1`
  }
  return 'https://uri.amap.com/'
})

function openNavigation() {
  if (import.meta.client) window.open(navigationUrl.value, '_blank', 'noopener,noreferrer')
}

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
          <OrchidDecor variant="seal" text="籣" class="h-7 w-7 text-xs" />
          以兰会友，静候知音
        </p>
      </div>

      <!-- 联系方式 -->
      <div class="space-y-4">
        <div class="relative overflow-hidden rounded-2xl border border-brand-100 bg-white p-5 md:p-8">
          <OrchidDecor variant="flower" tone="dark" class="pointer-events-none absolute -right-6 -top-8 h-32 w-32 opacity-[0.05]" />
          <span class="absolute right-6 top-3 font-serif-cn text-6xl text-brand-100 select-none">籣</span>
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

        <!-- 高德地图 POI 定位：桌面嵌入高德地点页，移动端用定位卡片一键唤起高德导航
             注：高德 PC 嵌入页带 width=device-width，部分手机 WebView 会把跨域 iframe 内视口按 1/DPR 缩小，
             导致地图缩在左上角，故移动端不走 iframe，直接点击卡片唤起高德导航 -->
        <div class="ink-wash relative aspect-4/3 overflow-hidden rounded-2xl border border-brand-100 bg-brand-50/50 md:aspect-3/2">
          <iframe
            v-if="mapEmbedUrl"
            :src="mapEmbedUrl"
            style="border:0;position:absolute;inset:0;width:100%;height:100%"
            loading="lazy"
            allowfullscreen
            referrerpolicy="strict-origin-when-cross-origin"
            title="蜀杨兰园高德地图定位"
            class="hidden md:block"
          />
          <button
            v-if="mapEmbedUrl"
            type="button"
            class="absolute inset-0 flex w-full flex-col items-center justify-center md:hidden"
            @click="openNavigation"
          >
            <OrchidDecor variant="pot" tone="dark" class="absolute -bottom-6 h-32 w-36 opacity-[0.08]" />
            <OrchidDecor variant="grid" tone="dark" class="absolute inset-0 h-full w-full opacity-[0.05]" />
            <span class="relative flex h-12 w-12 items-center justify-center rounded-full border border-brand-200 bg-white shadow-sm">
              <van-icon name="location-o" size="26" class="text-brand-500" />
            </span>
            <p class="relative mt-3 font-serif-cn text-sm font-medium text-brand-700">{{ contact.amapName || settings?.siteName || '蜀杨兰园' }}</p>
            <p class="relative mt-1 text-xs text-brand-800/65">{{ contact.amapAddress || contact.address }}</p>
            <span class="relative mt-3 inline-flex items-center gap-1 rounded-full border border-brand-200 bg-white px-3 py-1 text-xs text-brand-700">
              <van-icon name="guide-o" size="13" /> 点击使用高德地图导航
            </span>
          </button>
          <button
            v-else
            type="button"
            class="absolute inset-0 flex w-full flex-col items-center justify-center"
            @click="openNavigation"
          >
            <OrchidDecor variant="pot" tone="dark" class="absolute -bottom-6 h-32 w-36 opacity-[0.08]" />
            <OrchidDecor variant="grid" tone="dark" class="absolute inset-0 h-full w-full opacity-[0.05]" />
            <van-icon name="location-o" size="32" class="relative text-brand-300" />
            <p class="relative mt-2 font-serif-cn text-sm text-brand-500">蜀中兰园 · 静候知音</p>
            <p class="relative mt-1 text-xs text-brand-800/65">{{ contact.address }}</p>
            <span class="relative mt-3 inline-flex items-center gap-1 rounded-full border border-brand-200 bg-white px-3 py-1 text-xs text-brand-700">
              <van-icon name="guide-o" size="13" /> 点击使用高德地图导航
            </span>
          </button>
          <button
            v-if="mapEmbedUrl"
            type="button"
            class="absolute bottom-3 right-3 z-10 hidden items-center gap-1 rounded-full border border-brand-100 bg-white/95 px-3 py-1.5 text-xs text-brand-700 shadow-sm hover:bg-white md:flex"
            @click="openNavigation"
          >
            <van-icon name="guide-o" size="14" /> 高德导航
          </button>
        </div>

        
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
</template>
