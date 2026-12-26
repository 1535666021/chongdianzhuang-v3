# P0-294 启动 3 秒 SLA · 任务书
# 监理签发 2026-12-17 ｜ 基线 main@6664c65b0a ｜ 与 P0-293 并行不冲突，互不碰对方文件

施工队接单后第一步：依次读取 .monkeycode/MEMORY.md、.monkeycode/RULES.md、.monkeycode/PLAYBOOK.md（三读，缺一不动手），确认目录规范、接口约定、红线约束与历史教训后再编码。环境上下文统一以 .monkeycode/CONTEXT.md 为准（固定不变），本书不再重复。

一、需求（甲方 12-17 口述）
每次打开页面经常白屏卡半天、杀掉重开才好。要求：3 秒内必须出画面；任何网络等待超过 3 秒立即读本地缓存兜底，绝不无限挂起。

二、根因（监理逐行实证，基线 main@6664c65b0a）
1. index.html（707B）root 为空腹、无骨架屏：JS bundle 未下载执行完=死白屏，弱网下观感=卡死。
2. public/sw.js 两处网络等待无超时：导航请求未命中缓存分支（fetch→写缓存）与静态资源 stale-while-revalidate 未命中分支（refresh=fetch），AbortController 缺失，GitHub Pages 弱网挂起=无限期 pending。
3. 附带暗坑一：activate 事件立即删除全部旧版本缓存（filter name.startsWith('cdz-v3-cache-') && name!==CACHE_NAME）——版本切换瞬间缓存真空，恰与"重开才好"时序吻合。
4. 附带暗坑二：fetch 事件未排除 /sw.js 自身，静态资源分支会把它 put 进运行时缓存——SW 更新检查可能永远命中旧脚本（STATIC_ASSETS 与 PRECACHE_ASSETS 均不含 sw.js，无排除规则）。
5. 已排除（禁动）：启动修复链已延后首屏后（App.tsx G1b requestIdleCallback 实证）；migrateData 顶层执行但 storedVersion=v1 时直接 return，日常成本一次 sessionStorage JSON.parse（dataMigration.ts 全文实证）；useVersionCheck 挂载即 checkVersion 但纯异步不阻塞渲染（实证）。

三、实现要求
1. index.html 内联骨架屏：纯内联 CSS（零外链请求），root 内放品牌名「充电桩订单助手」+ 转圈动画 + 「正在启动…」，JS 就绪前立即可见；首屏渲染完成由主包移除（加稳定 id 标记，App 顶层 useEffect 移除，禁依赖具体路由）。
2. public/sw.js 三处手术：
   a. 新增 fetchWithTimeout(request, ms=3000)：AbortController 计时，超时 reject——导航未命中分支与静态资源 refresh 分支全部套用；超时兜底链=导航→caches.match('./index.html')→仍无则离线占位页（内联 HTML）；静态资源→有缓存返缓存→无缓存返 504 空响应。任何分支不得无限挂起。
   b. activate 清理策略改为保留最近 2 个 cdz-v3-cache-* 版本（按版本号排序删更老的），禁在新 SW 首次接管瞬间清光旧缓存。
   c. fetch 事件顶部增加排除：requestUrl.pathname.endsWith('/sw.js') 直接 return 不拦截（SW 脚本更新必须打网络，不得命中运行时缓存）。
3. 红线：导航缓存优先、静态 stale-while-revalidate、CACHE_NAME 结构、precache 清单、version.json 不拦截、NEW_VERSION 消息链路——全部保留原语义，只加超时与兜底；不碰任何业务逻辑/金额/口径/订单数据；不改 vite.config.ts PWA 主配置（manifest 等）。

四、验收标准
1. 弱网模拟（DevTools Slow 3G + 清 SW 缓存场景）：导航请求 3 秒内必有响应（缓存 index 或离线兜底），Network 面板无超过 3s 的 pending 导航/静态请求。
2. 骨架屏：禁用 JS 或节流至最慢，打开页面 1 秒内可见「正在启动」画面。
3. 更新链路：本地 serve 新旧两版，registration.update() 能拿到新 sw.js（不被旧缓存命中），NEW_VERSION→checkNow 弹窗链路仍通。
4. 旧缓存延迟清理：连续部署两次，中间版本缓存仍可用，第三次部署才清最老。
5. npm run build 三连过；sw.js 经 injectManifest 构建后 diff 检查三处手术全部在位。

五、交付要求
1. 分支：task/2026-12-17-P0-294-startup-sla，基于 main@6664c65b0a，禁 force push。
2. 单轮交付：编码→本地 build 三连→推送→回拉核验→翻牌「已交付@SHA 待验」，一次性完成。
3. 交付文书：specs/2026-12-17-P0-294/delivery.md（text 代码块一次性完整，含四项验收实证）。
4. 施工队只交付，部署归核验窗：待甲方口令「启动核验/合并/部署 P0-294」。
5. 令牌两段式、禁明文。

监理窗口 · 签发完毕
