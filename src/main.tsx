import React from 'react'
import ReactDOM from 'react-dom/client'
import '@/shared/storage/dataMigration'
import AppRoutes from '@/routes'
import { useUIStore } from '@/stores/uiStore'
import './index.css'

// P0-099：启动日志输出版本号 + 构建时间
console.log(`[充电桩订单助手] 版本 ${__APP_VERSION__} · 构建时间 ${__APP_BUILD_TIME__}`)

// P0-335-R5（甲方12-28令）：JS 侧全链路日志——未捕获错误/未处理 Promise 拒绝 → 经壳桥写 下载/充电桩订单助手/cdz-update.log（与壳日志同一文件）
// 桥由壳 onPageFinished 注入（晚于本 module 执行），轮询等它出现再挂载；非壳环境静默
let __cdzLogArmed = false
// P0-336-R2（甲方12-28令）：壳注入的 INJECT 字符串曾语法错（run40 场）→ 桥缺失 → 本页自愈重建——
// Capacitor 插件方法（check/download/apply/log）在 window.Capacitor.Plugins.CdzUpdater 上一直活着，与壳注入等价。
function healShellBridge(): void {
  try {
    const w = window as unknown as Record<string, any>
    if (w.__CDZ_SHELL__) return
    const P = w.Capacitor?.Plugins?.CdzUpdater
    if (!P || typeof P.download !== 'function') { window.setTimeout(healShellBridge, 500); return }
    w.__CDZ_SHELL__ = {
      check: function () { return P.check() },
      download: function (v: string, onProgress?: (done: number, total: number) => void) {
        return new Promise<boolean>(function (resolve) {
          try { P.addListener('progress', function (e: { done: number; total: number }) { if (onProgress) onProgress(e.done, e.total) }) } catch { /* 静默 */ }
          P.download({ version: v }).then(function (r: { ok?: boolean }) { resolve(!!r.ok) }).catch(function () { resolve(false) })
        })
      },
      apply: function () { return P.apply().then(function () { return true }).catch(function () { return false }) },
      log: function (m: string, t?: string) { try { P.log({ msg: String(m), tag: t || 'JS' }) } catch { /* 静默 */ } },
    }
  } catch { /* 静默 */ }
}
healShellBridge()

function armShellLogger(): void {
  try {
    if (__cdzLogArmed) return
    const b = (window as unknown as { __CDZ_SHELL__?: { log?: (m: string, t?: string) => void } }).__CDZ_SHELL__
    if (!b || typeof b.log !== 'function') { window.setTimeout(armShellLogger, 300); return }
    __cdzLogArmed = true
    // TS 闭包窄化失效：b.log 在回调里不再被窄化，先取局部常量
    const logFn: (m: string, t?: string) => void = b.log
    logFn(`boot v${__APP_VERSION__} t=${__APP_BUILD_TIME__}`, 'BOOT')
    window.addEventListener('error', (e) => {
      logFn(`${e.message} @ ${(e.filename || '').split('/').pop()}:${e.lineno}:${e.colno}`, 'ERR')
    })
    window.addEventListener('unhandledrejection', (e) => {
      logFn(`unhandled rejection: ${String(e.reason).slice(0, 300)}`, 'REJ')
    })
  } catch { /* 静默 */ }
}
armShellLogger()

// P0-317 第六节C：chunk-load 自愈 guard——vite 动态 import 预载失败（vite:preloadError）/ChunkLoadError → 自动 reload 一次（sessionStorage 防循环，与 index.html 内联 guard 同 KEY 互通）
const CHUNK_RELOAD_KEY = 'cdz_chunk_reload_guard'
const CHUNK_RELOAD_TTL = 30000
function tryReloadOnce(reason: string) {
  try {
    const t = parseInt(sessionStorage.getItem(CHUNK_RELOAD_KEY) || '0', 10)
    if (t && Date.now() - t < CHUNK_RELOAD_TTL) return // 防循环：TTL 内只救一次
    sessionStorage.setItem(CHUNK_RELOAD_KEY, String(Date.now()))
    console.warn(`[P0-317] ${reason}，自动重载一次`)
    setTimeout(() => window.location.reload(), 300)
  } catch { /* 防循环优先，静默 */ }
}
window.addEventListener('vite:preloadError', () => tryReloadOnce('资源预载失败(vite:preloadError)'))
window.addEventListener('error', (e) => { if ((e as ErrorEvent)?.error?.name === 'ChunkLoadError') tryReloadOnce('ChunkLoadError') })
window.addEventListener('unhandledrejection', (e) => { if ((e as PromiseRejectionEvent)?.reason?.name === 'ChunkLoadError') tryReloadOnce('ChunkLoadError(async)') })

// 注册 Service Worker（PWA离线支持）
// 注意：必须用相对路径 './sw.js'，GitHub Pages子目录部署下根路径'/sw.js'会404
if (!__APP_SHELL__ && 'serviceWorker' in navigator) { // P0-319：壳内不注册 SW（更新链/SW 提示零启动）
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
