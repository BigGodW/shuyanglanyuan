<script setup>
/**
 * 国兰装饰元素集合（纯 SVG / CSS，无外部资源）。
 * variant：
 *   leaves  兰叶剪影
 *   ink     墨兰一枝
 *   flower  兰花特写（花瓣 + 花蕊）
 *   branch  梅枝暗香
 *   pot     紫砂兰盆与几
 *   lattice 回纹横带
 *   grid    方格窗棂底纹
 *   seal    朱印
 *   quote   诗句题跋
 * tone：light（深底浅色）/ dark（浅底深色）
 *
 * 实现要点：
 * 1. 使用 inheritAttrs: false + useAttrs() 显式把外部 class 合并到根元素。
 *    （依赖 Vue 的 attrs 自动透传在 SSR 阶段会丢失 class，导致 SVG 撑满容器，
 *      同时引发 hydration mismatch。）
 * 2. 所有 SVG 变体统一收敛到同一个 <svg> 根节点，用 v-if 切换内部内容。
 */
defineOptions({ inheritAttrs: false })

const props = defineProps({
  variant: { type: String, default: 'leaves' },
  text: { type: String, default: '兰' },
  tone: { type: String, default: 'light' },
  alt: { type: String, default: '' }
})

const attrs = useAttrs()

// 外部传入的 class（尺寸 / 定位 / 透明度）统一合并进来
const outerClass = computed(() => [attrs.class])

const isLight = computed(() => props.tone === 'light')
const toneClass = computed(() => (isLight.value ? 'text-cream' : 'text-brand-800'))
const stroke = computed(() => (isLight.value ? '#faf8f3' : '#284436'))
const petal = computed(() => (isLight.value ? '#faf8f3' : '#e2ece5'))
const blossom = computed(() => (isLight.value ? '#d8b877' : '#c9a45c'))

// 各变体的 viewBox
const viewBox = computed(() => {
  switch (props.variant) {
    case 'ink': return '0 0 260 360'
    case 'flower': return '0 0 320 320'
    case 'branch': return '0 0 320 200'
    case 'pot': return '0 0 300 260'
    case 'lattice': return '0 0 240 24'
    default: return '0 0 300 420'
  }
})

// seal / quote 为非 SVG 变体
const isSvg = computed(() => props.variant !== 'seal' && props.variant !== 'quote')
</script>

<template>
  <!-- 朱印 -->
  <span
    v-if="variant === 'seal'"
    :class="[outerClass, 'seal-solid', isLight ? '' : 'opacity-90']"
  >
    {{ text }}
  </span>

  <!-- 诗句题跋 -->
  <blockquote v-else-if="variant === 'quote'" :class="[outerClass, 'poetry-quote', 'm-0']">
    <p class="m-0 text-sm md:text-base">{{ text }}</p>
    <footer v-if="$slots.default" class="mt-1 text-xs not-italic text-brand-800/45">
      <slot />
    </footer>
  </blockquote>

  <!-- 其余均为 SVG 变体：共用同一根节点，保证 class 透传 -->
  <svg
    v-else
    :class="[outerClass, 'pointer-events-none select-none', toneClass]"
    :viewBox="viewBox"
    fill="none"
    :aria-hidden="alt ? undefined : 'true'"
    :role="alt ? 'img' : undefined"
  >
    <!-- 兰叶剪影 -->
    <g v-if="variant === 'leaves'" stroke="currentColor" stroke-linecap="round" fill="none">
      <path d="M150 420C120 300 96 170 122 40" stroke-width="2" opacity="0.55" />
      <path d="M138 320C88 288 54 232 44 168" stroke-width="1.6" opacity="0.4" />
      <path d="M128 236C186 208 214 152 220 92" stroke-width="1.6" opacity="0.4" />
      <path d="M118 140C78 112 56 66 54 22" stroke-width="1.4" opacity="0.32" />
      <path d="M146 372C196 350 226 306 238 250" stroke-width="1.4" opacity="0.32" />
      <path d="M112 196C82 176 64 148 56 116" stroke-width="1.2" opacity="0.24" />
      <path d="M134 268C170 248 190 220 198 190" stroke-width="1.2" opacity="0.24" />
      <g :fill="petal">
        <circle cx="44" cy="166" r="4.5" opacity="0.5" />
        <circle cx="220" cy="90" r="4.5" opacity="0.5" />
        <circle cx="54" cy="20" r="3.5" opacity="0.4" />
        <circle cx="238" cy="248" r="3.5" opacity="0.4" />
      </g>
    </g>

    <!-- 墨兰一枝 -->
    <g v-else-if="variant === 'ink'" stroke="currentColor" stroke-linecap="round" fill="none">
      <path d="M60 360C52 250 70 150 128 60" stroke-width="2.4" opacity="0.6" />
      <path d="M74 268C40 246 26 210 22 168" stroke-width="1.8" opacity="0.45" />
      <path d="M84 206C126 190 152 156 162 112" stroke-width="1.8" opacity="0.45" />
      <path d="M104 140C80 118 68 90 64 60" stroke-width="1.5" opacity="0.35" />
      <path d="M108 300C140 288 160 264 168 236" stroke-width="1.5" opacity="0.35" />
      <g :fill="petal">
        <ellipse cx="160" cy="108" rx="7" ry="12" opacity="0.6" transform="rotate(24 160 108)" />
        <ellipse cx="142" cy="92" rx="6" ry="11" opacity="0.5" transform="rotate(-16 142 92)" />
        <ellipse cx="126" cy="78" rx="5" ry="9" opacity="0.4" transform="rotate(-36 126 78)" />
        <ellipse cx="22" cy="166" rx="6" ry="10" opacity="0.5" transform="rotate(-38 22 166)" />
      </g>
    </g>

    <!-- 兰花特写：3 萼片 + 2 花瓣 + 舌状唇瓣 + 花蕊 -->
    <g v-else-if="variant === 'flower'" stroke-linecap="round">
      <!-- 三枚萼片（狭长，向上/向两侧展开） -->
      <g :fill="petal" opacity="0.38">
        <path d="M160 158C146 122 148 78 160 34c12 44 14 88 0 124z" />
        <path d="M158 158C126 140 96 108 84 68c34 18 64 50 74 90z" />
        <path d="M162 158c32-18 62-50 74-90-34 18-64 50-74 90z" />
      </g>
      <!-- 两枚花瓣（圆润，横向展开） -->
      <g :fill="petal" opacity="0.58">
        <path d="M158 158c-28-4-56 4-76 22 26 12 56 4 76-22z" />
        <path d="M162 158c28-4 56 4 76 22-26 12-56 4-76-22z" />
      </g>
      <!-- 舌状唇瓣（国兰特征） -->
      <path
        d="M160 150c-10 10-14 26-8 38 6 10 16 10 22 2 8-10 8-28-4-40z"
        :fill="blossom"
        opacity="0.55"
      />
      <!-- 花蕊柱 -->
      <path d="M160 152c-6-10-16-16-28-18 3 12 12 21 22 24z" :fill="blossom" opacity="0.8" />
      <path d="M160 152c6-10 16-16 28-18-3 12-12 21-22 24z" :fill="blossom" opacity="0.8" />
      <circle cx="160" cy="154" r="6" :fill="blossom" opacity="0.95" />
      <circle cx="160" cy="154" r="2.6" :fill="isLight ? '#b3453a' : '#8c3428'" />
      <!-- 花茎与叶 -->
      <g :stroke="stroke" stroke-linecap="round" fill="none">
        <path d="M160 170c-6 40-8 84-4 120" stroke-width="2" opacity="0.5" />
        <path d="M158 246c-32-14-54-40-58-74 28 6 50 34 58 74z" stroke-width="1.6" opacity="0.4" />
        <path d="M156 226c26-16 44-44 46-74-24 10-44 40-46 74z" stroke-width="1.6" opacity="0.4" />
      </g>
    </g>

    <!-- 梅枝暗香 -->
    <g v-else-if="variant === 'branch'" stroke-linecap="round">
      <g stroke="currentColor" stroke-linecap="round" fill="none">
        <path d="M0 168C60 150 104 122 148 92c38-26 74-42 118-48" stroke-width="3" opacity="0.5" />
        <path d="M96 128C86 100 92 74 112 54" stroke-width="1.6" opacity="0.35" />
        <path d="M170 84C176 60 194 42 220 32" stroke-width="1.6" opacity="0.35" />
        <path d="M232 54C244 40 262 32 282 30" stroke-width="1.4" opacity="0.28" />
      </g>
      <g :fill="blossom" opacity="0.55">
        <circle cx="112" cy="52" r="7" />
        <circle cx="126" cy="60" r="5" />
        <circle cx="220" cy="30" r="6" />
        <circle cx="232" cy="38" r="4.5" />
        <circle cx="282" cy="28" r="5.5" />
      </g>
    </g>

    <!-- 紫砂兰盆与几 -->
    <g v-else-if="variant === 'pot'" stroke-linecap="round">
      <g stroke="currentColor" stroke-linecap="round" fill="none">
        <path d="M130 150c-14-38-16-76-4-114" stroke-width="2" opacity="0.5" />
        <path d="M138 148c-2-40 6-76 26-104" stroke-width="1.8" opacity="0.45" />
        <path d="M124 146c-26-20-46-46-52-78 28 12 48 42 52 78z" stroke-width="1.6" opacity="0.4" />
        <path d="M146 148c22-22 40-48 44-78-26 14-42 44-44 78z" stroke-width="1.6" opacity="0.4" />
        <path d="M104 150h92" stroke-width="2.4" opacity="0.7" />
        <path d="M110 150c0 34 8 58 18 72h44c10-14 18-38 18-72" stroke-width="2.4" opacity="0.7" />
        <path d="M128 168h44" stroke-width="1.4" opacity="0.35" />
        <path d="M92 226h116" stroke-width="2.4" opacity="0.6" />
        <path d="M112 222c-4 12-10 20-18 24M188 222c4 12 10 20 18 24" stroke-width="1.6" opacity="0.4" />
      </g>
      <g :fill="blossom" opacity="0.45">
        <circle cx="126" cy="36" r="5" />
        <circle cx="164" cy="44" r="4" />
      </g>
    </g>

    <!-- 回纹横带（连续「回」字纹） -->
    <g v-else-if="variant === 'lattice'" stroke="currentColor" stroke-width="1.4" fill="none" opacity="0.7">
      <path d="M0 22.5h240M0 1.5h240" />
      <path d="M4 19V5h12v10h-8V9h4" />
      <path d="M44 19V5h12v10h-8V9h4" />
      <path d="M84 19V5h12v10h-8V9h4" />
      <path d="M124 19V5h12v10h-8V9h4" />
      <path d="M164 19V5h12v10h-8V9h4" />
      <path d="M204 19V5h12v10h-8V9h4" />
    </g>

    <!-- 窗格铺底（可平铺方格纹） -->
    <g v-else-if="variant === 'grid'">
      <defs>
        <pattern id="orchid-grid-pattern" width="40" height="40" patternUnits="userSpaceOnUse">
          <path d="M40 0H0v40" stroke="currentColor" stroke-width="1" fill="none" opacity="0.6" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#orchid-grid-pattern)" />
    </g>
  </svg>
</template>
