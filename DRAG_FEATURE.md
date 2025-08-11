# 鼠标拖拽功能说明

## 功能概述

为 `AppCarousel` 组件新增了鼠标拖拽切换图片的功能，支持以下特性：

- 🖱️ **鼠标拖拽**：支持鼠标按住拖拽来切换图片
- 📱 **触摸支持**：同时支持移动端触摸拖拽
- 🎯 **智能识别**：根据拖拽距离和方向智能判断切换意图
- 🔄 **平滑过渡**：拖拽过程中实时显示位移效果
- ⏸️ **自动暂停**：拖拽时自动暂停轮播，结束后恢复

## 实现方式

### 1. 创建了通用拖拽Hook

**文件位置**: `src/hooks/useDrag.ts`

这是一个通用的拖拽Hook，可以在其他组件中复用：

```typescript
const { isDragging, deltaX, deltaY } = useDrag(elementRef, {
  threshold: 50,           // 拖拽阈值
  onDragStart: () => {},   // 开始拖拽回调
  onDragMove: (deltaX, deltaY) => {},  // 拖拽移动回调
  onDragEnd: (deltaX, deltaY) => {},   // 结束拖拽回调
  onSwipeLeft: () => {},   // 左滑回调
  onSwipeRight: () => {},  // 右滑回调
  disabled: false          // 是否禁用
})
```

### 2. 集成到轮播组件

**修改文件**: `src/components/AppCarousel/AppCarousel.vue`

主要修改内容：

1. **导入拖拽Hook**
   ```typescript
   import { useDrag } from "@/hooks/useDrag"
   ```

2. **添加拖拽状态**
   ```typescript
   const dragOffset = ref(0)      // 拖拽偏移量
   const isDragActive = ref(false) // 是否正在拖拽
   ```

3. **修改轨道样式计算**
   ```typescript
   const trackStyle = computed(() => {
     // 基础位移 + 拖拽偏移
     const baseTranslateX = -currentIndex.value * itemWidthPercent
     const dragTranslateX = isDragActive.value ? 
       (dragOffset.value / (trackRef.value?.offsetWidth || 1)) * 100 : 0
     const totalTranslateX = baseTranslateX + dragTranslateX
     
     return {
       transform: `translateX(${totalTranslateX}%)`,
       transition: isTransitioning.value && !isDragActive.value ? 
         'transform 300ms ease-in-out' : 'none'
     }
   })
   ```

4. **配置拖拽行为**
   ```typescript
   useDrag(trackRef, {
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
       if (props.autoplay) startAutoplay()
     },
     onSwipeLeft: () => next(),
     onSwipeRight: () => prev()
   })
   ```

5. **添加拖拽样式**
   ```css
   .carousel-track {
     cursor: grab;
     user-select: none;
   }
   
   .carousel-track.is-dragging {
     cursor: grabbing;
   }
   ```

## 使用方法

1. **基本拖拽**：在轮播图上按住鼠标左键并拖拽
2. **切换图片**：向左拖拽超过50px切换到下一张，向右拖拽超过50px切换到上一张
3. **实时反馈**：拖拽过程中可以看到图片跟随鼠标移动
4. **自动恢复**：松开鼠标后图片会自动回到正确位置

## 配置选项

可以通过修改 `useDrag` 的配置来调整拖拽行为：

- `threshold`: 触发切换的最小拖拽距离（默认50px）
- `disabled`: 在过渡动画期间禁用拖拽
- 各种回调函数可以自定义拖拽过程中的行为

## 兼容性

- ✅ 桌面端鼠标拖拽
- ✅ 移动端触摸拖拽
- ✅ 与现有功能完全兼容（箭头按钮、指示器、自动轮播等）
- ✅ 支持无限轮播模式

## 注意事项

1. 拖拽时会自动暂停自动轮播，结束后恢复
2. 在过渡动画期间拖拽功能会被禁用，避免冲突
3. 拖拽阈值设置为50px，可根据需要调整
4. 支持水平拖拽，垂直拖拽不会触发切换
