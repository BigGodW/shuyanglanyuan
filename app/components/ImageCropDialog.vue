<script setup>
const props = defineProps({
  modelValue: { type: Boolean, default: false },
  file: { type: Object, default: null },
  folder: { type: String, default: '' }
})

const emit = defineEmits(['update:modelValue', 'confirm'])

const show = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value)
})

const wrapperRef = ref(null)
const canvasRef = ref(null)
const image = ref(null)
const rotation = ref(0)
const quality = ref(80)
const maxWidth = ref(1600)
const originalSize = ref('')
const working = ref(false)

const view = reactive({ width: 0, height: 0 })
const crop = reactive({ x: 0, y: 0, w: 0, h: 0 })
const drag = reactive({ active: false, mode: '', startX: 0, startY: 0, origin: null })

let objectUrl = ''

const WIDTH_OPTIONS = [1280, 1600, 2048]

const cropStyle = computed(() => ({
  left: `${crop.x}px`,
  top: `${crop.y}px`,
  width: `${Math.max(crop.w, 0)}px`,
  height: `${Math.max(crop.h, 0)}px`
}))

const outputHint = computed(() => {
  if (!image.value || !crop.w) return ''
  const scale = view.width / baseBox().w
  return `${Math.round(crop.w / scale)}×${Math.round(crop.h / scale)} · 质量 ${quality.value}%`
})

function baseBox() {
  const iw = image.value?.naturalWidth || 1
  const ih = image.value?.naturalHeight || 1
  const rotated = rotation.value % 180 !== 0
  return rotated ? { w: ih, h: iw } : { w: iw, h: ih }
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max)
}

function layout() {
  const box = baseBox()
  if (!box.w || !box.h) return

  const maxW = Math.min(520, window.innerWidth - 72)
  const maxH = 340
  const scale = Math.min(maxW / box.w, maxH / box.h, 1)

  view.width = Math.round(box.w * scale)
  view.height = Math.round(box.h * scale)

  // 默认全选原图（100%），保持原图比例；用户可拖动重新框选或右下角缩放
  crop.x = 0
  crop.y = 0
  crop.w = view.width
  crop.h = view.height

  draw()
}

function draw() {
  const canvas = canvasRef.value
  if (!canvas || !image.value) return

  const dpr = window.devicePixelRatio || 1
  canvas.width = view.width * dpr
  canvas.height = view.height * dpr
  canvas.style.width = `${view.width}px`
  canvas.style.height = `${view.height}px`

  const ctx = canvas.getContext('2d')
  ctx.scale(dpr, dpr)
  ctx.clearRect(0, 0, view.width, view.height)

  const scale = view.width / baseBox().w
  const iw = image.value.naturalWidth * scale
  const ih = image.value.naturalHeight * scale

  ctx.save()
  ctx.translate(view.width / 2, view.height / 2)
  ctx.rotate((rotation.value * Math.PI) / 180)
  ctx.drawImage(image.value, -iw / 2, -ih / 2, iw, ih)
  ctx.restore()
}

function load() {
  if (objectUrl) {
    URL.revokeObjectURL(objectUrl)
    objectUrl = ''
  }

  const file = props.file
  if (!file) return

  objectUrl = URL.createObjectURL(file)
  const img = new Image()
  img.onload = () => {
    image.value = img
    rotation.value = 0
    originalSize.value = `${img.naturalWidth}×${img.naturalHeight}`
    nextTick(layout)
  }
  img.src = objectUrl
}

watch(
  () => [props.modelValue, props.file],
  ([open, file]) => {
    if (open && file) nextTick(load)
  }
)

function onClosed() {
  if (objectUrl) {
    URL.revokeObjectURL(objectUrl)
    objectUrl = ''
  }
  image.value = null
}

function rotate() {
  rotation.value = (rotation.value + 90) % 360
  nextTick(layout)
}

function resetCrop() {
  layout()
}

function pointerPos(event) {
  const rect = wrapperRef.value.getBoundingClientRect()
  return {
    x: clamp(event.clientX - rect.left, 0, view.width),
    y: clamp(event.clientY - rect.top, 0, view.height)
  }
}

function onPointerDown(event) {
  if (!image.value) return
  const { x, y } = pointerPos(event)
  const inCrop =
    x >= crop.x && x <= crop.x + crop.w && y >= crop.y && y <= crop.y + crop.h
  const onHandle =
    x >= crop.x + crop.w - 24 && x <= crop.x + crop.w + 8 &&
    y >= crop.y + crop.h - 24 && y <= crop.y + crop.h + 8

  drag.mode = onHandle ? 'resize' : inCrop ? 'move' : 'new'
  drag.startX = x
  drag.startY = y
  drag.origin = { ...crop }
  drag.active = true

  if (drag.mode === 'new') {
    crop.x = x
    crop.y = y
    crop.w = 0
    crop.h = 0
  }

  wrapperRef.value.setPointerCapture?.(event.pointerId)
}

function onPointerMove(event) {
  if (!drag.active) return
  const { x, y } = pointerPos(event)

  if (drag.mode === 'move') {
    crop.x = clamp(drag.origin.x + (x - drag.startX), 0, view.width - crop.w)
    crop.y = clamp(drag.origin.y + (y - drag.startY), 0, view.height - crop.h)
    return
  }

  if (drag.mode === 'resize') {
    crop.w = clamp(drag.origin.w + (x - drag.startX), 24, view.width - crop.x)
    crop.h = clamp(drag.origin.h + (y - drag.startY), 24, view.height - crop.y)
    return
  }

  crop.x = Math.min(x, drag.startX)
  crop.y = Math.min(y, drag.startY)
  crop.w = Math.abs(x - drag.startX)
  crop.h = Math.abs(y - drag.startY)
}

function onPointerUp() {
  if (!drag.active) return
  drag.active = false
  if (crop.w < 24 || crop.h < 24) layout()
}

async function confirm() {
  if (!image.value || !crop.w || !crop.h) return
  working.value = true

  try {
    const scale = view.width / baseBox().w
    const sx = crop.x / scale
    const sy = crop.y / scale
    const sw = Math.max(1, crop.w / scale)
    const sh = Math.max(1, crop.h / scale)

    const box = baseBox()
    const rotated = document.createElement('canvas')
    rotated.width = box.w
    rotated.height = box.h
    const rctx = rotated.getContext('2d')
    rctx.translate(box.w / 2, box.h / 2)
    rctx.rotate((rotation.value * Math.PI) / 180)
    rctx.drawImage(image.value, -image.value.naturalWidth / 2, -image.value.naturalHeight / 2)

    const outWidth = Math.max(1, Math.min(Math.round(sw), maxWidth.value))
    const outHeight = Math.max(1, Math.round((sh * outWidth) / sw))

    const output = document.createElement('canvas')
    output.width = outWidth
    output.height = outHeight
    const ctx = output.getContext('2d')
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(rotated, sx, sy, sw, sh, 0, 0, outWidth, outHeight)

    const q = quality.value / 100
    let type = 'image/webp'
    let blob = await new Promise((resolve) => output.toBlob(resolve, type, q))
    if (!blob) {
      type = 'image/jpeg'
      blob = await new Promise((resolve) => output.toBlob(resolve, type, q))
    }
    if (!blob) throw new Error('图片压缩失败')

    emit('confirm', {
      blob,
      width: outWidth,
      height: outHeight,
      ext: type === 'image/webp' ? 'webp' : 'jpg'
    })
    show.value = false
  } catch (error) {
    console.error(error)
  } finally {
    working.value = false
  }
}
</script>

<template>
  <van-popup
    v-model:show="show"
    position="center"
    teleport="body"
    class="w-[94vw] max-w-xl rounded-2xl bg-white"
    :close-on-click-overlay="false"
    @closed="onClosed"
  >
    <div class="p-4 md:p-5">
      <div class="flex items-start justify-between gap-3">
        <div>
          <h3 class="text-base font-semibold">编辑并压缩图片</h3>
          <p class="mt-1 text-xs text-brand-800/50">
            原图 {{ originalSize || '—' }} · 默认全选原图（原图比例），拖动框选可裁剪
          </p>
        </div>
        <van-icon name="cross" class="mt-1 cursor-pointer text-brand-400" @click="show = false" />
      </div>

      <div
        ref="wrapperRef"
        class="relative mx-auto mt-3 select-none overflow-hidden rounded-lg bg-brand-900/5"
        :style="{ width: `${view.width}px`, height: `${view.height}px`, touchAction: 'none' }"
        @pointerdown="onPointerDown"
        @pointermove="onPointerMove"
        @pointerup="onPointerUp"
        @pointercancel="onPointerUp"
      >
        <canvas ref="canvasRef" class="block" />
        <div
          v-if="view.width"
          class="pointer-events-none absolute border-2 border-gold-400"
          :style="cropStyle"
        >
          <span
            class="absolute -bottom-1.5 -right-1.5 h-4 w-4 rounded-sm border-2 border-white bg-gold-500"
          />
        </div>
      </div>

      <div class="mt-4 space-y-3">
        <div class="flex flex-wrap items-center gap-2">
          <van-button size="small" plain icon="replay" @click="rotate">旋转 90°</van-button>
          <van-button size="small" plain @click="resetCrop">重置框选</van-button>
          <span class="text-[11px] text-brand-800/45">{{ outputHint }}</span>
        </div>

        <div>
          <div class="flex items-center justify-between text-xs text-brand-800/60">
            <span>压缩质量</span>
            <span>{{ quality }}%</span>
          </div>
          <van-slider v-model="quality" :min="40" :max="95" :step="5" class="mt-2" />
        </div>

        <div>
          <div class="text-xs text-brand-800/60">最长边上限</div>
          <div class="mt-2 flex gap-2">
            <button
              v-for="option in WIDTH_OPTIONS"
              :key="option"
              type="button"
              class="rounded-full border px-3 py-1 text-xs transition"
              :class="maxWidth === option ? 'border-brand-600 bg-brand-600 text-cream' : 'border-brand-200 text-brand-800/70'"
              @click="maxWidth = option"
            >
              {{ option }}px
            </button>
          </div>
        </div>

        <p class="text-[11px] leading-relaxed text-brand-800/45">
          上传目标目录：{{ folder || 'uploads/' }}。压缩在本地完成，仅上传压缩后的图片。
        </p>
      </div>

      <div class="mt-4 flex justify-end gap-2">
        <van-button size="small" plain @click="show = false">取消</van-button>
        <van-button size="small" type="primary" :loading="working" @click="confirm">
          确定并上传
        </van-button>
      </div>
    </div>
  </van-popup>
</template>
