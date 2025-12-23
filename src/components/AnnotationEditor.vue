<template>
  <div class="editor-modal">
    <div class="modal-content">
      <div class="modal-header">
        <h3>编辑标注 #{{ annotation.index }}</h3>
        <button class="close-btn" @click="close">×</button>
      </div>
      
      <div class="modal-body">
        <div class="form-group">
          <label>识别文本</label>
          <input 
            type="text" 
            v-model="form.visible_text"
          >
        </div>
        
        <div class="form-group">
          <label>项目类型</label>
          <select v-model="form.project_name">
            <option value="">未分类</option>
            <option value="尺寸">尺寸</option>
            <option value="粗糙度">粗糙度</option>
            <option value="垂直度">垂直度</option>
            <option value="平行度">平行度</option>
            <option value="角度">角度</option>
            <option value="直径">直径</option>
            <option value="跳动">跳动</option>
            <option value="半径">半径</option>
          </select>
        </div>
        
        <div class="form-row">
          <div class="form-group">
            <label>上偏差</label>
            <input 
              type="number" 
              step="0.001"
              v-model="form.upper_tolerance"
            >
          </div>
          
          <div class="form-group">
            <label>下偏差</label>
            <input 
              type="number" 
              step="0.001"
              v-model="form.lower_tolerance"
            >
          </div>
        </div>
        
        <div class="form-group">
          <label>置信度</label>
          <input 
            type="number" 
            step="0.01"
            min="0"
            max="1"
            v-model="form.score"
          >
        </div>
      </div>
      
      <div class="modal-footer">
        <button @click="close">取消</button>
        <button @click="save">保存</button>
      </div>
    </div>
  </div>
</template>

<script>
export default {
  props: {
    annotation: Object
  },
  data() {
    return {
      form: {
        index: null,
        visible_text: '',
        project_name: '',
        upper_tolerance: null,
        lower_tolerance: null,
        score: 0,
        defpoints: []
      }
    };
  },
  created() {
    // 初始化表单数据
    this.form = { ...this.annotation };
  },
  methods: {
    save() {
      this.$emit('save', this.form);
    },
    close() {
      this.$emit('close');
    }
  }
};
</script>

<style scoped>
.editor-modal {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.modal-content {
  width: 400px;
  background-color: white;
  border-radius: 6px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
}

.modal-header {
  padding: 15px;
  border-bottom: 1px solid #eee;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.close-btn {
  background: none;
  border: none;
  font-size: 20px;
  cursor: pointer;
}

.modal-body {
  padding: 15px;
}

.form-group {
  margin-bottom: 15px;
}

.form-group label {
  display: block;
  margin-bottom: 5px;
  font-weight: bold;
  font-size: 14px;
}

.form-group input,
.form-group select {
  width: 100%;
  padding: 8px;
  border: 1px solid #ddd;
  border-radius: 4px;
}

.form-row {
  display: flex;
  gap: 10px;
}

.form-row .form-group {
  flex: 1;
}

.modal-footer {
  padding: 15px;
  border-top: 1px solid #eee;
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}

.modal-footer button {
  padding: 8px 16px;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}

.modal-footer button:first-child {
  background-color: #e0e0e0;
}

.modal-footer button:last-child {
  background-color: #42b983;
  color: white;
}
</style>