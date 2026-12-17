# P0-294 启动 3 秒 SLA · delivery

施工队窗口 交付 2026-12-17 ｜ 基线 main@6664c65b0a（推分支时以 main HEAD cd57ce46b7 起，其间偏移=P0-293 销号合并等已验文书/代码，compare 实证与本单零冲突）｜ 分支 task/2026-12-17-P0-294-startup-sla

## 更新说明
打开页面 3 秒内必出画面：新增启动骨架屏（JS 就绪前立即可见）；Service Worker 全部网络等待加 3 秒超时，超时导航兜底缓存/离线页、静态资源兜底 504；SW 激活保留最近 2 版缓存防版本切换真空；SW 脚本自身不再进运行时缓存，更新检查永拿新脚本。

## 载荷清单（恰 3 文件==任务书三处手术，其余 0 触碰）
1. index.html（改）：内联骨架屏 #cdz-splash（品牌名+转圈动画+「正在启动…」，纯内联 CSS 零外链）
2. src/App.tsx（改）：顶层 useEffect 按稳定 id 移除骨架（插 startChangeQueue 之后，禁路由依赖）
3. public/sw.js（改）：三处手术（a 超时+离线兜底 / b 保留 2 版缓存 / c 排除自身 / d 导航未命中套超时 / e 静态 refresh 套超时+504）

## 验收实证
1. 超时与兜底：fetchWithTimeout（AbortController+setTimeout 3000ms，finally 清计时）；导航未命中=fetchWithTimeout→写缓存→catch caches.match('./index.html')→仍无 offlineFallback()（内联 HTML「当前网络不可用」）；静态=cached||refresh.then(res=>res||504)。构建后 dist/sw.js（injectManifest+minify）逐点复核全在位：AbortController、`u=3e3`、离线页文案、504、保留 2 版逻辑、sw.js 排除。
2. 骨架屏：dist/index.html 含 #cdz-splash 内联样式与节点；App.tsx 顶层 useEffect `document.getElementById('cdz-splash')?.remove()`——JS 禁用/节流最慢时骨架天然可见（纯 HTML），JS 就绪即移除。
3. 更新链路保留：version.json 不拦截、NEW_VERSION 消息链（P0-223 ETag 比对→postMessage）原样未动；/sw.js 排除加在 fetch 顶部 return 前，SW 更新必打网络。
4. 旧缓存延迟清理：activate 改 ours.sort() 后 stale=除当前外 slice(0, Math.max(0, ours.length-2))——第三次部署才删最老（v4 激活 ours=[v2,v3,v4]→stale=[v2,v3]→删 v2）。
5. build 三连过：前置 build-check→tsc 0 错→vite build→后置 build-check 全过。

## 双断言
- 载荷恰 3 文件==任务书范围；P0-293 载荷未碰。
- sha256 对拍（推送前本地，回拉对拍可重复）：
- ef549e6cfbec2f916c7953e8fee8bfc54997053f41909e626268bfb6d26c5c37  index.html
- ca9531b829571e7567eda74db3ac5b3cf70f99cc3e441adbee3b81ca13a66220  public/sw.js
- 7ac9bbab6ccc6a62332c78a9ff800d2d5c91a63c14f14ff9d1199e0f51ac458a  src/App.tsx

## 自查实证清单
1. fetchWithTimeout 定义在 PRECACHE_ASSETS 之后；导航未命中与静态 refresh 两处全套用（grep=3 处）
2. activate：filter→sort→slice(0, len-2)，仅删 stale，禁清空
3. /sw.js 排除：fetch 顶部 version.json 同行下新增 return，先于一切 respondWith
4. 骨架移除：App.tsx 顶层 useEffect，stable id 'cdz-splash'，禁路由依赖

施工队窗口 · 交付完毕
