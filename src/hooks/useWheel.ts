import { ref, onMounted, onUnmounted, type Ref } from 'vue'

interface WheelOptions {
  threshold?: number // 滚轮阈值，累积滚动距离超过这个值才触发
  debounceTime?: number // 防抖时间，避免频繁触发
  onWheelUp?: () => void // 向上滚动回调
  onWheelDown?: () => void // 向下滚动回调
  disabled?: Ref<boolean> | boolean // 是否禁用
  preventDefault?: boolean // 是否阻止默认滚动行为
}

export function useWheel(element: Ref<HTMLElement | undefined>, options: WheelOptions = {}) {
  const {
    threshold = 100,
    debounceTime = 150,
    onWheelUp,
    onWheelDown,
    disabled = false,
    preventDefault = true
  } = options

  const isWheeling = ref(false)
  const accumulatedDelta = ref(0)
  let debounceTimer: number | null = null

  // 检查是否禁用
  function isDisabled() {
    return typeof disabled === 'boolean' ? disabled : disabled.value
  }

  // 重置累积滚动距离
  function resetAccumulated() {
    accumulatedDelta.value = 0
  }

  // 处理滚轮事件
  function handleWheel(event: WheelEvent) {
    if (isDisabled()) return

    // 阻止默认滚动行为（可选）
    if (preventDefault) {
      event.preventDefault()
    }

    // 累积滚动距离
    accumulatedDelta.value += event.deltaY

    // 设置滚动状态
    isWheeling.value = true

    // 检查是否达到阈值
    if (Math.abs(accumulatedDelta.value) >= threshold) {
      if (accumulatedDelta.value > 0) {
        // 向下滚动（下一张）
        onWheelDown?.()
      } else {
        // 向上滚动（上一张）
        onWheelUp?.()
      }
      
      // 重置累积距离
      resetAccumulated()
    }

    // 防抖处理
    if (debounceTimer) {
      clearTimeout(debounceTimer)
    }

    debounceTimer = window.setTimeout(() => {
      isWheeling.value = false
      resetAccumulated()
    }, debounceTime)
  }

  // 绑定事件监听器
  function bindEvents() {
    if (!element.value) return
    element.value.addEventListener('wheel', handleWheel, { passive: !preventDefault })
  }

  // 解绑事件监听器
  function unbindEvents() {
    if (!element.value) return
    element.value.removeEventListener('wheel', handleWheel)
  }

  onMounted(() => {
    bindEvents()
  })

  onUnmounted(() => {
    unbindEvents()
    if (debounceTimer) {
      clearTimeout(debounceTimer)
    }
  })

  return {
    isWheeling,
    accumulatedDelta,
    bindEvents,
    unbindEvents,
    resetAccumulated
  }
}
