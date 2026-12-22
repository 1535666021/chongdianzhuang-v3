# P0-307 交付 · SW 缓存原子换版

> 施工队交付@12-22 19:44 ｜ 分支 task/2026-12-22-P0-307-atomic-swap@2222c6d ｜ 基线 main@f6fca9e42（开工前实测最新 HEAD）

## 一、改动落点（静态对拍实证）
仅 public/sw.js，纯增量 +36 行 / 0 删除：
- L17 后新增 `extractPrecacheUrls(html)`：正则提取新 HTML 引用的同源资源（`/assets/*` JS/CSS chunk、`/manifest.json`、`/icon-*` 图标），Set 去重转绝对 URL；
- L17 后新增 `downloadAssetsAtomically(cache, urls)`：逐资源 `fetchWithTimeout(url, 10000)`（单资源放宽 10s，bundle 大弱网 3s 不够），`res.ok` 才 `cache.put`，全部成功才 resolve；任一失败/超时 throw；整体 60s 上限；
- 导航分支 `newTag!==oldTag` 块内（任务书锚定 L87-90 区域）：put 新 HTML **之前**插入 `res.clone().text()` + `downloadAssetsAtomically(...)`；全成才 `cache.put('./index.html')` + `postMessage NEW_VERSION`（L90 语义不变）；失败被外层 catch 静默，旧 HTML 原样。
- install 最小兜底（L31-41）、activate 留二删旧（L43-53）、PRECACHE_NOW（L54-61）、静态 SWR 分支（L108-118）：逐字零改动（git diff 0 deletions 实证）。
- src/ 空 diff；未禁新依赖（无 package.json 变更）。

## 二、stub 单测证据（node v20.20.2，vm 模拟 caches/fetch/clients 实跑 sw.js）
`specs/2026-12-22-P0-307/stub-atomic-swap.test.mjs`，**8 PASS / 0 FAIL**：
- 场景1 全成功：HTML 被换成新版 / NEW_VERSION 已发出 / 4 个配套资源全部入缓存 / 首屏仍是旧版（命中即返）——4 PASS；
- 场景2 任一资源 504：HTML 维持旧版 / 无 NEW_VERSION / 失败时连已成功资源也不留半套（原子性）——3 PASS；
- 场景3 命中即返：首屏秒开旧缓存不等后台——1 PASS。

## 三、build 三连日志（0 错）
`npm install`（npmmirror，esbuild postinstall 拦按 PLAYBOOK 定式补 @esbuild/linux-x64@0.21.5 --no-save）→ `npm run build`：tsc 0 错 → vite build ✓ built in 5.76s（chunk 1,403.64 kB 既有告警非错误）→ PWA injectManifest 构建 dist/sw.js（precache 7 entries）→ [BUILD CHECK] 前置+后置全过。

## 四、红线自查
导航命中即返不等待下载（event.waitUntil 承载后台）✓；不 skipWaiting、version.json/sw.js 不拦截零改动 ✓；失败绝不 put 半个新 HTML ✓；未动其他模块/补桩/米数 ✓；未部署未合并未碰 token ✓。

## 五、部署归属
部署归核验窗；施工队只编码/验证/Build/delivery。
