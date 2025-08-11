import { ref, onMounted, onUnmounted, type Ref } from 'vue'

interface DragOptions {
  threshold?: number // 拖拽阈值，超过这个距离才触发拖拽
  onDragStart?: (event: MouseEvent | TouchEvent) => void
  onDragMove?: (deltaX: number, deltaY: number, event: MouseEvent | TouchEvent) => void
  onDragEnd?: (deltaX: number, deltaY: number, event: MouseEvent | TouchEvent) => void
  onSwipeLeft?: () => void
  onSwipeRight?: () => void
  disabled?: Ref<boolean> | boolean
}

export function useDrag(element: Ref<HTMLElement | undefined>, options: DragOptions = {}) {
  const {
    threshold = 50,
    onDragStart,
    onDragMove,
    onDragEnd,
    onSwipeLeft,
    onSwipeRight,
    disabled = false
  } = options

  const isDragging = ref(false)
  const startX = ref(0)
  const startY = ref(0)
  const currentX = ref(0)
  const currentY = ref(0)
  const deltaX = ref(0)
  const deltaY = ref(0)

  // 获取事件的坐标（兼容鼠标和触摸事件）
  function getEventCoordinates(event: MouseEvent | TouchEvent) {
    if ('touches' in event && event.touches.length > 0) {
      return {
        x: event.touches[0].clientX,
        y: event.touches[0].clientY
      }
    }
    return {
      x: (event as MouseEvent).clientX,
      y: (event as MouseEvent).clientY
    }
  }

  // 检查是否禁用
  function isDisabled() {
    return typeof disabled === 'boolean' ? disabled : disabled.value
  }

  // 开始拖拽
  function handleStart(event: MouseEvent | TouchEvent) {
    if (isDisabled()) return

    const coords = getEventCoordinates(event)
    startX.value = coords.x
    startY.value = coords.y
    currentX.value = coords.x
    currentY.value = coords.y
    deltaX.value = 0
    deltaY.value = 0
    isDragging.value = true

    // 阻止默认行为（如图片拖拽、文本选择等）
    event.preventDefault()

    onDragStart?.(event)

    // 添加全局事件监听器
    document.addEventListener('mousemove', handleMove, { passive: false })
    document.addEventListener('mouseup', handleEnd, { passive: false })
    document.addEventListener('touchmove', handleMove, { passive: false })
    document.addEventListener('touchend', handleEnd, { passive: false })
  }

  // 拖拽移动
  function handleMove(event: MouseEvent | TouchEvent) {
    if (!isDragging.value || isDisabled()) return

    const coords = getEventCoordinates(event)
    currentX.value = coords.x
    currentY.value = coords.y
    deltaX.value = currentX.value - startX.value
    deltaY.value = currentY.value - startY.value

    // 阻止默认行为
    event.preventDefault()

    onDragMove?.(deltaX.value, deltaY.value, event)
  }

  // 结束拖拽
  function handleEnd(event: MouseEvent | TouchEvent) {
    if (!isDragging.value) return

    isDragging.value = false

    // 移除全局事件监听器
    document.removeEventListener('mousemove', handleMove)
    document.removeEventListener('mouseup', handleEnd)
    document.removeEventListener('touchmove', handleMove)
    document.removeEventListener('touchend', handleEnd)

    // 判断是否为滑动手势
    const absDeltaX = Math.abs(deltaX.value)
    const absDeltaY = Math.abs(deltaY.value)

    // 水平滑动且超过阈值
    if (absDeltaX > threshold && absDeltaX > absDeltaY) {
      if (deltaX.value > 0) {
        onSwipeRight?.()
      } else {
        onSwipeLeft?.()
      }
    }

    onDragEnd?.(deltaX.value, deltaY.value, event)

    // 重置状态
    deltaX.value = 0
    deltaY.value = 0
  }

  // 绑定事件监听器
  function bindEvents() {
    if (!element.value) return

    element.value.addEventListener('mousedown', handleStart, { passive: false })
    element.value.addEventListener('touchstart', handleStart, { passive: false })
  }

  // 解绑事件监听器
  function unbindEvents() {
    if (!element.value) return

    element.value.removeEventListener('mousedown', handleStart)
    element.value.removeEventListener('touchstart', handleStart)
  }

  onMounted(() => {
    bindEvents()
  })

  onUnmounted(() => {
    unbindEvents()
    // 清理全局事件监听器
    document.removeEventListener('mousemove', handleMove)
    document.removeEventListener('mouseup', handleEnd)
    document.removeEventListener('touchmove', handleMove)
    document.removeEventListener('touchend', handleEnd)
  })

  return {
    isDragging,
    deltaX,
    deltaY,
    bindEvents,
    unbindEvents
  }
}
