<template>
  <div class="main-view">
    <AppToolbar 
      :image-loaded="imageLoaded"
      :has-history="history.length > 0"
      :mode="mode"
      @set-mode="setMode"
      @file-upload="handleFileUpload"
      @toggle-show-index="handleToggleShowIndex"
      @save-history="saveHistory"
      @redo="handleRedo"
    />
    
    <div class="main-content">
      <ImageViewer 
        :image-url="imageUrl"
        :annotations="annotations"
        :mode="mode"
        :show-index="showIndex"
        @image-loaded="setImageLoaded"
        @select-annotation="highlightAnnotation"
        @region-selected="handleRegionSelected"
        ref="imageViewer"
      />
      
      <AnnotationList 
        :annotations="annotations"
        :mode="mode"
        @select-annotation="highlightAnnotation"
        @update-annotation="updateAnnotation"
        @add-more="enableSelectionMode"
      />
    </div>
    
    <!-- 加载中提示 -->
    <div class="loading" v-if="loading">
      <div class="spinner"></div>
      <p>处理中...</p>
    </div>
    
    <!-- 错误提示 -->
    <div class="error-toast" v-if="errorMessage">
      {{ errorMessage }}
      <button @click="clearError">×</button>
    </div>
  </div>
</template>


<script>
import AppToolbar from '../components/AppToolbar.vue';
import ImageViewer from '../components/ImageViewer.vue';
import AnnotationList from '../components/AnnotationList.vue';
// 导入axios（备用，确保能直接使用）
import axios from 'axios';

export default {
  components: {
    // 注册正确的组件名
    AppToolbar,
    ImageViewer,
    AnnotationList
  },
  data() {
    return {
      imageUrl: '',
      annotations: [],
      mode: 'view', // 'view' 或 'recognize'
      imageLoaded: false,
      loading: false,
      errorMessage: '',
      history: [],
      originalImage: null, // 存储原始图片用于截取
      selectionMode: false, // 是否处于补选模式
      showIndex: false,
      // 后端基础地址（统一管理，方便修改）
      baseApiUrl: 'http://localhost:5000'
    };
  },
  methods: {
    setMode(mode) {
      this.mode = mode;
      this.selectionMode = false;
    },
    setImageLoaded(loaded) {
      this.imageLoaded = loaded;
    },
    async handleFileUpload(file) {
      if (!file) {
        this.errorMessage = '请选择有效的文件';
        return;
      }
      // 保存原始文件
      this.originalImage = file;
      
      // 显示图片
      const reader = new FileReader();
      reader.onload = (e) => {
        this.imageUrl = e.target.result;
        this.annotations = [];
        this.history = [];
        this.errorMessage = ''; // 清空之前的错误提示
      };
      reader.onerror = () => {
        this.errorMessage = '文件读取失败，请选择有效的图片/PDF文件';
      };
      reader.readAsDataURL(file);
    },
    async startFullRecognize() {
      if (!this.originalImage) {
        this.errorMessage = '请先上传文件再进行识别';
        return;
      }
      
      this.loading = true;
      this.errorMessage = '';
      
      try {
        const formData = new FormData();
        formData.append('image', this.originalImage);
        
        // 替换fetch为axios，使用配置好的后端地址
        const response = await axios.post(`${this.baseApiUrl}/process`, formData, {
          timeout: 60000, // 延长超时时间到60秒
          headers: {
            // 让axios自动处理multipart/form-data的边界符
            'Content-Type': undefined
          }
        });
        
        const result = response.data;
        
        // 处理成功响应
        if (result && result.result_json) {
          // 直接使用原图，不替换为服务器返回的图片
          this.annotations = result.result_json.map(item => ({
            ...item,
            highlighted: false      
          }));
          // 保存历史记录
          this.history.push([...this.annotations]);
        } else {
          this.errorMessage = '识别结果格式异常，请检查后端返回数据';
        }
      } catch (error) {
        // 精准的错误分类提示
        if (error.response) {
          // 后端有响应但状态码错误
          if (error.response.status === 404) {
            this.errorMessage = `接口不存在：${this.baseApiUrl}/process，请检查后端地址和路由`;
          } else if (error.response.status === 500) {
            this.errorMessage = '服务器内部错误，请查看后端日志';
          } else {
            this.errorMessage = `识别失败：${error.response.data?.error || `状态码:${error.response.status}`}`;
          }
        } else if (error.request) {
          // 请求已发送但无响应
          this.errorMessage = '服务器连接失败，请检查：1.后端是否启动 2.地址端口是否正确 3.防火墙是否拦截';
        } else {
          // 请求构建失败
          this.errorMessage = `请求失败：${error.message}`;
        }
        console.error('识别请求错误详情：', error);
      } finally {
        this.loading = false;
      }
    },
    async handleRegionSelected(region) {
      if (!this.originalImage) {
        this.errorMessage = '请先上传文件再进行补选';
        return;
      }
      
      this.loading = true;
      this.errorMessage = '';
      
      try {
        // 截取图片区域
        const blob = await this.cropImageRegion(region);
        if (!blob) {
          throw new Error('图片区域截取失败');
        }
        
        const formData = new FormData();
        formData.append('image', blob, 'region.png');
        
        // 使用axios发送补选请求
        const response = await axios.post(`${this.baseApiUrl}/process`, formData, {
          timeout: 60000,
          headers: {
            'Content-Type': undefined
          }
        });
        
        const result = response.data;
        
        if (response.status === 200 && result && result.result_json) {
          // 计算偏移量，调整新标注的坐标
          const offsetX = region.x;
          const offsetY = region.y;
          
          const maxIndex = this.annotations.length > 0 
            ? Math.max(...this.annotations.map(a => a.index)) 
            : 0;
          
          const newAnnotations = result.result_json.map(item => {
              
            // 调整坐标（处理缩放和偏移）
            const adjustedPoints = item.defpoints.map(point => [
              point[0] + offsetX,
              point[1] + offsetY
            ]);
            return {
              ...item,
              defpoints: adjustedPoints,
              index: maxIndex + (item.index || 1), // 确保序号累加
              highlighted: false
            };
          });
          
          // 合并标注
          this.annotations = [...this.annotations, ...newAnnotations];
          // 保存历史记录
          this.history.push([...this.annotations]);
          // 补选完成后保持在补选模式
          this.selectionMode = true;
          this.errorMessage = '补选标注成功';
          setTimeout(() => {
            this.clearError();
          }, 2000);
        } else {
          this.errorMessage = result?.error || '区域识别失败，未返回有效数据';
        }
      } catch (error) {
        if (error.response) {
          this.errorMessage = `补选识别失败：${error.response.data?.error || `状态码:${error.response.status}`}`;
        } else if (error.request) {
          this.errorMessage = '服务器连接失败，请检查后端状态';
        } else {
          this.errorMessage = `补选失败：${error.message}`;
        }
        console.error('补选请求错误详情：', error);
        // 错误时仍然保持在补选模式
        this.selectionMode = true;
      } finally {
        this.loading = false;
      }
    },
    cropImageRegion(region) {
      // 使用canvas截取图片区域，增加错误处理
      return new Promise((resolve, reject) => {
        const img = new Image();
        // 解决跨域问题（如果图片来自不同源）
        img.crossOrigin = 'anonymous';
        img.src = this.imageUrl;
        
        img.onload = () => {
          try {
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');
            if (!ctx) {
              reject(new Error('Canvas上下文创建失败'));
              return;
            }
            
            // 计算实际截取尺寸（考虑缩放）
            const rawWidth = Math.abs(region.width);
            const rawHeight = Math.abs(region.height);
            const width = rawWidth;
            const height = rawHeight;
            
            // 计算截取的起始坐标（处理反向选择）
            const startX = region.width > 0 ? region.x : region.x + region.width;
            const startY = region.height > 0 ? region.y : region.y + region.height;
            
            // 确保坐标在图片范围内
            const clampX = Math.max(0, Math.min(startX, img.width));
            const clampY = Math.max(0, Math.min(startY, img.height));
            const clampWidth = Math.min(width, img.width - clampX);
            const clampHeight = Math.min(height, img.height - clampY);
            
            if (clampWidth <= 0 || clampHeight <= 0) {
              reject(new Error('截取区域无效，请选择有效区域'));
              return;
            }
            
            canvas.width = clampWidth;
            canvas.height = clampHeight;
            
            // 绘制截取的区域
            ctx.drawImage(
              img,
              clampX,
              clampY,
              clampWidth,
              clampHeight,
              0,
              0,
              clampWidth,
              clampHeight
            );
            
            // 转换为Blob
            canvas.toBlob(blob => {
              if (blob) {
                resolve(blob);
              } else {
                reject(new Error('Canvas转换为Blob失败'));
              }
            }, 'image/png', 0.9); // 增加质量参数
          } catch (err) {
            reject(new Error(`截取图片失败：${err.message}`));
          }
        };
        
        img.onerror = (err) => {
          reject(new Error(`图片加载失败：${err.message}`));
        };
      });
    },
    highlightAnnotation(index) {
      // 高亮选中的标注，取消其他标注的高亮
      this.annotations = this.annotations.map(annotation => ({
        ...annotation,
        highlighted: annotation.index === index
      }));
    },
    updateAnnotation(updatedAnnotation) {
      if (!updatedAnnotation || !updatedAnnotation.index) {
        this.errorMessage = '标注数据异常，无法更新';
        return;
      }
      // 更新标注信息
      this.annotations = this.annotations.map(annotation => 
        annotation.index === updatedAnnotation.index 
          ? { ...annotation, ...updatedAnnotation } 
          : annotation
      );
      // 保存历史记录
      this.history.push([...this.annotations]);
      this.errorMessage = '标注更新成功';
      // 3秒后清空成功提示
      setTimeout(() => {
        this.clearError();
      }, 3000);
    },
    enableSelectionMode() {
      this.mode = 'recognize';
      this.selectionMode = true;
      this.errorMessage = '已进入补选模式，请框选需要补充识别的区域';
    },
    handleRedo() {
      if (this.history.length > 0) {
        this.annotations = this.history.pop();
        this.errorMessage = '已恢复上一步标注';
        setTimeout(() => {
          this.clearError();
        }, 2000);
      } else {
        this.errorMessage = '暂无历史记录可恢复';
      }
    },
    handleToggleShowIndex(showIndex) {
      this.showIndex = showIndex;
    },
    saveHistory() {
      const archiveItem = {
        id: Date.now(),
        timestamp: new Date().toISOString(),
        imageUrl: this.imageUrl,
        annotations: JSON.parse(JSON.stringify(this.annotations)),
        originalFilename: this.originalImage?.name || '未知图片'
      };
      const archives = JSON.parse(localStorage.getItem('recognitionArchives') || '[]');
      archives.push(archiveItem);
      localStorage.setItem('recognitionArchives', JSON.stringify(archives));
      this.errorMessage = '存档成功';
      setTimeout(() => this.clearError(), 3000);
    },
    clearError() {
      this.errorMessage = '';
    }
  }
};
</script>

<style scoped>
.main-view {
  display: flex;
  flex-direction: column;
  height: 100vh;
  overflow: hidden;
}

.main-content {
  display: flex;
  flex: 1;
  height: calc(100vh - 60px);
}

.loading {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.5);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  color: white;
}

.spinner {
  width: 40px;
  height: 40px;
  border: 4px solid rgba(255, 255, 255, 0.3);
  border-radius: 50%;
  border-top: 4px solid white;
  animation: spin 1s linear infinite;
  margin-bottom: 10px;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

.error-toast {
  position: fixed;
  bottom: 20px;
  left: 50%;
  transform: translateX(-50%);
  background-color: #ff4444;
  color: white;
  padding: 10px 20px;
  border-radius: 4px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.2);
  z-index: 1000;
  display: flex;
  align-items: center;
  gap: 10px;
  max-width: 80%;
  word-break: break-all;
}

.error-toast button {
  background: none;
  border: none;
  color: white;
  cursor: pointer;
  font-size: 16px;
  width: 20px;
  height: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
}

/* 修复高度溢出问题 */
:deep(.image-viewer) {
  flex: 1;
}

:deep(.annotation-list) {
  min-width: 350px;
  max-width: 450px;
}
</style>