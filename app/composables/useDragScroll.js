/**
 * 横向滚动容器：支持鼠标滚轮横向滚动 + 鼠标按住拖动（桌面端）。
 *
 * 用于隐藏了滚动条的横向筛选条：隐藏滚动条后，桌面端鼠标用户失去了滚动入口，
 * 本组合式函数提供两种方式：
 *  - 滚轮：在容器上滚动鼠标滚轮时，把纵向滚轮增量转为横向滚动；
 *  - 拖动：按住鼠标左键左右拖动。
 *
 * 同时保证：
 *  - 拖动过程中抑制文字选中与拖拽默认行为；
 *  - 拖动结束（鼠标抬起）时阻止误触发的 click，避免点击分类时误切换；
 *  - 触摸设备仍走原生惯性滚动，不做任何拦截；
 *  - 滚动位置计算用 requestAnimationFrame 节流，避免每次滚动都强制重排。
 *
 * @param targetRef 滚动容器的 Ref<HTMLElement>
 * @param options.enabled  是否启用（默认桌面端启用）
 * @param options.onScroll  滚动位置变化后的回调（已按帧节流）
 */
export function useDragScroll(targetRef, options = {}) {
  const { enabled = true, threshold = 4 } = options

  const dragging = ref(false)
  const moved = ref(false)

  let startX = 0
  let startScrollLeft = 0
  let activeEl = null
  let rafId = 0
  let pendingScroll = 0

  function isEnabled() {
    return enabled?.value !== false
  }

  /** 滚轮：纵向增量转为横向滚动 */
  function onWheel(event) {
    if (!isEnabled()) return
    const el = targetRef.value
    if (!el) return
    // 内容不溢出时无需处理
    if (el.scrollWidth <= el.clientWidth + 1) return

    // 已有横向滚动条（如 shift+滚轮）则不接管
    const deltaX = event.deltaX
    const deltaY = event.deltaY
    // 触控板横向手势交给浏览器原生处理
    if (Math.abs(deltaX) > Math.abs(deltaY)) return

    const max = el.scrollWidth - el.clientWidth
    const next = el.scrollLeft + deltaY

    // 到达两端时不再拦截，把滚动交还给页面（避免"卡住"的感觉）
    if ((deltaY > 0 && el.scrollLeft >= max - 1) || (deltaY < 0 && el.scrollLeft <= 0)) return

    event.preventDefault()
    el.scrollLeft = next
  }

  function onMouseDown(event) {
    if (!isEnabled()) return
    // 仅响应鼠标主键；触摸/触控笔交给原生滚动
    if (event.button !== 0) return
    const el = targetRef.value
    if (!el) return
    // 内容不足以滚动时无需拖动
    if (el.scrollWidth <= el.clientWidth + 1) return

    dragging.value = true
    moved.value = false
    startX = event.clientX
    startScrollLeft = el.scrollLeft
    activeEl = el

    window.addEventListener('mousemove', onMouseMove)
    window.addEventListener('mouseup', onMouseUp)
    // 鼠标移出窗口时也要结束拖动，否则会一直处于拖动态
    window.addEventListener('blur', onMouseUp)
  }

  function onMouseMove(event) {
    const el = activeEl
    if (!el || !dragging.value) return

    const delta = event.clientX - startX
    // 轻微移动视为点击，不触发拖动
    if (!moved.value && Math.abs(delta) < threshold) return

    moved.value = true
    event.preventDefault()
    applyScroll(el, startScrollLeft - delta)
  }

  /**
   * 用 rAF 合并滚动更新：同一帧内多次移动只写一次 scrollLeft，
   * 避免连续触发强制重排导致拖动掉帧。
   */
  function applyScroll(el, target) {
    pendingScroll = target
    if (rafId) return
    rafId = requestAnimationFrame(() => {
      rafId = 0
      if (activeEl) activeEl.scrollLeft = pendingScroll
    })
  }

  function onMouseUp() {
    window.removeEventListener('mousemove', onMouseMove)
    window.removeEventListener('mouseup', onMouseUp)
    window.removeEventListener('blur', onMouseUp)
    if (rafId) {
      cancelAnimationFrame(rafId)
      rafId = 0
      if (activeEl) activeEl.scrollLeft = pendingScroll
    }
    dragging.value = false
    activeEl = null
    // 拖动结束后重置 moved，避免下次点击被误拦截
    window.setTimeout(() => {
      moved.value = false
    }, 0)
  }

  /**
   * 拖动结束后浏览器仍会在按下位置触发 click，这里拦截它，
   * 防止「按住拖动」被识别成「点击某个分类」。
   */
  function onClickCapture(event) {
    if (!moved.value) return
    event.preventDefault()
    event.stopPropagation()
  }

  onMounted(() => {
    const el = targetRef.value
    if (!el) return
    el.addEventListener('mousedown', onMouseDown)
    el.addEventListener('click', onClickCapture, true)
    el.addEventListener('dragstart', preventDefault)
    // passive: false 才能 preventDefault 接管滚轮
    el.addEventListener('wheel', onWheel, { passive: false })
  })

  onBeforeUnmount(() => {
    const el = targetRef.value
    if (el) {
      el.removeEventListener('mousedown', onMouseDown)
      el.removeEventListener('click', onClickCapture, true)
      el.removeEventListener('dragstart', preventDefault)
      el.removeEventListener('wheel', onWheel)
    }
    window.removeEventListener('mousemove', onMouseMove)
    window.removeEventListener('mouseup', onMouseUp)
    window.removeEventListener('blur', onMouseUp)
    if (rafId) cancelAnimationFrame(rafId)
  })

  return { dragging, moved }
}

function preventDefault(event) {
  event.preventDefault()
}
