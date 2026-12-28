<script setup>
import { showToast } from 'vant'

const props = defineProps({
  newsId: { type: [String, Number], required: true }
})

const route = useRoute()
const { data: auth } = useAuthMe()
const { settings } = useSiteSettings()
const reviewEnabled = computed(() => settings.value?.comments?.reviewEnabled !== false)

const items = ref([])
const anonymousName = ref('兰友')
const loading = ref(true)
const loadingMore = ref(false)
const hasMore = ref(false)
const page = ref(1)
const pageSize = ref(5)
const totalTop = ref(0)
const submitting = ref(false)
const showForm = ref(false)
const showLoginTip = ref(false)
const anonymousMode = ref(false)
const replyTarget = ref(null)
const form = reactive({ content: '' })
const formEl = ref(null)

const total = computed(() =>
  items.value.reduce((sum, c) => sum + 1 + (c.replies?.length || 0), 0)
)

const isLoggedIn = computed(() => Boolean(auth.value?.user))
const displayName = computed(() =>
  isLoggedIn.value
    ? (auth.value.user.nickname || auth.value.user.username || '兰友')
    : anonymousName.value
)
const displayAvatar = computed(() => (isLoggedIn.value ? auth.value.user.avatar || '' : ''))

function fmtDate(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  if (isNaN(d.getTime())) return ''
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
}

async function loadComments(reset = true) {
  if (reset) { loading.value = true; page.value = 1 } else { loadingMore.value = true }
  try {
    const res = await $fetch(`/api/news/${props.newsId}/comments`, {
      query: { page: page.value }
    })
    const batch = res?.items || []
    items.value = reset ? batch : [...items.value, ...batch]
    hasMore.value = Boolean(res?.hasMore)
    page.value = res?.page || page.value
    pageSize.value = res?.pageSize || pageSize.value
    totalTop.value = res?.total ?? totalTop.value
    if (res?.anonymousName) anonymousName.value = res.anonymousName
  } catch {
    if (reset) {
      items.value = []
      hasMore.value = false
    }
  } finally {
    loading.value = false
    loadingMore.value = false
  }
}

function loadMore() {
  if (!hasMore.value || loadingMore.value) return
  page.value += 1
  loadComments(false)
}

function focusForm(selector) {
  nextTick(() => {
    formEl.value?.scrollIntoView?.({ behavior: 'smooth', block: 'center' })
    formEl.value?.querySelector?.(selector)?.focus?.()
  })
}

function revealForm(selector) {
  if (!isLoggedIn.value && !anonymousMode.value) {
    showLoginTip.value = true
    return
  }
  showForm.value = true
  focusForm(selector)
}

function openForm() {
  revealForm('textarea')
}

function closeForm() {
  showForm.value = false
  replyTarget.value = null
}

function startReply(targetId, replyTo, label) {
  replyTarget.value = { targetId, replyTo, label: label || replyTo }
  revealForm('textarea')
}

function cancelReply() {
  replyTarget.value = null
}

function goLogin() {
  showLoginTip.value = false
  navigateTo({ path: '/login', query: { redirect: route.fullPath } })
}

function skipLogin() {
  showLoginTip.value = false
  anonymousMode.value = true
  showForm.value = true
  focusForm('textarea')
}

async function onSubmit() {
  if (submitting.value) return
  const content = form.content.trim()
  if (content.length < 2) {
    showToast('请填写评论内容')
    return
  }
  submitting.value = true
  try {
    const res = await $fetch(`/api/news/${props.newsId}/comments`, {
      method: 'POST',
      body: {
        content,
        parent_id: replyTarget.value?.targetId || null,
        source: 'web'
      }
    })
    showToast({ type: 'success', message: res?.message || (reviewEnabled.value ? '评论已提交，审核通过后显示' : '评论发布成功') })
    form.content = ''
    replyTarget.value = null
    showForm.value = false
    await loadComments()
  } catch (e) {
    showToast(e?.data?.message || '提交失败，请稍后重试')
  } finally {
    submitting.value = false
  }
}

onMounted(() => {
  loadComments()
})
</script>

<template>
  <section class="relative mt-2 md:mt-6">
    <div class="mb-0 md:mb-4 flex items-center justify-between gap-2">
      <h2 class="flex items-center gap-2 font-serif-cn text-base font-semibold text-brand-900">
        <span class="h-4 w-px bg-gold-500" aria-hidden="true" />
        评论
        <span v-if="totalTop || total" class="text-xs font-normal text-brand-500">({{ totalTop || total }})</span>
      </h2>
      <button v-if="!showForm" type="button"
        class="tap-text flex items-center gap-1 rounded-full border border-brand-200 bg-white px-3 py-1.5 text-xs text-brand-700 hover:border-brand-400"
        @click="openForm">
        <van-icon name="comment-o" size="14" /> 发布评论
      </button>
    </div>

    <!-- 发表评论 / 回复表单：昵称由登录身份或 IP 地区自动生成，不可手动修改 -->
    <div v-if="showForm" ref="formEl"
      class="ink-wash relative rounded-2xl border border-brand-100 bg-white/80 p-4 md:p-6">
      <div v-if="replyTarget"
        class="mb-3 flex items-center justify-between rounded-lg bg-brand-50 px-3 py-2 text-xs text-brand-700">
        <span>回复 {{ replyTarget.label }}</span>
        <button type="button" class="tap-text text-brand-500 hover:text-brand-800" @click="cancelReply">取消</button>
      </div>
      <div class="mb-3 flex items-center justify-between gap-2 rounded-lg bg-brand-50/70 px-3 py-2">
        <div class="flex min-w-0 items-center gap-2">
          <img v-if="displayAvatar" :src="displayAvatar" alt="头像" class="h-7 w-7 shrink-0 rounded-full object-cover" />
          <span v-else
            class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-100 font-serif-cn text-xs text-brand-700">
            {{ String(displayName || '兰').slice(0, 1) }}
          </span>
          <span class="truncate text-sm font-medium text-brand-900">{{ displayName }}</span>
          <van-tag v-if="isLoggedIn" plain size="mini" type="primary">已登录</van-tag>
          <van-tag v-else plain size="mini">匿名 · IP 地区生成</van-tag>
        </div>
        <button v-if="!isLoggedIn" type="button" class="tap-text shrink-0 text-xs text-brand-600"
          @click="goLogin">登录</button>
      </div>
      <van-form @submit="onSubmit">
        <van-cell-group :border="false" class="p-0">
          <van-field v-model="form.content" name="content" type="textarea" rows="3" autosize maxlength="1000"
            show-word-limit
            :placeholder="replyTarget ? `回复 ${replyTarget.label}…` : (reviewEnabled ? '说说您的看法，审核通过后显示' : '说说您的看法…')"
            :rules="[{ required: true, message: '请填写评论内容' }]" />
        </van-cell-group>
        <div class="mt-2 flex justify-end gap-2">
          <van-button size="small" plain @click="closeForm">取消</van-button>
          <van-button type="primary" size="small" native-type="submit" :loading="submitting">
            {{ replyTarget ? '发表回复' : '发表评论' }}
          </van-button>
        </div>
      </van-form>
      <p v-if="reviewEnabled" class="mt-2 text-center text-xs text-brand-400">评论需审核通过后公开显示，感谢理解</p>
    </div>

    <!-- 未登录温馨提示：可跳过继续匿名评论 -->
    <van-popup v-model:show="showLoginTip" position="center" round class="w-[min(90vw,360px)] p-6">
      <div class="text-center">
        <div class="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand-50 text-brand-700">
          <van-icon name="user-o" size="24" />
        </div>
        <h3 class="mt-3 font-serif-cn text-base font-semibold text-brand-900">欢迎留下您的看法</h3>
        <p class="mt-2 text-xs leading-6 text-brand-800/65">
          登录后评论将展示您的昵称与头像；也可以跳过，以「{{ anonymousName }}」的身份匿名发表，昵称将根据 IP 所在地区自动生成。
        </p>
        <div class="mt-5 flex gap-2">
          <van-button size="small" plain class="flex-1" @click="skipLogin">跳过，匿名评论</van-button>
          <van-button size="small" type="primary" class="flex-1" @click="goLogin">立即登录</van-button>
        </div>
      </div>
    </van-popup>

    <!-- 评论列表 -->
    <div class="relative mt-2">
      <van-loading v-if="loading" class="py-4" vertical>加载评论中…</van-loading>
      <van-empty v-else-if="!items.length" class="py-0" description="暂无评论，欢迎留下第一条看法" />

      <div v-else class="space-y-2 md:space-y-4">
        <div v-for="c in items" :key="c.id" class="rounded-xl border border-brand-100 bg-white/75 p-2 md:p-5">
          <div class="flex items-center  gap-2  px-1">
            <div class="flex min-w-0 items-center  w-full">
              <div class="flex-none w-14">
                <img v-if="c.avatar" :src="c.avatar" alt="头像" class="h-12 w-12 shrink-0 rounded-full object-cover" />
                <span v-else
                  class="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand-100 font-serif-cn text-xl text-brand-700">
                  {{ String(c.author || '兰').slice(0, 1) }}
                </span>
              </div>
              <div class="w-full flex-1 ">
                <div class="flex justify-between items-center ">
                  <span class="truncate text-sm font-medium text-brand-900">{{ c.author }}</span>
                  <div class="flex shrink-0  items-center gap-2">
                    <span class=" text-xs text-brand-400">{{ fmtDate(c.created_at) }}</span>
                    <div class=" text-right">
                      <button type="button" class="tap-text text-xs text-brand-600 hover:underline"
                        @click="startReply(c.id, '', c.author)">
                        回复
                      </button>
                    </div>
                  </div>
                </div>
                <p class="whitespace-pre-wrap wrap-break-words font-serif-cn text-sm leading-7 text-brand-900/85">
                  {{
                    c.content }}</p>

              </div>
            </div>


          </div>
         

          <!-- 子回复 -->
          <div v-if="c.replies?.length" class="mt-2 space-y-2 border-l-2 border-brand-200 pl-3 md:pl-4">
            <div v-for="r in c.replies" :key="r.id" class="rounded bg-brand-50 px-2 py-0">
              <div class="flex items-center justify-between gap-2">
                <div class="flex min-w-0 items-center gap-1.5 text-xs">
                  <img v-if="r.avatar" :src="r.avatar" alt="头像" class="h-5 w-5 shrink-0 rounded-full object-cover" />
                  <span class="font-medium text-brand-900">{{ r.author }}</span>
                  <span v-if="r.reply_to" class="text-brand-500">回复 @{{ r.reply_to }}</span>
                </div>
                <div class="flex shrink-0  items-center gap-2 ">
                  <span class=" text-xs text-brand-400">{{ fmtDate(r.created_at) }}</span>
                  <div class=" text-right">
                    <button type="button" class="tap-text text-xs text-brand-600 hover:underline"
                      @click="startReply(r.id, r.author)">
                      回复
                    </button>
                  </div>
                </div>

              </div>
              <p class=" whitespace-pre-wrap wrap-break-words font-serif-cn text-sm leading-6 text-brand-900/85">{{
                r.content }}</p>

            </div>
          </div>
        </div>
      </div>

      <!-- 分批加载：首次加载后台设置的条数，点击「加载更多」获取下一批 -->
      <div v-if="hasMore" class="mt-5 text-center">
        <van-button size="small" plain :loading="loadingMore" @click="loadMore">
          <!-- {{ loadingMore ? '加载中…' : `加载更多（每次 ${pageSize} 条）` }} -->
          {{ loadingMore ? '加载中…' : `加载更多评论` }}
        </van-button>
      </div>
      <p v-else-if="totalTop > pageSize" class="mt-4 text-center text-xs text-brand-400">已显示全部 {{ totalTop }} 条评论</p>
    </div>
  </section>
</template>
