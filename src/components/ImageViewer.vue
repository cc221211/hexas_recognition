<template>
  <div class="image-viewer" ref="viewerContainer">
    <div 
      class="image-container" 
      ref="imageContainer"
      :style="{ transform: `scale(${scale}) translate(${x}px, ${y}px)` }"
      @mousewheel="handleZoom"
    >
      <!-- 拖动层 -->
      <div 
        class="drag-overlay" 
        v-if="mode === 'view'"
        @mousedown="startDrag"
        @mouseup="endDrag"
        @mousemove="handleDrag"
      ></div>
      <!-- 框选层 -->
      <div 
        class="selection-overlay" 
        v-if="mode === 'recognize'"
        @mousedown="startDrag"
        @mouseup="endDrag"
        @mousemove="handleDrag"
      ></div>
      <img 
        ref="image"
        :src="imageUrl" 
        alt="图纸" 
        @load="onImageLoad"
        v-if="imageUrl"
      >
      
      <!-- 标注框 -->
      <div 
      v-for="annotation in annotations" 
      :key="annotation.index"
      class="annotation-box"
      :style="{
        left: `${computeLeft(annotation.defpoints)}px`,
        top: `${computeTop(annotation.defpoints)}px`,
        width: `${computeWidth(annotation.defpoints)}px`,
        height: `${computeHeight(annotation.defpoints)}px`,
        border: annotation.highlighted ? '2px solid red' : '2px solid blue'
      }"
      @click.stop="selectAnnotation(annotation.index)"
    >
        <!-- 使用CSS多边形绘制四边形 -->
        <div 
          class="annotation-polygon"
          :style="{
            clipPath: `polygon(${annotation.defpoints.map(p => `${p[0] - Math.min(...annotation.defpoints.map(p => p[0]))}px ${p[1] - Math.min(...annotation.defpoints.map(p => p[1]))}px`).join(', ')})`,
            backgroundColor: annotation.highlighted ? 'rgba(255, 0, 0, 0.1)' : 'rgba(0, 0, 255, 0.1)'
          }"
        ></div>
        <!-- 使用绝对定位显示序号 -->
        <div 
          v-if="showIndex || annotation.highlighted"
          class="annotation-index"
          :style="{
            left: '0px',
            top: '-25px'
          }"
        >{{ annotation.index }}</div>
      </div>
      
      <!-- 截取框 (仅在识别模式显示) -->
      <div 
        v-if="mode === 'recognize' && isSelecting"
        class="selection-box"
        :style="{
          left: `${selection.startX}px`,
          top: `${selection.startY}px`,
          width: `${selection.width}px`,
          height: `${selection.height}px`
        }"
      ></div>
    </div>
  </div>
</template>

<script>
export default {
  props: {
    imageUrl: String,
    annotations: Array,
    mode: String,
    showIndex: Boolean,
  },
  data() {
    return {
      scale: 1,
      x: 0,
      y: 0,
      isDragging: false,
      dragStart: { x: 0, y: 0 },
      imageSize: { width: 0, height: 0 },
      isSelecting: false,
      selection: {
        startX: 0,
        startY: 0,
        width: 0,
        height: 0
      }
    };
  },
  methods: {
    computeLeft(points) {
    const left = Math.min(...points.map(p => p[0]));
    console.log('Annotation left:', left);
    return left;
  },
  
  computeTop(points) {
    const top = Math.min(...points.map(p => p[1]));
    console.log('Annotation top:', top);
    return top;
  },
  
  computeWidth(points) {
    const width = Math.max(...points.map(p => p[0])) - Math.min(...points.map(p => p[0]));
    console.log('Annotation width:', width);
    return width;
  },
  
  computeHeight(points) {
    const height = Math.max(...points.map(p => p[1])) - Math.min(...points.map(p => p[1]));
    console.log('Annotation height:', height);
    return height;
  },

    onImageLoad(e) {
      this.imageSize.width = e.target.width;
      this.imageSize.height = e.target.height;
      this.$emit('image-loaded', true);
      
      // 计算并设置默认居中
      this.centerImage();
    },
    centerImage() {
      // 确保容器已渲染
      this.$nextTick(() => {
        const viewer = this.$refs.viewerContainer;
        if (viewer) {
          const containerWidth = viewer.clientWidth;
          const containerHeight = viewer.clientHeight;
          
          // 计算居中需要的位移
          this.x = (containerWidth - this.imageSize.width) / 2;
          this.y = (containerHeight - this.imageSize.height) / 2;
        }
      });
    },
    startDrag(e) {
      e.stopPropagation();
      if (this.mode === 'view' && e.button === 0) {
        // 查看模式下允许拖动
        this.isDragging = true;
        this.dragStart.x = e.clientX - this.x;
        this.dragStart.y = e.clientY - this.y;
      } else if (this.mode === 'recognize' && e.button === 0) {
        // 识别模式下允许框选
        this.isSelecting = true;
        // 获取图片容器相对于视口的位置
        const rect = this.$refs.imageContainer.getBoundingClientRect();
        // 计算点击位置在图片容器内的坐标（考虑缩放和位移）
        this.selection.startX = (e.clientX - rect.left) / this.scale;
        this.selection.startY = (e.clientY - rect.top) / this.scale;
        this.selection.width = 0;
        this.selection.height = 0;
      }
    },
    endDrag() {
      this.isDragging = false;
      if (this.mode === 'recognize' && this.isSelecting) {
        this.isSelecting = false;
        // 确保选择区域有效
        if (Math.abs(this.selection.width) > 10 && Math.abs(this.selection.height) > 10) {
          this.$emit('region-selected', {
            x: this.selection.startX,
            y: this.selection.startY,
            width: this.selection.width,
            height: this.selection.height,
            scale: this.scale
          });
        }
      }
    },
    handleDrag(e) {
      if (this.isDragging && this.mode === 'view') {
        // 只有查看模式下才允许拖动
        this.x = e.clientX - this.dragStart.x;
        this.y = e.clientY - this.dragStart.y;
      } else if (this.isSelecting && this.mode === 'recognize') {
        // 只有识别模式下才允许框选
        const rect = this.$refs.imageContainer.getBoundingClientRect();
        // 计算当前鼠标位置在图片容器内的坐标（考虑缩放和位移）
        const currentX = (e.clientX - rect.left) / this.scale;
        const currentY = (e.clientY - rect.top) / this.scale;
        
        this.selection.width = currentX - this.selection.startX;
        this.selection.height = currentY - this.selection.startY;
      }
    },
    handleZoom(e) {
      e.preventDefault();
      if (this.mode !== 'view') return;
      
      const delta = e.deltaY > 0 ? -0.1 : 0.1;
      const newScale = Math.max(0.1, Math.min(5, this.scale + delta));
      this.scale = newScale;
    },
    getBoxWidth(points) {
      return Math.max(...points.map(p => p[0])) - Math.min(...points.map(p => p[0]));
    },
    getBoxHeight(points) {
      return Math.max(...points.map(p => p[1])) - Math.min(...points.map(p => p[1]));
    },
    selectAnnotation(index) {
      this.$emit('select-annotation', index);
    },
    resetView() {
      this.scale = 1;
      this.x = 0;
      this.y = 0;
    }
  }
};
</script>

<style scoped>
.image-viewer {
  flex: 1;
  overflow: auto;
  position: relative;
  background-color: #f9f9f9;
}

.image-container {
  position: relative;
  transform-origin: 0 0;
}

.annotation-box {
  position: absolute;
  pointer-events: auto;
  cursor: pointer;
  z-index: 10;
}

.annotation-polygon {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 1;
}

.annotation-index {
  position: absolute;
  background-color: red;
  color: white;
  width: 20px;
  height: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  z-index: 2;
}

/* 截取框样式 */
.selection-box {
  position: absolute;
  border: 2px dashed #42b983;
  background-color: rgba(66, 185, 131, 0.2);
  pointer-events: none;
  z-index: 10;
}
/* 拖动和框选覆盖层 */
.drag-overlay,
.selection-overlay {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  cursor: grab;
  z-index: 5;
}

.drag-overlay:active {
  cursor: grabbing;
}

.selection-overlay {
  cursor: crosshair;
}

/* 确保图片显示在覆盖层下方 */
img {
  position: relative;
  z-index: 1;
}
</style>