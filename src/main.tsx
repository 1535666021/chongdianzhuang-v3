import React from 'react'
import ReactDOM from 'react-dom/client'
import '@/shared/storage/dataMigration'
import AppRoutes from '@/routes'
import { useUIStore } from '@/stores/uiStore'
import './index.css'

// P0-099：启动日志输出版本号 + 构建时间
console.log(`[充电桩订单助手] 版本 ${__APP_VERSION__} · 构建时间 ${__APP_BUILD_TIME__}`)

// 注册 Service Worker（PWA离线支持）
// 注意：必须用相对路径 './sw.js'，GitHub Pages子目录部署下根路径'/sw.js'会404
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('./sw.js', { updateViaCache: 'none' }) // P0-309（增补八）：禁 SW 脚本/更新检查走 HTTP 缓存——每次 update() 真比对服务器，防旧版被缓存挡住
      .then((registration) => {
        console.log('SW registered:', registration.scope)
      })
      .catch((error) => {
        console.log('SW registration failed:', error)
      })
    // P0-309（增补七/十一/十二）：持久存储申请——fire-and-forget 绝不 await 阻塞启动。
    // persisted() 预检：已持久化全程零打扰；未持久化才申请 persist()；被拒→每会话一次降级提示（sessionStorage 守门）
    if (navigator.storage) {
      navigator.storage.persisted()
        .then((already) => (already ? true : navigator.storage.persist()))
        .then((persisted) => {
          if (persisted === false && !sessionStorage.getItem('cdz_persist_warned')) {
            sessionStorage.setItem('cdz_persist_warned', '1')
            useUIStore.getState().showToast('存储未持久化，手机空间不足时数据可能被清理', 'info')
          }
        })
        .catch(() => { /* 持久化 API 不可用时静默，绝不阻塞启动 */ })
    }
  })
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <AppRoutes />
  </React.StrictMode>
)
