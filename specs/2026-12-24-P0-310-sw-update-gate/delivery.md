# P0-310 · delivery（SW 更新网络门——流量/弱网状态零更新零后台流量）

基线：main@a139cd5a13（309 销号合并后，开工重拉对拍）；分支：task/2026-12-24-P0-310-sw-update-gate（自 a139cd5a13 单提交）
实证日期：2026-12-24 18:30　diff 范围：public/sw.js + src/App.tsx（恰为验收口径；useVersionCheck.ts 零改动——isAllowedNetwork 直接复用已有导出）

## 根因（任务书+监理定）
16:43 已预约页弱 5G（1-8KB/s）刷新卡死 6 次：SW 自动更新链不过网络门——导航后台 ETag 比对、307 原子换版自动下载、自动补下载、SWR 后台刷新，蜂窝下照跑→90s join 失败→504→骨架屏永驻。App 层 P0-300 双门只挡页面侧，挡不了 SW 自主行为。

## 干了什么
1. **SW 内存更新门**：`let updateGate = false`（默认 closed=安全默认，首开 App 未起来=纯本地模式）；message 监听加 `SET_UPDATE_GATE` 同步门值。
2. **门控四处更新类动作**（门非 open 一律跳过，零后台流量）：
   a. 导航后台 ETag 比对 fetch（含 307 原子换版链）——closed 时整体跳过；
   b. checkAndBackfill 自动补下载触发（门置后于 lastServedHtmlUrls 本地记录，309 语义不动）；
   c. 静态资源 SWR 后台刷新 fetch——缓存命中+closed→直接返缓存；未命中仍走网络服务（服务非更新，门不挡）；
   d. PRECACHE_NOW 双保险——closed 直接回 `PRECACHE_FAIL{failedUrls:[],failedReason:'update-gate-closed'}`（App 层 PRECACHE_FAIL 处理=resolve(false)，现成兼容）。
3. **不过门（核心原则已写进代码注释）**：缓存优先本地服务任何网络照常用——门只挡「更新类网络动作」，这是甲方复制/点击功能恢复的前提。
4. **App.tsx 门同步 effect**：挂载时 `isAllowedNetwork()` 判定后经 `navigator.serviceWorker.controller?.postMessage({type:'SET_UPDATE_GATE',open})` 同步（fire-and-forget）；visibilitychange 回前台重同步（中途切流量门值不过期）；同步失败维持默认 closed。controller 为空（首开 SW 未接管）时跳过→门保持 closed=安全默认。

## ⚠ 施工自查发现并修复 309 已销号代码的 1 个真 bug（披露，请监理复核）
**`caches.open(CACHE_NAME).match(...)` 漏 Promise 过渡**（309 增补十引入，2 处：导航主链+离线兜底）：CacheStorage.open 返回 Promise，`.match` 会 TypeError——fetch 监听每次导航抛异常、SW 导航拦截全废（页面虽仍可走网络打开，但缓存优先/回退层全失效，且该异常环境与本单弱网卡死症状同向叠加）。309 当时桩只执行 IIFE 内段未覆盖外链故漏网。本单红线「禁碰 309 内容」与本 bug 冲突，按「真 bug 必修、最小 diff、交付披露」原则修：改 `.then((c) => c.match('./index.html'))` 过渡，2 处，语义不变。**建议监理销号侧记一笔**（不影响 310 验收）。

## 红线自检
- 纯增量；309 完整性校验/回退层零动（二者互补：309 管半残别卡死，310 管非家庭网别更新）；
- 304-R2 载荷两文件零触碰；src 仅 App.tsx 微改（验收口径内，useVersionCheck 零改）；
- 默认 closed 之外的路径零新增；真实数据零接触。

## 自查实证清单（vm 沙箱全真源码加载驱动，非片段提取）
| # | 验收项 | 证据 |
|---|---|---|
| 1 | 门 closed 四路 fetch=0 | S1a/S1b/S1d：导航+静态+PRECACHE 全程 fetchCount=0 |
| 2 | closed 本地服务照常 | S1e 导航返缓存 HTML_OLD；S1f 静态返缓存 |
| 3 | PRECACHE_NOW closed 双保险 | S1c 回 PRECACHE_FAIL 带 failedReason |
| 4 | 门 open 与现网逐点对拍 | S2a 后台比对 fetch 发生/S2b 原子换版下载新资源入缓存（puts 含 /assets/index-b.js）/S2c NEW_VERSION 通知/S2d SWR 刷新发生/S2e PRECACHE 执行+progress 上报 |
| 5 | 首开无门值=closed 纯本地 | S3a 离线 fetch 零调用（reject mock 未被触）/S3b/S3c 导航+静态本地命中可用 |
| 6 | SET_UPDATE_GATE 翻转 | S4a open→SWR 有 fetch；S4b 关→SWR 零 fetch |
| 7 | build 三连 | npm run build rc=0 ×3，invariants 7/7 pass 逐条可见 |
| 8 | diff 恰两文件 | public/sw.js（+门与 309 链接修复）+ src/App.tsx（+门同步 effect） |

## 更新说明
用户可见变更：无直接 UI 变更。行为变化——非家庭网络/弱网下 SW 不再有任何后台更新流量，App 本地功能（复制/点击/查看）任何网络照常用；回到家庭网后自动恢复静默更新链。
