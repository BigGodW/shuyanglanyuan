<script setup>
useHead({ title: '兰园故事 · 蜀杨兰园' })

const milestones = [
  { year: '2004', text: '于自家小院引种第一批春兰，兰园雏形初现。' },
  { year: '2012', text: '建成第一座标准化兰棚，开始系统化培育蕙兰。' },
  { year: '2019', text: '发起本地兰友雅集，连续多年参与区域性兰展。' },
  { year: '现在', text: '线上展示与兰文化传播同步推进，期待与更多知音相遇。' }
]
</script>

<template>
  <div>
    <PageBanner
      eyebrow="ABOUT US"
      title="兰园故事"
      desc="一方兰园，二十年光阴。这里记录蜀杨兰园与兰草相伴的来时路。"
    />

    <div class="mx-auto max-w-6xl px-4 py-10 md:px-6 md:py-16">
      <div class="grid gap-8 md:grid-cols-3">
        <div class="md:col-span-2">
          <div class="rounded-2xl border border-brand-100 bg-white p-5 text-sm leading-7 text-brand-800/80 md:p-8">
            <p>
              蜀杨兰园以国兰栽培为主业，兼顾兰文化推广。园内现有春兰、蕙兰、建兰、寒兰等多个品类，
              从引种、翻盆、控水到花期管理，均遵循传统经验并结合本地气候逐步调整。
            </p>
            <p class="mt-4">
              本页为项目骨架阶段的静态内容，后续接入内容管理后台后，可由管理员直接维护。
            </p>
          </div>

          <ol class="mt-6 space-y-3">
            <li
              v-for="item in milestones"
              :key="item.year"
              class="flex gap-4 rounded-xl border border-brand-100 bg-cream px-4 py-4"
            >
              <span class="w-14 shrink-0 text-sm font-semibold text-brand-600">{{ item.year }}</span>
              <span class="text-sm leading-relaxed text-brand-800/80">{{ item.text }}</span>
            </li>
          </ol>
        </div>

        <aside class="rounded-2xl border border-brand-100 bg-white p-5 md:p-6">
          <h2 class="text-base font-medium">兰园信息</h2>
          <van-cell-group :border="false" class="mt-2">
            <van-cell title="所在地" value="四川" />
            <van-cell title="主营" value="国兰培育" />
            <van-cell title="开放方式" value="预约参观" />
            <van-cell title="内容状态" value="骨架占位" />
          </van-cell-group>
          <van-button type="primary" block class="mt-4" to="/contact">预约到访</van-button>
        </aside>
      </div>
    </div>
  </div>
</template>
