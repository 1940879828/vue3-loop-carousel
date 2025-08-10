<template>
<div class="carousel-item">
  <slot />
</div>
</template>

<script setup lang="ts">
import { inject, onMounted, onUnmounted } from 'vue'

interface CarouselContext {
  registerItem: (item: { id: string }) => void
  unregisterItem: (item: { id: string }) => void
}

// 注入父组件提供的方法
const carousel = inject<CarouselContext>('carousel')

// 当前组件实例
const currentInstance = {
  id: Math.random().toString(36).substring(2, 9)
}

onMounted(() => {
  // 向父组件注册当前项
  carousel?.registerItem(currentInstance)
})

onUnmounted(() => {
  // 从父组件注销当前项
  carousel?.unregisterItem(currentInstance)
})
</script>

<style scoped>
.carousel-item {
  flex: 0 0 auto;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
}
</style>