<script setup>
import { showToast } from 'vant'

useHead({ title: '联系我们 · 蜀杨兰园' })

const route = useRoute()
const orchidName = computed(() => (route.query.orchid ? String(route.query.orchid) : ''))
const form = reactive({
  name: '',
  phone: '',
  message: orchidName.value ? `我想咨询「${orchidName.value}」的价格与购买事宜。` : ''
})

function onSubmit() {
  showToast('留言功能待接入后端')
}
</script>

<template>
  <div>
    <PageBanner
      eyebrow="CONTACT"
      title="联系我们"
      desc="参观、选苗或合作，欢迎留下联系方式。表单提交将在后续接入留言接口。"
    />

    <div class="mx-auto grid max-w-6xl gap-6 px-4 py-8 md:grid-cols-2 md:px-6 md:py-12">
      <div class="rounded-2xl border border-brand-100 bg-white p-5 md:p-6">
        <h2 class="text-base font-medium">留言</h2>
        <van-form class="mt-4" @submit="onSubmit">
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
            />
          </van-cell-group>
          <van-button type="primary" block native-type="submit" class="mt-4">提交留言</van-button>
        </van-form>
      </div>

      <div class="space-y-3">
        <div class="rounded-2xl border border-brand-100 bg-white p-5 md:p-6">
          <h2 class="text-base font-medium">联系方式</h2>
          <van-cell-group :border="false" class="mt-2">
            <van-cell title="地址" value="四川 · 蜀杨兰园" />
            <van-cell title="电话" value="待补充" />
            <van-cell title="邮箱" value="待补充" />
            <van-cell title="到访" value="请提前预约" />
          </van-cell-group>
        </div>
        <div class="flex aspect-video items-center justify-center rounded-2xl border border-brand-100 bg-brand-50 text-xs text-brand-400">
          地图占位（后续接入地图组件）
        </div>
      </div>
    </div>
  </div>
</template>
