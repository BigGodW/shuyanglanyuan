<script setup>
/**
 * 轻量富文本编辑器：v-model 为 HTML 字符串。
 * 基于 contenteditable + document.execCommand（Chromium 内核可用，零依赖）。
 * 工具栏：加粗/斜体/下划线/标题/列表/对齐/清除格式/插入图片（MediaPickerDialog）/插入链接。
 */
const props = defineProps({
  modelValue: { type: String, default: '' },
  placeholder: { type: String, default: '在此输入正文…' }
})
const emit = defineEmits(['update:modelValue'])

const editor = ref(null)
const pickerShow = ref(false)
let savedRange = null

function setHtml(html) {
  if (editor.value && editor.value.innerHTML !== (html || '')) {
    editor.value.innerHTML = html || ''
  }
}
function emitUpdate() {
  if (editor.value) emit('update:modelValue', editor.value.innerHTML)
}

watch(() => props.modelValue, (v) => setHtml(v))
onMounted(() => setHtml(props.modelValue))

function exec(command, value = null) {
  editor.value?.focus()
  document.execCommand(command, false, value)
  emitUpdate()
}

function saveRange() {
  const sel = window.getSelection()
  if (sel && sel.rangeCount) {
    const range = sel.getRangeAt(0)
    if (editor.value?.contains(range.commonAncestorContainer)) {
      savedRange = range.cloneRange()
    }
  }
}
function restoreRange() {
  editor.value?.focus()
  if (savedRange) {
    const sel = window.getSelection()
    sel.removeAllRanges()
    sel.addRange(savedRange)
  }
}

function openImagePicker() {
  saveRange()
  pickerShow.value = true
}
function onPickImage(img) {
  restoreRange()
  const html = `<img src="${img.url}" style="max-width:100%;height:auto;display:block;margin:12px 0;border-radius:8px;" alt="">`
  document.execCommand('insertHTML', false, html)
  pickerShow.value = false
  emitUpdate()
}

function insertLink() {
  const url = window.prompt('请输入链接地址（含 http(s)://）')
  if (!url) return
  exec('createLink', url)
}
</script>

<template>
  <div class="rich-editor overflow-hidden rounded-xl border border-brand-100 bg-white">
    <div class="flex flex-wrap items-center gap-0.5 border-b border-brand-100 bg-brand-50/40 p-1.5">
      <button type="button" class="tb-btn font-bold" title="加粗" @mousedown.prevent="exec('bold')">B</button>
      <button type="button" class="tb-btn italic" title="斜体" @mousedown.prevent="exec('italic')">I</button>
      <button type="button" class="tb-btn underline" title="下划线" @mousedown.prevent="exec('underline')">U</button>
      <span class="mx-1 h-4 w-px bg-brand-200" />
      <button type="button" class="tb-btn" title="二级标题" @mousedown.prevent="exec('formatBlock', 'H2')">H2</button>
      <button type="button" class="tb-btn" title="三级标题" @mousedown.prevent="exec('formatBlock', 'H3')">H3</button>
      <button type="button" class="tb-btn" title="正文段落" @mousedown.prevent="exec('formatBlock', 'P')">正文</button>
      <span class="mx-1 h-4 w-px bg-brand-200" />
      <button type="button" class="tb-btn" title="无序列表" @mousedown.prevent="exec('insertUnorderedList')">• 列表</button>
      <button type="button" class="tb-btn" title="有序列表" @mousedown.prevent="exec('insertOrderedList')">1. 列表</button>
      <span class="mx-1 h-4 w-px bg-brand-200" />
      <button type="button" class="tb-btn" title="左对齐" @mousedown.prevent="exec('justifyLeft')">左</button>
      <button type="button" class="tb-btn" title="居中" @mousedown.prevent="exec('justifyCenter')">中</button>
      <button type="button" class="tb-btn" title="清除格式" @mousedown.prevent="exec('removeFormat')">清除</button>
      <span class="mx-1 h-4 w-px bg-brand-200" />
      <button type="button" class="tb-btn" title="插入链接" @mousedown.prevent="insertLink">链接</button>
      <button type="button" class="tb-btn text-brand-600" title="插入图片" @mousedown.prevent="openImagePicker">
        <van-icon name="photograph" size="14" /> 图片
      </button>
    </div>

    <div
      ref="editor"
      contenteditable="true"
      class="rt-content min-h-[240px] px-3 py-3 text-sm leading-relaxed text-brand-900 outline-none"
      :data-placeholder="placeholder"
      @input="emitUpdate"
      @blur="saveRange"
      @keyup="saveRange"
      @mouseup="saveRange"
    />

    <MediaPickerDialog v-model:show="pickerShow" @select="onPickImage" />
  </div>
</template>

<style scoped>
.tb-btn {
  min-width: 28px;
  padding: 4px 8px;
  border-radius: 6px;
  font-size: 13px;
  line-height: 1.2;
  color: rgba(42, 64, 48, 0.8);
  transition: background 0.15s;
}
.tb-btn:hover {
  background: #fff;
}
.rt-content:empty::before {
  content: attr(data-placeholder);
  color: rgba(42, 64, 48, 0.35);
}
:deep(.rt-content p) {
  margin: 0.5em 0;
}
:deep(.rt-content h2) {
  font-size: 1.15rem;
  font-weight: 600;
  margin: 0.9em 0 0.4em;
}
:deep(.rt-content h3) {
  font-size: 1rem;
  font-weight: 600;
  margin: 0.8em 0 0.3em;
}
:deep(.rt-content img) {
  max-width: 100%;
  height: auto;
}
:deep(.rt-content ul),
:deep(.rt-content ol) {
  padding-left: 1.4em;
  margin: 0.5em 0;
}
:deep(.rt-content a) {
  color: #15803d;
  text-decoration: underline;
}
</style>
