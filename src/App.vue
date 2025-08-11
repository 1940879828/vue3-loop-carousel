<template>
<div class="app">
  <h1>Vue3 无限轮播组件示例</h1>

  <div class="controls">
    <button @click="insertAtBeginning" class="control-btn">
      在头部插入图片 (无感插入)
    </button>
    <button @click="insertAtCurrent" class="control-btn">
      在当前位置插入图片
    </button>
    <button @click="insertAtEnd" class="control-btn">
      在末尾插入图片
    </button>
  </div>

  <AppCarousel ref="carouselRef" :autoplay="false" :initial-index="1" @change="handleCarouselChange">
    <AppCarouselItem v-for="(slide, index) in slides" :key="slide.id">
      <div class="carousel-slide" :class="`slide-${(index % 3) + 1}`">
        <img :src="slide.src" :alt="slide.alt" class="slide-image" />
        <div class="slide-content">
          <h2>{{ slide.title }}</h2>
          <p>{{ slide.description }}</p>
        </div>
      </div>
    </AppCarouselItem>
  </AppCarousel>

  <div class="info">
    <p>当前显示第 {{ currentSlide + 1 }} 张图片 (共 {{ slides.length }} 张)</p>
    <p>支持鼠标悬停暂停、点击指示器切换、左右箭头导航、鼠标拖拽切换、滚轮切换</p>
    <p>测试无感插入：切换到第二张图片，然后点击"在头部插入图片"按钮</p>
  </div>
</div>
</template>

<script setup lang="ts">
import { ref, nextTick } from 'vue'
import AppCarousel from "./components/AppCarousel/AppCarousel.vue"
import AppCarouselItem from "./components/AppCarousel/AppCarouselItem.vue"

interface Slide {
  id: string
  src: string
  alt: string
  title: string
  description: string
}

// 轮播组件引用
const carouselRef = ref<InstanceType<typeof AppCarousel> & {
  insertItemAt: (index: number, item: any) => any
  goTo: (index: number) => void
  getCurrentIndex: () => number
  getItemCount: () => number
}>()

// 当前轮播图索引
const currentSlide = ref(0)

// 轮播图数据
const slides = ref<Slide[]>([
  {
    id: 'slide-1',
    src: 'https://picsum.photos/400/300?random=1',
    alt: '图片1',
    title: '第一张图片',
    description: '这是第一张轮播图片的描述'
  },
  {
    id: 'slide-2',
    src: 'https://picsum.photos/400/300?random=2',
    alt: '图片2',
    title: '第二张图片',
    description: '这是第二张轮播图片的描述'
  },
  {
    id: 'slide-3',
    src: 'https://picsum.photos/400/300?random=3',
    alt: '图片3',
    title: '第三张图片',
    description: '这是第三张轮播图片的描述'
  }
])

// 处理轮播图切换事件
function handleCarouselChange(index: number) {
  currentSlide.value = index
  console.log('轮播图切换到:', index)
}

// 生成新的轮播图数据
function generateNewSlide(): Slide {
  const randomId = Math.floor(Math.random() * 1000)
  return {
    id: `slide-${Date.now()}-${randomId}`,
    src: `https://picsum.photos/400/300?random=${randomId}`,
    alt: `图片${randomId}`,
    title: `新插入的图片 ${randomId}`,
    description: `这是新插入的第${randomId}张图片`
  }
}

// 在头部插入图片（无感插入）
function insertAtBeginning() {
  const currentIndex = currentSlide.value
  const newSlide = generateNewSlide()

  console.log(`当前显示第${currentIndex + 1}张图片，在头部插入新图片`)

  // 使用轮播组件的无感插入方法
  if (carouselRef.value) {
    carouselRef.value.insertItemAt(0, newSlide)
  }

  // 同时更新本地数据数组以保持数据同步
  slides.value.unshift(newSlide)
}

// 在当前位置插入图片
function insertAtCurrent() {
  const currentIndex = currentSlide.value
  const newSlide = generateNewSlide()

  console.log(`在第${currentIndex + 1}张图片位置插入新图片`)

  // 在当前位置插入新图片
  slides.value.splice(currentIndex, 0, newSlide)

  // 插入后当前图片会被推到下一个位置
  nextTick(() => {
    if (carouselRef.value) {
      carouselRef.value.goTo(currentIndex + 1)
    }
  })
}

// 在末尾插入图片
function insertAtEnd() {
  const newSlide = generateNewSlide()

  console.log('在末尾插入新图片')

  // 在数组末尾插入新图片
  slides.value.push(newSlide)

  // 末尾插入不影响当前显示的图片
}
</script>

<style scoped>
.app {
  max-width: 1200px;
  margin: 0 auto;
  padding: 20px;
  font-family: 'Arial', sans-serif;
}

h1 {
  text-align: center;
  color: #333;
  margin-bottom: 30px;
  font-size: 2.5rem;
  font-weight: 300;
}

.controls {
  display: flex;
  justify-content: center;
  gap: 15px;
  margin-bottom: 30px;
  flex-wrap: wrap;
}

.control-btn {
  padding: 12px 20px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-size: 14px;
  font-weight: 500;
  transition: all 0.3s ease;
  box-shadow: 0 2px 8px rgba(102, 126, 234, 0.3);
}

.control-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
  background: linear-gradient(135deg, #5a6fd8 0%, #6a4190 100%);
}

.control-btn:active {
  transform: translateY(0);
  box-shadow: 0 2px 6px rgba(102, 126, 234, 0.3);
}

.carousel-slide {
  position: relative;
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.slide-image {
  object-fit: contain;
  border-radius: 8px;
}

.slide-content {
  position: absolute;
  bottom: 20px;
  left: 20px;
  background: rgba(0, 0, 0, 0.7);
  color: white;
  padding: 20px;
  border-radius: 8px;
  backdrop-filter: blur(10px);
}

.slide-content h2 {
  margin: 0 0 10px 0;
  font-size: 1.5rem;
  font-weight: 600;
}

.slide-content p {
  margin: 0;
  font-size: 1rem;
  opacity: 0.9;
}

.slide-1 .slide-content {
  background: rgba(255, 99, 132, 0.8);
}

.slide-2 .slide-content {
  background: rgba(54, 162, 235, 0.8);
}

.slide-3 .slide-content {
  background: rgba(255, 206, 86, 0.8);
}

.info {
  text-align: center;
  margin-top: 30px;
  padding: 20px;
  background: #f8f9fa;
  border-radius: 8px;
  border: 1px solid #e9ecef;
}

.info p {
  margin: 10px 0;
  color: #666;
  font-size: 1rem;
}

.info p:first-child {
  font-weight: 600;
  color: #333;
  font-size: 1.1rem;
}
</style>
