<template>
  <div class="toolbar">
    <div class="mode-controls">
      <button 
        :class="{ active: mode === 'view' }" 
        @click="setMode('view')"
      >
        查看模式
      </button>
      <button 
        :class="{ active: mode === 'recognize' }" 
        @click="setMode('recognize')"
      >
        识别模式
      </button>
    </div>
    
    <div class="file-controls">
      <label class="upload-btn">
        上传文件
        <input 
          type="file" 
          accept="image/jpeg,image/png,.pdf" 
          @change="handleFileUpload"
          hidden
        >
      </label>
      <button @click="toggleShowIndex" :class="{ active: showIndex }">
        {{ showIndex ? '隐藏序号' : '显示序号' }}
      </button>
      <button @click="saveHistory" :disabled="!imageLoaded">
        存档
      </button>
      <button @click="handleRedo" :disabled="!hasHistory">
        重做
      </button>
    </div>
  </div>
</template>

<script>
export default {
  props: {
    imageLoaded: Boolean,
    hasHistory: Boolean,
    mode: String,
  },
  data() {
    return {
      showIndex: false
    };
  },
  methods: {
    setMode(mode) {
      this.$emit('set-mode', mode);
    },
    handleFileUpload(e) {
      const file = e.target.files[0];
      if (file) {
        this.$emit('file-upload', file);
        e.target.value = ''; // 重置输入，允许重复上传同一文件
      }
    },
    handleRecognize() {
      this.$emit('start-recognize');
    },
    handleRedo() {
      this.$emit('redo');
    },
    toggleShowIndex() {
      this.showIndex = !this.showIndex;
      this.$emit('toggle-show-index', this.showIndex);
    },
    saveHistory() {
      this.$emit('save-history');
    }
  }
};
</script>

<style scoped>
.toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 20px;
  background-color: #f5f5f5;
  border-bottom: 1px solid #ddd;
}

.mode-controls button {
  margin-right: 10px;
  padding: 8px 16px;
  border: none;
  background-color: #e0e0e0;
  cursor: pointer;
}

.mode-controls button.active {
  background-color: #42b983;
  color: white;
}

.file-controls {
  display: flex;
  gap: 10px;
}

.upload-btn {
  padding: 8px 16px;
  background-color: #2196f3;
  color: white;
  cursor: pointer;
  display: inline-block;
}

button {
  padding: 8px 16px;
  border: none;
  background-color: #e0e0e0;
  cursor: pointer;
}

button:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}
</style>