<script setup>
import { showToast } from 'vant'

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

const { settings } = useSiteSettings()

// 编辑副本，避免直接改全局状态
const form = reactive({})
const loading = ref(true)
const saving = ref(false)

const THEMES = [
  { key: 'empty-valley', name: '空谷幽兰', desc: '青绿雅致 · 默认主题', colors: ['#3c6a50', '#c9a45c', '#faf8f3'] },
  { key: 'ink-fragrance', name: '墨韵兰香', desc: '水墨黑金 · 沉稳大气', colors: ['#2b2b2f', '#b08d4f', '#f5f2ea'] },
  { key: 'pure-heart', name: '素心雅集', desc: '暖米素雅 · 温润含蓄', colors: ['#7a6a58', '#b98a5a', '#faf6ef'] }
]

function replaceForm(src) {
  for (const key of Object.keys(form)) delete form[key]
  Object.assign(form, JSON.parse(JSON.stringify(src || {})))
  // 为所有嵌套对象/数组兜底初始化，避免字段缺失时模板读取报错
  const objKeys = ['hero', 'intro', 'about', 'contact', 'footer', 'products', 'news', 'login', 'homepage', 'comments']
  for (const key of objKeys) {
    if (!form[key] || typeof form[key] !== 'object' || Array.isArray(form[key])) form[key] = {}
  }
  form.features = Array.isArray(form.features) ? form.features : []
  form.banners = Array.isArray(form.banners) ? form.banners : []
  form.homepage.featuredOrchids = Number(form.homepage.featuredOrchids) || 4
  form.homepage.featuredNews = Number(form.homepage.featuredNews) || 3
  form.comments.reviewEnabled = form.comments.reviewEnabled !== false
  form.comments.pageSize = Number(form.comments.pageSize) || 5
  form.products.pageSize = Number(form.products.pageSize) || 12
  form.news.pageSize = Number(form.news.pageSize) || 9
  form.contact.showPhoneContact = form.contact.showPhoneContact !== false
  form.about.milestones = Array.isArray(form.about.milestones) ? form.about.milestones : []
  form.about.info = Array.isArray(form.about.info) ? form.about.info : []
  form.about.story = Array.isArray(form.about.story) ? form.about.story : []
}

async function loadSettings() {
  if (!isAdmin.value) return
  loading.value = true
  try {
    const data = await requestFetch('/api/admin/site')
    replaceForm(data?.settings)
    // 同步到全局，便于后台预览
    settings.value = data?.settings || settings.value
  } catch {
    replaceForm(null)
    showToast({ type: 'fail', message: '站点设置加载失败' })
  } finally {
    loading.value = false
  }
}

await loadSettings()

const tabs = [
  { key: 'basic', label: '基本信息', icon: 'setting-o' },
  { key: 'theme', label: '主题外观', icon: 'flower-o' },
  { key: 'home', label: '首页内容', icon: 'home-o' },
  { key: 'about', label: '兰园故事', icon: 'manager-o' },
  { key: 'pages', label: '页面文案', icon: 'notes-o' },
  { key: 'load', label: '加载数量', icon: 'list' },
  { key: 'contact', label: '联系方式', icon: 'phone-o' },
  { key: 'footer', label: '页脚与 SEO', icon: 'notes-o' }
]
const activeTab = ref('basic')

async function save() {
  if (saving.value) return
  saving.value = true
  try {
    const res = await $fetch('/api/admin/site', { method: 'PUT', body: { settings: form } })
    settings.value = res.settings
    await useSiteSettings().applyTheme()
    showToast({ type: 'success', message: '已保存，前台已更新' })
  } catch (e) {
    showToast({ type: 'fail', message: e?.data?.message || '保存失败' })
  } finally {
    saving.value = false
  }
}

function previewTheme(key) {
  form.theme = key
  if (import.meta.client) document.documentElement.setAttribute('data-theme', key)
}

function addFeature() {
  form.features.push({ title: '', desc: '', icon: 'flower-o' })
}
function removeFeature(i) {
  form.features.splice(i, 1)
}

const bannerPicker = ref(false)
const bannerIndex = ref(-1)

function addBanner() {
  form.banners.push({ title: '', subtitle: '', image: '', link: '', status: 'active' })
}
function removeBanner(i) {
  form.banners.splice(i, 1)
}
function moveBanner(i, delta) {
  const target = i + delta
  if (target < 0 || target >= form.banners.length) return
  const current = form.banners[i]
  form.banners[i] = form.banners[target]
  form.banners[target] = current
}
function openBannerPicker(i) {
  bannerIndex.value = i
  bannerPicker.value = true
}
function pickBannerImage(img) {
  const banner = form.banners[bannerIndex.value]
  if (banner) banner.image = img.url
  bannerPicker.value = false
}

function addMilestone() {
  form.about.milestones.push({ year: '', text: '' })
}
function removeMilestone(i) {
  form.about.milestones.splice(i, 1)
}
function addInfo() {
  form.about.info.push({ label: '', value: '' })
}
function removeInfo(i) {
  form.about.info.splice(i, 1)
}
</script>

<template>
  <div class="space-y-5">
    <header class="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 class="text-xl font-semibold md:text-2xl">站点设置</h1>
        <p class="mt-1 text-xs text-brand-800/55">像管理文章一样维护网站信息与外观，保存后前台立即生效</p>
      </div>
      <div class="flex items-center gap-2">
        <van-button v-if="isAdmin" size="small" plain @click="loadSettings">重新载入</van-button>
        <van-button v-if="isAdmin" size="small" type="primary" icon="check" :loading="saving" @click="save">保存更改</van-button>
      </div>
    </header>

    <van-notice-bar
      v-if="!isAdmin"
      left-icon="info-o"
      text="站点设置仅管理员可修改，当前账号权限不足。"
      class="rounded-lg"
    />

    <template v-if="isAdmin && !loading">
      <div>
        <!-- 分组导航：顶部 Tab（与运营概览 / 仓库管理统一） -->
        <nav class="mb-5 flex gap-1 overflow-x-auto border-b border-brand-100">
          <button
            v-for="t in tabs"
            :key="t.key"
            type="button"
            class="-mb-px flex shrink-0 items-center gap-1.5 border-b-2 px-4 py-2.5 text-sm transition"
            :class="activeTab === t.key
              ? 'border-brand-600 font-medium text-brand-700'
              : 'border-transparent text-brand-800/60 hover:border-brand-200 hover:text-brand-700'"
            @click="activeTab = t.key"
          >
            <van-icon :name="t.icon" size="16" /> {{ t.label }}
          </button>
        </nav>

        <div class="min-w-0 rounded-xl border border-brand-100 bg-white p-4 md:p-6">
          <!-- 基本信息 -->
          <section v-if="activeTab === 'basic'" class="space-y-4">
            <h2 class="text-sm font-medium">基本信息</h2>
            <label class="block text-xs">
              <span class="mb-1 block text-brand-800/60">站点名称</span>
              <input v-model="form.siteName" class="h-9 w-full rounded-lg border border-brand-100 px-2 text-sm outline-none focus:border-brand-400" />
            </label>
            <label class="block text-xs">
              <span class="mb-1 block text-brand-800/60">英文名称</span>
              <input v-model="form.nameEn" class="h-9 w-full rounded-lg border border-brand-100 px-2 text-sm outline-none focus:border-brand-400" />
            </label>
            <label class="block text-xs">
              <span class="mb-1 block text-brand-800/60">站点标语</span>
              <input v-model="form.slogan" class="h-9 w-full rounded-lg border border-brand-100 px-2 text-sm outline-none focus:border-brand-400" />
            </label>
            <div class="grid gap-4 sm:grid-cols-2">
              <label class="block text-xs">
                <span class="mb-1 block text-brand-800/60">Logo 地址</span>
                <input v-model="form.logo" class="h-9 w-full rounded-lg border border-brand-100 px-2 text-sm outline-none focus:border-brand-400" />
              </label>
              <label class="block text-xs">
                <span class="mb-1 block text-brand-800/60">网站图标地址</span>
                <input v-model="form.favicon" class="h-9 w-full rounded-lg border border-brand-100 px-2 text-sm outline-none focus:border-brand-400" />
              </label>
            </div>
          </section>

          <!-- 主题外观 -->
          <section v-else-if="activeTab === 'theme'" class="space-y-4">
            <div>
              <h2 class="text-sm font-medium">主题外观</h2>
              <p class="mt-1 text-xs text-brand-800/50">选择一套主题，整站配色即时切换。点击卡片即可预览。</p>
            </div>
            <div class="grid gap-3 sm:grid-cols-3">
              <button
                v-for="t in THEMES"
                :key="t.key"
                type="button"
                class="rounded-xl border-2 p-4 text-left transition"
                :class="form.theme === t.key ? 'border-brand-600 bg-brand-50/50' : 'border-brand-100 hover:border-brand-300'"
                @click="previewTheme(t.key)"
              >
                <div class="flex h-16 gap-1 overflow-hidden rounded-lg">
                  <span v-for="(c, i) in t.colors" :key="i" class="flex-1" :style="{ background: c }" />
                </div>
                <div class="mt-3 flex items-center justify-between">
                  <p class="text-sm font-medium text-brand-800">{{ t.name }}</p>
                  <van-icon v-if="form.theme === t.key" name="success" class="text-brand-600" />
                </div>
                <p class="mt-1 text-[11px] text-brand-800/50">{{ t.desc }}</p>
              </button>
            </div>
            <p class="text-[11px] text-brand-800/45">提示：后台预览仅对本次生效，需点击右上角「保存更改」后才会对访客生效。</p>
          </section>

          <!-- 首页内容 -->
          <section v-else-if="activeTab === 'home'" class="space-y-5">
            <h2 class="text-sm font-medium">首页内容</h2>

            <div class="space-y-3 rounded-lg border border-brand-100 p-4">
              <div>
                <p class="text-xs font-medium text-brand-700">推荐展示数量</p>
                <p class="mt-1 text-[11px] text-brand-800/50">控制官网与小程序首页「精品品种」「最新资讯」各展示多少条，优先显示已标记为推荐的内容（1~24 条）。</p>
              </div>
              <div class="grid gap-3 sm:grid-cols-2">
                <label class="block text-xs">
                  <span class="mb-1 block text-brand-800/60">精品品种数量</span>
                  <input
                    v-model.number="form.homepage.featuredOrchids"
                    type="number"
                    min="1"
                    max="24"
                    step="1"
                    class="h-9 w-full rounded-lg border border-brand-100 px-2 text-sm outline-none focus:border-brand-400"
                  />
                </label>
                <label class="block text-xs">
                  <span class="mb-1 block text-brand-800/60">最新资讯数量</span>
                  <input
                    v-model.number="form.homepage.featuredNews"
                    type="number"
                    min="1"
                    max="24"
                    step="1"
                    class="h-9 w-full rounded-lg border border-brand-100 px-2 text-sm outline-none focus:border-brand-400"
                  />
                </label>
              </div>
            </div>

            <div class="space-y-3 rounded-lg border border-brand-100 p-4">
              <p class="text-xs font-medium text-brand-700">主视觉 Banner</p>
              <div class="grid gap-3 sm:grid-cols-2">
                <label class="block text-xs"><span class="mb-1 block text-brand-800/60">眉标</span><input v-model="form.hero.eyebrow" class="h-9 w-full rounded-lg border border-brand-100 px-2 text-sm outline-none focus:border-brand-400" /></label>
                <label class="block text-xs"><span class="mb-1 block text-brand-800/60">背景图地址</span><input v-model="form.hero.image" class="h-9 w-full rounded-lg border border-brand-100 px-2 text-sm outline-none focus:border-brand-400" /></label>
                <label class="block text-xs"><span class="mb-1 block text-brand-800/60">主标题</span><input v-model="form.hero.title" class="h-9 w-full rounded-lg border border-brand-100 px-2 text-sm outline-none focus:border-brand-400" /></label>
                <label class="block text-xs"><span class="mb-1 block text-brand-800/60">标题强调</span><input v-model="form.hero.titleAccent" class="h-9 w-full rounded-lg border border-brand-100 px-2 text-sm outline-none focus:border-brand-400" /></label>
              </div>
              <label class="block text-xs"><span class="mb-1 block text-brand-800/60">描述</span><textarea v-model="form.hero.desc" rows="2" class="w-full rounded-lg border border-brand-100 px-2 py-2 text-sm outline-none focus:border-brand-400" /></label>
              <div class="grid gap-3 sm:grid-cols-2">
                <label class="block text-xs"><span class="mb-1 block text-brand-800/60">主按钮文字</span><input v-model="form.hero.primaryText" class="h-9 w-full rounded-lg border border-brand-100 px-2 text-sm outline-none focus:border-brand-400" /></label>
                <label class="block text-xs"><span class="mb-1 block text-brand-800/60">次按钮文字</span><input v-model="form.hero.secondaryText" class="h-9 w-full rounded-lg border border-brand-100 px-2 text-sm outline-none focus:border-brand-400" /></label>
              </div>
            </div>

            <div class="space-y-3 rounded-lg border border-brand-100 p-4">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p class="text-xs font-medium text-brand-700">首页轮播图</p>
                  <p class="mt-1 text-[11px] text-brand-800/50">按列表顺序展示，可上下调整；停用的轮播不会在前台出现。</p>
                </div>
                <van-button size="tiny" plain icon="plus" @click="addBanner">添加轮播</van-button>
              </div>

              <div v-if="!form.banners.length" class="rounded-lg bg-brand-50/40 px-3 py-5 text-center text-xs text-brand-800/50">
                暂无轮播图，点击「添加轮播」开始配置
              </div>

              <div v-for="(b, i) in form.banners" :key="i" class="space-y-3 rounded-lg bg-brand-50/40 p-3">
                <div class="flex items-center justify-between">
                  <span class="text-xs font-medium text-brand-700">第 {{ i + 1 }} 张</span>
                  <div class="flex items-center gap-3 text-xs">
                    <button type="button" :disabled="i === 0" class="disabled:opacity-30" @click="moveBanner(i, -1)">上移</button>
                    <button type="button" :disabled="i === form.banners.length - 1" class="disabled:opacity-30" @click="moveBanner(i, 1)">下移</button>
                    <button type="button" class="text-red-500" @click="removeBanner(i)">删除</button>
                  </div>
                </div>
                <div class="grid gap-2 sm:grid-cols-2">
                  <label class="block text-xs"><span class="mb-1 block text-brand-800/60">标题</span><input v-model="b.title" placeholder="轮播标题" class="h-9 w-full rounded-lg border border-brand-100 px-2 text-sm outline-none focus:border-brand-400" /></label>
                  <label class="block text-xs"><span class="mb-1 block text-brand-800/60">副标题</span><input v-model="b.subtitle" placeholder="补充说明" class="h-9 w-full rounded-lg border border-brand-100 px-2 text-sm outline-none focus:border-brand-400" /></label>
                </div>
                <div class="grid gap-2 sm:grid-cols-[1fr_100px]">
                  <label class="block text-xs"><span class="mb-1 block text-brand-800/60">跳转链接（站内路径或完整网址，留空不跳转）</span><input v-model="b.link" placeholder="/products 或 https://..." class="h-9 w-full rounded-lg border border-brand-100 px-2 text-sm outline-none focus:border-brand-400" /></label>
                  <label class="block text-xs"><span class="mb-1 block text-brand-800/60">状态</span>
                    <select v-model="b.status" class="h-9 w-full rounded-lg border border-brand-100 px-2 text-sm outline-none focus:border-brand-400">
                      <option value="active">启用</option>
                      <option value="disabled">停用</option>
                    </select>
                  </label>
                </div>
                <div>
                  <span class="mb-1 block text-xs text-brand-800/60">图片</span>
                  <div class="flex items-start gap-3">
                    <div class="flex h-20 w-32 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-brand-100 bg-white">
                      <img v-if="b.image" :src="b.image" alt="轮播预览" class="h-full w-full object-cover" />
                      <van-icon v-else name="photo-o" size="24" class="text-brand-300" />
                    </div>
                    <div class="min-w-0 flex-1 space-y-2">
                      <input v-model="b.image" placeholder="图片地址" class="h-9 w-full rounded-lg border border-brand-100 px-2 text-sm outline-none focus:border-brand-400" />
                      <van-button size="tiny" plain icon="photograph" @click="openBannerPicker(i)">从素材库选择</van-button>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div class="space-y-3 rounded-lg border border-brand-100 p-4">
              <div class="flex items-center justify-between">
                <p class="text-xs font-medium text-brand-700">特色介绍卡片</p>
                <van-button size="tiny" plain icon="plus" @click="addFeature">添加</van-button>
              </div>
              <div v-for="(f, i) in form.features" :key="i" class="rounded-lg bg-brand-50/40 p-3">
                <div class="grid gap-2 sm:grid-cols-[1fr_1fr_110px_auto]">
                  <input v-model="f.title" placeholder="标题" class="h-9 rounded-lg border border-brand-100 px-2 text-sm outline-none focus:border-brand-400" />
                  <input v-model="f.desc" placeholder="描述" class="h-9 rounded-lg border border-brand-100 px-2 text-sm outline-none focus:border-brand-400" />
                  <input v-model="f.icon" placeholder="图标" class="h-9 rounded-lg border border-brand-100 px-2 text-sm outline-none focus:border-brand-400" />
                  <button type="button" class="text-xs text-red-500" @click="removeFeature(i)">删除</button>
                </div>
              </div>
            </div>

            <div class="space-y-3 rounded-lg border border-brand-100 p-4">
              <p class="text-xs font-medium text-brand-700">走进兰园</p>
              <label class="block text-xs"><span class="mb-1 block text-brand-800/60">标题</span><input v-model="form.intro.title" class="h-9 w-full rounded-lg border border-brand-100 px-2 text-sm outline-none focus:border-brand-400" /></label>
              <label class="block text-xs"><span class="mb-1 block text-brand-800/60">描述</span><input v-model="form.intro.desc" class="h-9 w-full rounded-lg border border-brand-100 px-2 text-sm outline-none focus:border-brand-400" /></label>
            </div>
          </section>

          <!-- 兰园故事 -->
          <section v-else-if="activeTab === 'about'" class="space-y-5">
            <h2 class="text-sm font-medium">兰园故事</h2>
            <div class="grid gap-3 sm:grid-cols-3">
              <label class="block text-xs"><span class="mb-1 block text-brand-800/60">眉标</span><input v-model="form.about.eyebrow" class="h-9 w-full rounded-lg border border-brand-100 px-2 text-sm outline-none focus:border-brand-400" /></label>
              <label class="block text-xs"><span class="mb-1 block text-brand-800/60">标题</span><input v-model="form.about.title" class="h-9 w-full rounded-lg border border-brand-100 px-2 text-sm outline-none focus:border-brand-400" /></label>
              <label class="block text-xs"><span class="mb-1 block text-brand-800/60">副标题</span><input v-model="form.about.desc" class="h-9 w-full rounded-lg border border-brand-100 px-2 text-sm outline-none focus:border-brand-400" /></label>
            </div>
            <div class="space-y-2">
              <p class="text-xs font-medium text-brand-700">正文段落</p>
              <div v-for="(p, i) in form.about.story" :key="i" class="flex gap-2">
                <textarea v-model="form.about.story[i]" rows="2" class="w-full rounded-lg border border-brand-100 px-2 py-2 text-sm outline-none focus:border-brand-400" />
                <button type="button" class="shrink-0 text-xs text-red-500" @click="form.about.story.splice(i, 1)">删</button>
              </div>
              <van-button size="tiny" plain icon="plus" @click="form.about.story.push('')">添加段落</van-button>
            </div>
            <div class="space-y-2">
              <div class="flex items-center justify-between"><p class="text-xs font-medium text-brand-700">大事记</p><van-button size="tiny" plain icon="plus" @click="addMilestone">添加</van-button></div>
              <div v-for="(m, i) in form.about.milestones" :key="i" class="grid grid-cols-[80px_1fr_auto] gap-2">
                <input v-model="m.year" placeholder="年份" class="h-9 rounded-lg border border-brand-100 px-2 text-sm outline-none focus:border-brand-400" />
                <input v-model="m.text" placeholder="事件描述" class="h-9 rounded-lg border border-brand-100 px-2 text-sm outline-none focus:border-brand-400" />
                <button type="button" class="text-xs text-red-500" @click="removeMilestone(i)">删</button>
              </div>
            </div>
            <div class="space-y-2">
              <div class="flex items-center justify-between"><p class="text-xs font-medium text-brand-700">兰园信息</p><van-button size="tiny" plain icon="plus" @click="addInfo">添加</van-button></div>
              <div v-for="(info, i) in form.about.info" :key="i" class="grid grid-cols-[100px_1fr_auto] gap-2">
                <input v-model="info.label" placeholder="名称" class="h-9 rounded-lg border border-brand-100 px-2 text-sm outline-none focus:border-brand-400" />
                <input v-model="info.value" placeholder="内容" class="h-9 rounded-lg border border-brand-100 px-2 text-sm outline-none focus:border-brand-400" />
                <button type="button" class="text-xs text-red-500" @click="removeInfo(i)">删</button>
              </div>
            </div>
          </section>

          <!-- 页面文案 -->
          <section v-else-if="activeTab === 'pages'" class="space-y-5">
            <h2 class="text-sm font-medium">页面文案</h2>
            <div class="space-y-3 rounded-lg border border-brand-100 p-4">
              <p class="text-xs font-medium text-brand-700">兰花品种页</p>
              <label class="block text-xs"><span class="mb-1 block text-brand-800/60">眉标</span><input v-model="form.products.eyebrow" class="h-9 w-full rounded-lg border border-brand-100 px-2 text-sm outline-none focus:border-brand-400" /></label>
              <label class="block text-xs"><span class="mb-1 block text-brand-800/60">标题</span><input v-model="form.products.title" class="h-9 w-full rounded-lg border border-brand-100 px-2 text-sm outline-none focus:border-brand-400" /></label>
              <label class="block text-xs"><span class="mb-1 block text-brand-800/60">描述</span><input v-model="form.products.desc" class="h-9 w-full rounded-lg border border-brand-100 px-2 text-sm outline-none focus:border-brand-400" /></label>
            </div>
            <div class="space-y-3 rounded-lg border border-brand-100 p-4">
              <p class="text-xs font-medium text-brand-700">资讯动态页</p>
              <label class="block text-xs"><span class="mb-1 block text-brand-800/60">眉标</span><input v-model="form.news.eyebrow" class="h-9 w-full rounded-lg border border-brand-100 px-2 text-sm outline-none focus:border-brand-400" /></label>
              <label class="block text-xs"><span class="mb-1 block text-brand-800/60">标题</span><input v-model="form.news.title" class="h-9 w-full rounded-lg border border-brand-100 px-2 text-sm outline-none focus:border-brand-400" /></label>
              <label class="block text-xs"><span class="mb-1 block text-brand-800/60">描述</span><input v-model="form.news.desc" class="h-9 w-full rounded-lg border border-brand-100 px-2 text-sm outline-none focus:border-brand-400" /></label>
            </div>
            <div class="space-y-3 rounded-lg border border-brand-100 p-4">
              <p class="text-xs font-medium text-brand-700">登录页</p>
              <label class="block text-xs"><span class="mb-1 block text-brand-800/60">欢迎语</span><input v-model="form.login.welcome" class="h-9 w-full rounded-lg border border-brand-100 px-2 text-sm outline-none focus:border-brand-400" /></label>
              <label class="block text-xs"><span class="mb-1 block text-brand-800/60">描述</span><input v-model="form.login.desc" class="h-9 w-full rounded-lg border border-brand-100 px-2 text-sm outline-none focus:border-brand-400" /></label>
              <label class="block text-xs"><span class="mb-1 block text-brand-800/60">印章文字</span><input v-model="form.login.seal" maxlength="2" class="h-9 w-full rounded-lg border border-brand-100 px-2 text-sm outline-none focus:border-brand-400" /></label>
            </div>
          </section>

          <!-- 加载数量 -->
          <section v-else-if="activeTab === 'load'" class="space-y-5">
            <div>
              <h2 class="text-sm font-medium">加载数量</h2>
              <p class="mt-1 text-xs text-brand-800/50">统一设置官网与小程序各列表的每次加载条数（1~50 条），保存后前台立即生效。</p>
            </div>
            <div class="space-y-4 rounded-lg border border-brand-100 p-4">
              <div class="grid gap-4 sm:grid-cols-3">
                <label class="block text-xs">
                  <span class="mb-1 block text-brand-800/60">文章评论（条 / 批）</span>
                  <input v-model.number="form.comments.pageSize" type="number" min="1" max="50" step="1" class="h-9 w-full rounded-lg border border-brand-100 px-2 text-sm outline-none focus:border-brand-400" />
                </label>
                <label class="block text-xs">
                  <span class="mb-1 block text-brand-800/60">兰花品种页（条 / 批）</span>
                  <input v-model.number="form.products.pageSize" type="number" min="1" max="50" step="1" class="h-9 w-full rounded-lg border border-brand-100 px-2 text-sm outline-none focus:border-brand-400" />
                </label>
                <label class="block text-xs">
                  <span class="mb-1 block text-brand-800/60">资讯动态页（条 / 批）</span>
                  <input v-model.number="form.news.pageSize" type="number" min="1" max="50" step="1" class="h-9 w-full rounded-lg border border-brand-100 px-2 text-sm outline-none focus:border-brand-400" />
                </label>
              </div>
              <p class="text-[11px] leading-5 text-brand-800/50">
                评论：前台首次加载该条数，点击「加载更多」获取下一批；兰花与资讯：官网下滑到底自动加载下一批，小程序上拉加载下一批。评论是否开启审核可在「评论管理」页设置。
              </p>
            </div>
          </section>

          <!-- 联系方式 -->
          <section v-else-if="activeTab === 'contact'" class="space-y-4">
            <h2 class="text-sm font-medium">联系方式</h2>
            <div class="grid gap-3 sm:grid-cols-2">
              <label class="block text-xs"><span class="mb-1 block text-brand-800/60">地址</span><input v-model="form.contact.address" class="h-9 w-full rounded-lg border border-brand-100 px-2 text-sm outline-none focus:border-brand-400" /></label>
              <label class="block text-xs"><span class="mb-1 block text-brand-800/60">电话</span><input v-model="form.contact.phone" class="h-9 w-full rounded-lg border border-brand-100 px-2 text-sm outline-none focus:border-brand-400" /></label>
              <label class="block text-xs"><span class="mb-1 block text-brand-800/60">邮箱</span><input v-model="form.contact.email" class="h-9 w-full rounded-lg border border-brand-100 px-2 text-sm outline-none focus:border-brand-400" /></label>
              <label class="block text-xs"><span class="mb-1 block text-brand-800/60">微信</span><input v-model="form.contact.wechat" class="h-9 w-full rounded-lg border border-brand-100 px-2 text-sm outline-none focus:border-brand-400" /></label>
            </div>
            <van-cell-group :border="false" class="overflow-hidden rounded-lg bg-white">
              <van-cell center title="显示悬浮电话联系按钮" label="控制官网与小程序全站右下角的悬浮客服电话按钮，关闭后两端均不再显示">
                <template #right-icon>
                  <van-switch v-model="form.contact.showPhoneContact" size="22" />
                </template>
              </van-cell>
            </van-cell-group>
            <label class="block text-xs"><span class="mb-1 block text-brand-800/60">到访说明</span><input v-model="form.contact.visitNote" class="h-9 w-full rounded-lg border border-brand-100 px-2 text-sm outline-none focus:border-brand-400" /></label>

            <div class="space-y-3 rounded-lg border border-brand-100 bg-brand-50/30 p-4">
              <div>
                <p class="text-xs font-medium text-brand-700">高德地图定位</p>
                <p class="mt-1 text-[11px] leading-5 text-brand-800/50">
                  填写高德地图地点 POI 的 ID、名称、坐标与地址（对应高德「分享 → 嵌入地图」代码，无需 Key）。联系页会嵌入该地点地图，点击右下角「高德导航」即可唤起高德导航；留空时回退到默认兰园定位。
                </p>
              </div>
              <div class="grid gap-3 sm:grid-cols-2">
                <label class="block text-xs"><span class="mb-1 block text-brand-800/60">POI ID（id）</span><input v-model="form.contact.amapPoiId" placeholder="如：B0M6OHKZZ1" class="h-9 w-full rounded-lg border border-brand-100 px-2 text-sm outline-none focus:border-brand-400" /></label>
                <label class="block text-xs"><span class="mb-1 block text-brand-800/60">地点名称（name）</span><input v-model="form.contact.amapName" placeholder="如：蜀杨兰园大自然兰花种植基地" class="h-9 w-full rounded-lg border border-brand-100 px-2 text-sm outline-none focus:border-brand-400" /></label>
                <label class="block text-xs"><span class="mb-1 block text-brand-800/60">经度 longitude</span><input v-model="form.contact.longitude" placeholder="如：103.829083" class="h-9 w-full rounded-lg border border-brand-100 px-2 text-sm outline-none focus:border-brand-400" /></label>
                <label class="block text-xs"><span class="mb-1 block text-brand-800/60">纬度 latitude</span><input v-model="form.contact.latitude" placeholder="如：30.819559" class="h-9 w-full rounded-lg border border-brand-100 px-2 text-sm outline-none focus:border-brand-400" /></label>
                <label class="block text-xs sm:col-span-2"><span class="mb-1 block text-brand-800/60">地点地址描述（address）</span><input v-model="form.contact.amapAddress" placeholder="如：上河院子北150米" class="h-9 w-full rounded-lg border border-brand-100 px-2 text-sm outline-none focus:border-brand-400" /></label>
              </div>
            </div>
            <label class="block text-xs"><span class="mb-1 block text-brand-800/60">页面眉标</span><input v-model="form.contact.eyebrow" class="h-9 w-full rounded-lg border border-brand-100 px-2 text-sm outline-none focus:border-brand-400" /></label>
            <label class="block text-xs"><span class="mb-1 block text-brand-800/60">页面标题</span><input v-model="form.contact.title" class="h-9 w-full rounded-lg border border-brand-100 px-2 text-sm outline-none focus:border-brand-400" /></label>
            <label class="block text-xs"><span class="mb-1 block text-brand-800/60">页面描述</span><textarea v-model="form.contact.desc" rows="2" class="w-full rounded-lg border border-brand-100 px-2 py-2 text-sm outline-none focus:border-brand-400" /></label>
          </section>

          <!-- 页脚与 SEO -->
          <section v-else-if="activeTab === 'footer'" class="space-y-4">
            <h2 class="text-sm font-medium">页脚与 SEO</h2>
            <label class="block text-xs"><span class="mb-1 block text-brand-800/60">页脚简介</span><textarea v-model="form.footer.slogan" rows="2" class="w-full rounded-lg border border-brand-100 px-2 py-2 text-sm outline-none focus:border-brand-400" /></label>
            <label class="block text-xs"><span class="mb-1 block text-brand-800/60">页脚背景图地址</span><input v-model="form.footer.image" class="h-9 w-full rounded-lg border border-brand-100 px-2 text-sm outline-none focus:border-brand-400" /></label>
            <label class="block text-xs"><span class="mb-1 block text-brand-800/60">版权文字</span><input v-model="form.footer.copyright" class="h-9 w-full rounded-lg border border-brand-100 px-2 text-sm outline-none focus:border-brand-400" /></label>
            <label class="block text-xs"><span class="mb-1 block text-brand-800/60">ICP 备案号（显示在页脚）</span><input v-model="form.icp" placeholder="如：蜀ICP备2026074663号" class="h-9 w-full rounded-lg border border-brand-100 px-2 text-sm outline-none focus:border-brand-400" /></label>
            <label class="block text-xs"><span class="mb-1 block text-brand-800/60">SEO 标题</span><input v-model="form.seoTitle" class="h-9 w-full rounded-lg border border-brand-100 px-2 text-sm outline-none focus:border-brand-400" /></label>
            <label class="block text-xs"><span class="mb-1 block text-brand-800/60">SEO 描述</span><textarea v-model="form.seoDescription" rows="3" class="w-full rounded-lg border border-brand-100 px-2 py-2 text-sm outline-none focus:border-brand-400" /></label>
          </section>
        </div>
      </div>

      <!-- 运行配置概览 -->
      <section class="rounded-xl border border-brand-100 bg-white p-4 md:p-5">
        <h2 class="text-sm font-medium">运行配置（只读）</h2>
        <div class="mt-2 grid gap-3 md:grid-cols-2">
          <van-cell-group :border="false">
            <van-cell title="数据库" :value="`${config?.db?.host}:${config?.db?.port} / ${config?.db?.database}`" />
            <van-cell title="数据库连接">
              <template #value><van-tag :type="health?.db?.ok ? 'success' : 'danger'">{{ health?.db?.ok ? '正常' : '异常' }}</van-tag></template>
            </van-cell>
          </van-cell-group>
          <van-cell-group :border="false">
            <van-cell title="存储空间的" :value="config?.qiniu?.bucket" />
            <van-cell title="当前账号" :value="staff?.username" />
          </van-cell-group>
        </div>
      </section>
    </template>

    <MediaPickerDialog v-if="isAdmin" v-model="bannerPicker" initial-prefix="uploads/banners/" @select="pickBannerImage" />
  </div>
</template>
