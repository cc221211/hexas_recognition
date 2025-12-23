<template>
  <div class="annotation-list">
    <div class="list-header">
      <h3>标注列表 ({{ annotations.length }})</h3>
      <button @click="handleAddMore" :disabled="mode !== 'recognize'">
        补选标注
      </button>
    </div>
    
    <div class="list-container">
      <div 
        v-for="item in annotations" 
        :key="item.index"
        class="annotation-item"
        :class="{ highlighted: item.highlighted }"
        @click="selectAnnotation(item.index)"
      >
        <div class="item-header">
          <span class="item-index">{{ item.index }}</span>
          <span class="item-name">{{ item.project_name || '未分类' }}</span>
          <span class="item-score">{{ item.score.toFixed(2) }}</span>
        </div>
        <div class="item-content">
          <p>{{ item.visible_text }}</p>
          <div class="tolerance-info">
            <span>上偏差: {{ item.upper_tolerance ?? '无' }}</span>
            <span>下偏差: {{ item.lower_tolerance ?? '无' }}</span>
          </div>
        </div>
        <button class="edit-btn" @click.stop="editAnnotation(item.index)">
          编辑
        </button>
      </div>
      
      <div v-if="annotations.length === 0" class="empty-state">
        暂无标注数据，请上传图片并进行识别
      </div>
    </div>
    
    <!-- 编辑弹窗 -->
    <AnnotationEditor
      v-if="showEditor"
      :annotation="currentAnnotation"
      @save="saveAnnotation"
      @close="closeEditor"
    />
  </div>
</template>

<script>
import AnnotationEditor from './AnnotationEditor.vue';

export default {
  components: { AnnotationEditor },
  props: {
    annotations: Array,
    mode: String,
  },
  data() {
    return {
      showEditor: false,
      currentAnnotation: null
    };
  },
  methods: {
    selectAnnotation(index) {
      this.$emit('select-annotation', index);
    },
    editAnnotation(index) {
      const annotation = this.annotations.find(item => item.index === index);
      if (annotation) {
        this.currentAnnotation = { ...annotation };
        this.showEditor = true;
      }
    },
    saveAnnotation(updatedAnnotation) {
      this.$emit('update-annotation', updatedAnnotation);
      this.showEditor = false;
    },
    closeEditor() {
      this.showEditor = false;
      this.currentAnnotation = null;
    },
    handleAddMore() {
      this.$emit('add-more');
    }
  }
};
</script>

<style scoped>
.annotation-list {
  width: 350px;
  border-left: 1px solid #ddd;
  display: flex;
  flex-direction: column;
}

.list-header {
  padding: 15px;
  border-bottom: 1px solid #ddd;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.list-container {
  flex: 1;
  overflow-y: auto;
  padding: 10px;
}

.annotation-item {
  padding: 10px;
  border: 1px solid #eee;
  border-radius: 4px;
  margin-bottom: 10px;
  cursor: pointer;
  position: relative;
}

.annotation-item.highlighted {
  border-color: #42b983;
  background-color: #f0f9f5;
}

.item-header {
  display: flex;
  justify-content: space-between;
  margin-bottom: 5px;
}

.item-index {
  display: inline-block;
  width: 20px;
  height: 20px;
  background-color: blue;
  color: white;
  text-align: center;
  border-radius: 50%;
  font-size: 12px;
}

.item-name {
  font-weight: bold;
  color: #333;
}

.item-score {
  font-size: 12px;
  color: #666;
}

.item-content {
  font-size: 14px;
}

.tolerance-info {
  display: flex;
  justify-content: space-between;
  margin-top: 5px;
  font-size: 12px;
  color: #666;
}

.edit-btn {
  position: absolute;
  top: 10px;
  right: 10px;
  padding: 3px 8px;
  font-size: 12px;
  background-color: #2196f3;
  color: white;
  border: none;
  border-radius: 3px;
  cursor: pointer;
}

.empty-state {
  text-align: center;
  padding: 20px;
  color: #999;
}
</style>