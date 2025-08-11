<template>
<div class="carousel-container" @mouseenter="handleMouseEnter" @mouseleave="handleMouseLeave">
  <!-- 轮播轨道 -->
  <div ref="trackRef" class="carousel-track" :class="{ 'is-dragging': isDragActive }" :style="trackStyle" @transitionend="handleTransitionEnd">
    <slot />
  </div>

  <!-- 导航按钮 -->
  <button v-if="props.showArrows" class="carousel-btn carousel-btn-prev" @click="prev" :disabled="isTransitioning">
    &#8249;
  </button>
  <button v-if="props.showArrows" class="carousel-btn carousel-btn-next" @click="next" :disabled="isTransitioning">
    &#8250;
  </button>

  <!-- 指示器 -->
  <div v-if="props.showIndicators" class="carousel-indicators">
    <button v-for="(_, index) in realItemCount" :key="index" class="carousel-indicator"
      :class="{ active: index === realIndex }" @click="goTo(index)" />
  </div>
</div>
</template>

<script setup lang="ts">
import { computed, provide, ref, onMounted, onUnmounted, nextTick } from "vue"
import { useDrag } from "@/hooks/useDrag"
import { useWheel } from "@/hooks/useWheel"

interface CarouselItem {
  id: string
  data?: any
}

interface Props {
  autoplay?: boolean
  interval?: number
  showIndicators?: boolean
  showArrows?: boolean
  initialIndex?: number
}

const props = withDefaults(defineProps<Props>(), {
  autoplay: true,
  interval: 3000,
  showIndicators: true,
  showArrows: true,
  initialIndex: 0
})

const emit = defineEmits<{
  change: [index: number]
}>()

// 轮播轨道Ref
const trackRef = ref<HTMLDivElement>()
// 当前激活的索引（包含克隆项目）
const currentIndex = ref(1)
// 子组件实例集合
const items = ref<CarouselItem[]>([])
// 是否在过渡状态中
const isTransitioning = ref(false)
// 自动轮播计时器
let autoplayTimer: number | null = null
// 拖拽偏移量
const dragOffset = ref(0)
// 是否正在拖拽
const isDragActive = ref(false)
// 计算真实项的数量（排除首尾克隆项）
const realItemCount = computed(() => Math.max(0, items.value.length))
// 当前实际索引（0 ~ realItemCount-1）
const realIndex = computed(() => {
  if (realItemCount.value === 0) return 0
  if (currentIndex.value === 0) return realItemCount.value - 1
  if (currentIndex.value === realItemCount.value + 1) return 0
  return currentIndex.value - 1
})

// 轨道位置样式
const trackStyle = computed(() => {
  const totalItems = realItemCount.value + (realItemCount.value > 1 ? 2 : 0)
  const itemWidthPercent = totalItems > 0 ? 100 / totalItems : 100

  // 基础位移 + 拖拽偏移
  const baseTranslateX = -currentIndex.value * itemWidthPercent
  const dragTranslateX = isDragActive.value ? (dragOffset.value / (trackRef.value?.offsetWidth || 1)) * 100 : 0
  const totalTranslateX = baseTranslateX + dragTranslateX

  return {
    transform: `translateX(${totalTranslateX}%)`,
    transition: isTransitioning.value && !isDragActive.value ? 'transform 300ms ease-in-out' : 'none',
    display: 'flex',
    width: `${totalItems * 100}%`
  }
})

// 为子组件提供注册方法
provide('carousel', {
  registerItem(item: CarouselItem) {
    items.value.push(item)
    nextTick(() => {
      setupClones()
    })
  },
  unregisterItem(item: CarouselItem) {
    items.value = items.value.filter(i => i !== item)
    nextTick(() => {
      setupClones()
    })
  },
  insertItem(item: CarouselItem, index: number) {
    insertItemAt(index, item)
  }
})

// 设置克隆项（用于无限轮播）
function setupClones() {
  if (!trackRef.value || realItemCount.value === 0) return

  const track = trackRef.value
  const children = Array.from(track.children) as HTMLElement[]

  // 移除现有的克隆项
  children.forEach(child => {
    if (child.classList.contains('carousel-clone')) {
      child.remove()
    }
  })

  // 重新获取清理后的子元素
  const cleanChildren = Array.from(track.children) as HTMLElement[]
  const totalItems = realItemCount.value + (realItemCount.value > 1 ? 2 : 0) // 真实项目 + 克隆项目
  const itemWidth = `${100 / totalItems}%`

  // 设置所有现有项目的宽度
  cleanChildren.forEach(child => {
    child.style.width = itemWidth
  })

  if (realItemCount.value > 1) {
    // 克隆最后一项到开头
    const lastItem = cleanChildren[cleanChildren.length - 1]
    if (lastItem) {
      const firstClone = lastItem.cloneNode(true) as HTMLElement
      firstClone.classList.add('carousel-clone')
      firstClone.style.width = itemWidth
      track.insertBefore(firstClone, track.firstChild)
    }

    // 克隆第一项到末尾
    const firstItem = cleanChildren[0]
    if (firstItem) {
      const lastClone = firstItem.cloneNode(true) as HTMLElement
      lastClone.classList.add('carousel-clone')
      lastClone.style.width = itemWidth
      track.appendChild(lastClone)
    }
  }
}

// 处理过渡结束
function handleTransitionEnd() {
  isTransitioning.value = false

  // 无限轮播逻辑：当到达克隆项时，立即跳转到对应的真实项
  if (currentIndex.value === 0) {
    currentIndex.value = realItemCount.value
  } else if (currentIndex.value === realItemCount.value + 1) {
    currentIndex.value = 1
  }
}

// 滑动到指定索引
function slideTo(index: number) {
  if (isTransitioning.value || realItemCount.value === 0) return

  isTransitioning.value = true
  currentIndex.value = index
  emit('change', realIndex.value)
}

// 下一张
function next() {
  slideTo(currentIndex.value + 1)
}

// 上一张
function prev() {
  slideTo(currentIndex.value - 1)
}

// 跳转到指定真实索引
function goTo(index: number) {
  slideTo(index + 1)
}

// 开始自动轮播
function startAutoplay() {
  if (!props.autoplay || realItemCount.value <= 1) return

  stopAutoplay()
  autoplayTimer = window.setInterval(() => {
    next()
  }, props.interval)
}

// 停止自动轮播
function stopAutoplay() {
  if (autoplayTimer) {
    clearInterval(autoplayTimer)
    autoplayTimer = null
  }
}

// 鼠标进入时暂停自动轮播
function handleMouseEnter() {
  if (props.autoplay) {
    stopAutoplay()
  }
}

// 鼠标离开时恢复自动轮播
function handleMouseLeave() {
  if (props.autoplay) {
    startAutoplay()
  }
}

// 初始化轮播图位置
function initializeCarousel() {
  setupClones()

  // 根据initialIndex设置初始位置
  const validInitialIndex = Math.max(0, Math.min(props.initialIndex, realItemCount.value - 1))
  if (validInitialIndex > 0 && realItemCount.value > 0) {
    // 无感切换到指定位置（不触发过渡动画）
    currentIndex.value = validInitialIndex + 1 // +1是因为有克隆项偏移
    emit('change', validInitialIndex)
  }

  startAutoplay()
}

onMounted(() => {
  nextTick(() => {
    initializeCarousel()
  })
})

onUnmounted(() => {
  stopAutoplay()
})

// 拖拽功能
const { isDragging } = useDrag(trackRef, {
  threshold: 50,
  disabled: isTransitioning,
  onDragStart: () => {
    isDragActive.value = true
    stopAutoplay()
  },
  onDragMove: (deltaX) => {
    dragOffset.value = deltaX
  },
  onDragEnd: () => {
    isDragActive.value = false
    dragOffset.value = 0
    if (props.autoplay) {
      startAutoplay()
    }
  },
  onSwipeLeft: () => {
    next()
  },
  onSwipeRight: () => {
    prev()
  }
})

// 滚轮功能
const { isWheeling } = useWheel(trackRef, {
  threshold: 100,
  debounceTime: 150,
  disabled: isTransitioning,
  preventDefault: true,
  onWheelUp: () => {
    prev()
  },
  onWheelDown: () => {
    next()
  }
})

// 无感插入项目的方法
function insertItemAt(index: number, itemData: any) {
  const currentRealIndex = realIndex.value

  // 创建新的项目对象（如果传入的不是完整的CarouselItem对象）
  const newItem: CarouselItem = typeof itemData === 'object' && itemData.id
    ? itemData
    : {
      id: Math.random().toString(36).substring(2, 9),
      data: itemData
    }

  // 在指定位置插入项目
  items.value.splice(index, 0, newItem)

  nextTick(() => {
    // 如果在当前显示项目之前插入，需要调整当前索引以保持显示相同内容
    if (index <= currentRealIndex) {
      // 由于插入了新项目，当前显示的项目索引需要+1
      // 但currentIndex包含了克隆偏移，所以直接+1即可
      currentIndex.value = currentIndex.value + 1
    }

    setupClones()
  })

  return newItem
}

// 暴露方法给父组件使用
defineExpose({
  insertItemAt,
  next,
  prev,
  goTo,
  getCurrentIndex: () => realIndex.value,
  getItemCount: () => realItemCount.value
})
</script>

<style scoped>
.carousel-container {
  position: relative;
  width: 100%;
  height: 300px;
  overflow: hidden;
  border-radius: 8px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.carousel-track {
  height: 100%;
  display: flex;
  cursor: default;
  user-select: none;
}

.carousel-track:active {
  cursor: grab;
}

.carousel-track.is-dragging {
  cursor: grabbing;
}

.carousel-btn {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  background: rgba(255, 255, 255, 0.8);
  border: none;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  font-size: 18px;
  font-weight: bold;
  cursor: pointer;
  z-index: 10;
  transition: all 0.3s ease;
  display: flex;
  align-items: center;
  justify-content: center;
}

.carousel-btn:hover {
  background: rgba(255, 255, 255, 0.95);
  transform: translateY(-50%) scale(1.1);
}

.carousel-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
  transform: translateY(-50%) scale(1);
}

.carousel-btn-prev {
  left: 10px;
}

.carousel-btn-next {
  right: 10px;
}

.carousel-indicators {
  position: absolute;
  bottom: 15px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  gap: 8px;
  z-index: 10;
}

.carousel-indicator {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  border: none;
  background: rgba(255, 255, 255, 0.5);
  cursor: pointer;
  transition: all 0.3s ease;
}

.carousel-indicator:hover {
  background: rgba(255, 255, 255, 0.8);
  transform: scale(1.2);
}

.carousel-indicator.active {
  background: white;
  transform: scale(1.3);
}
</style>