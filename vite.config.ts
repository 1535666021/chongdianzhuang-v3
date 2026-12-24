import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import path from 'path'
import { RELEASE_NOTES } from './src/constants/releaseNotes'

const appVersion = process.env.GITHUB_SHA?.slice(0, 7)
  || process.env.VITE_APP_VERSION
  || Date.now().toString()

// P0-099：构建时间注入（"我的"页版本区块 + 启动日志）
const appBuildTime = process.env.VITE_APP_BUILD_TIME || new Date().toLocaleString('zh-CN') // P0-319：可复现构建覆盖（env 缺省=原行为）

export default defineConfig({
  base: './',
  define: {
    __APP_VERSION__: JSON.stringify(appVersion),
    __APP_SHELL__: JSON.stringify(process.env.VITE_APP_SHELL === 'true'), // P0-319：APK壳构建标记（env 缺省=false）
    __APP_BUILD_TIME__: JSON.stringify(appBuildTime),
    'import.meta.env.VITE_APP_VERSION': JSON.stringify(appVersion),
    'import.meta.env.VITE_APP_BUILD_TIME': JSON.stringify(appBuildTime),
  },
  plugins: [
    react(),
    VitePWA({
      injectRegister: false,
      registerType: 'autoUpdate',
      strategies: 'injectManifest',
      srcDir: 'public',
      filename: 'sw.js',
      manifest: {
        name: '充电桩订单助手',
        short_name: '充电桩助手',
        description: '充电桩安装订单管理系统',
        theme_color: '#3b82f6',
        background_color: '#ffffff',
        display: 'standalone',
        start_url: './',
        scope: './',
        icons: [
          {
            src: 'icon-192.png',
            sizes: '192x192',
            type: 'image/png'
          },
          {
            src: 'icon-512.png',
            sizes: '512x512',
            type: 'image/png'
          }
        ]
      }
    }),
    // P0-217 G5b：version.json 内联生成（含 notes，取代 public 静态版）
    {
      name: 'cdz-version-json',
      generateBundle() {
        this.emitFile({
          type: 'asset',
          fileName: 'version.json',
          source: JSON.stringify({ version: appVersion, buildTime: appBuildTime, notes: RELEASE_NOTES }),
        })
      },
    },
  ],
  build: {
    rollupOptions: {
      output: {
        // P0-217-R1：react 系拆 vendor chunk，首访并行加载提速
        manualChunks: {
          vendor: ['react', 'react-dom', 'react-router-dom'],
        },
      },
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src')
    }
  },
  server: {
    port: 5173,
    host: true,
    allowedHosts: ['.monkeycode-ai.online']
  }
})
