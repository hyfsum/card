import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [vue()], // 启用 Vue 3 插件
  server: {
    host: '0.0.0.0',
    port: 8080, // 前端服务端口（避免和后端 3000 冲突）
    proxy: {
      // 配置接口代理，解决跨域（转发到后端 3000 端口）
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, '')
      }
    }
  }
})
