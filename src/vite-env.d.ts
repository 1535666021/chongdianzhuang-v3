/// <reference types="vite/client" />

// 构建期注入的全局常量（见 vite.config.ts define）
declare const __APP_VERSION__: string
declare const __APP_BUILD_TIME__: string
// P0-319：APK 壳构建标记（vite define 注入；false 时门控分支被 DCE，PWA 产物零变化）
declare const __APP_SHELL__: boolean
