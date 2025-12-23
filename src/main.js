import Vue from 'vue'
import App from './App.vue'
import axios from 'axios'

// 配置axios全局实例，适配Flask后端接口
Vue.prototype.$axios = axios.create({
  baseURL: 'http://localhost:5000', // Flask默认端口，需与后端一致
  timeout: 30000, // OCR识别耗时较长，延长超时时间
  // headers: {
  //   'Content-Type': 'multipart/form-data'
  // }
})

// 全局错误拦截
axios.interceptors.response.use(
  response => response,
  error => {
    console.error('接口请求错误：', error.message)
    // 可全局提示错误，比如结合Element UI
    return Promise.reject(error)
  }
)

Vue.config.productionTip = false

new Vue({
  render: h => h(App)
}).$mount('#app')