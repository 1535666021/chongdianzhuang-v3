# P0-301 全量打包+手动更新 · delivery

施工队窗口 交付 2026-12-21 ｜ 依据：specs/2026-12-21-P0-301/TASK.md（基线 main@a2da33e→接单翻牌 9642d65 施工中后交付）｜ 分支 task/2026-12-21-P0-301-fullpack-manual-update

## 更新说明
离线模式升级：所有页面全量打进一个包（没信号任何页面秒开）；平时打开零更新动作（不查/不下/不提示），点「检查更新」且连 WiFi 才下载，全量下完提示「更新完成，刷新生效」，点确认才切换。

## 载荷（恰 4 文件）
1. routes/index.tsx（改）：12 个路由级 lazy 页面**全部**回滚静态 import（P0-296 四页面+统计/设置/财务/物料/重复检查/回收站/Inventory 等原有 lazy 一并静态化），Suspense 包裹清零。从严执行甲方「任何页面无信号随时能开」口径。
2. useVersionCheck.ts（改）：①删 visibilitychange 监听+挂载自动 checkVersion（静置零 version.json 请求）；②handleUpdate 改造=等新 SW installed（precache 全量落库）→toast「更新完成，刷新生效」→window.confirm 点确认才 SKIP_WAITING+reload（中途失败/弱网=towast「网络差，更新未完成」）；isWifiNow 门与 P0-297 超时链保留；checkNow（设置页「检查更新」按钮）成唯一检查入口。
3. App.tsx（改）：NEW_VERSION 消息不再触发任何检查/提示（自动链路全关）。
4. releaseNotes.ts（改）：头插 P0-301。

## 体积前后对拍（验收 5，取舍由甲方拍板：宁大包不要页面打不开）
| 项 | P0-296 后（懒加载） | 本单后（全量打包） |
|---|---|---|
| 主包 index-*.js | 166.29KB | **1,391.75KB（gzip 440.87K）** |
| dist JS 结构 | index 166K+vendor 160K+12 个页面懒 chunk（最大 OrderList 368K） | **全站合并 index 1.39M+vendor 160K，仅 2 个 JS** |
| 离线页面可用性 | 懒 chunk 需 SW precache（部署后全在，但首开需命中缓存） | 全部在包内，任意 Tab 离线秒开 |

## 验收实证
1. 全量打包：dist JS 仅 index+vendor 两文件；SW precache 清单 grep 实证 index-CNF9kSfW 与 vendor-Bd0OyY4x 全在（验收 1 前置）。
2. 零更新动作：useVersionCheck 删 visibilitychange+挂载自动检查（grep 0 残留）；App onSwMessage 对 NEW_VERSION 零动作；静置/前后台切换零 version.json 请求路径=checkVersion 仅被 checkNow 调用（静态实证）。
3. 手动更新流程：checkNow→WiFi 门→registration.update→等 installed→toast+confirm→SKIP_WAITING（代码链逐行在位）；非 WiFi=toast「请连接 WiFi 后更新」零下载。
4. build 三连过（前置→tsc 0 错→vite→后置）。

## 监理括号歧义说明（呈核验/甲方）
任务书 A1 括号「xlsx 的统计/对账页除外——那是功能块不是页面，维持现状」：本队从严按甲方原始口径「任何页面随时能开」把 Statistics/Settings 等**页面级** lazy 一并静态化（xlsx 随之静态进主包，非功能块懒加载问题）。若监理原意是这些页面保持 lazy，请示下，本队一轮可回退该部分。

## 双断言
- 载荷恰 4 文件==任务书范围；SW/sw.js 主配置/P0-294 SLA/P0-300 isWifiNow/数据结构零触碰。
- sha256（推送前本地，回拉可复对）：
- 02fdb4f5771fd0d42a05b9f1b68a8b1c180bce2cf151e6e9c75249ce3b17d798  src/routes/index.tsx
- 7f32b1aff40215b78deb14f06572f1c2f20aa4c8cacb5496daf462a796d3de11  src/shared/hooks/useVersionCheck.ts
- a442e85a43d2d77195e8b3d576932f10f448f439132257d9679f516784bcccee  src/App.tsx
- dc1ef1fec2b7140db832ff79e5f9978f2df34824eebef4e1a085e88852a7e662  src/constants/releaseNotes.ts

施工队窗口 · 交付完毕


---

# 增补段（甲方 17:00-17:04 四笔令并入本单：指定家庭网络门+install 禁预下载）

## 增补载荷（同分支续交）
1. useVersionCheck.ts：`isAllowedNetwork()`=WiFi AND 家庭网关可达（SSID 不可读等效方案；网关候选 192.168.x/10.x 探测，no-cors 可达即许可；指纹学习存 localStorage 后只探该 IP<1s，连续失败清指纹自动重扫）。checkVersion/handleUpdate 双门改用 isAllowedNetwork；拒绝提示「仅家庭网络（xiaoli/xiaoli1）可更新」。蜂窝绝对禁止零请求（复用 isWifiNow）。
2. public/sw.js：install 改空（Promise.resolve，禁自动 addAll——脚本可比对新版就位但不拉资源）；message 新增 PRECACHE_NOW——新 SW 收令才 caches.open（自己新 CACHE_NAME）addAll 全套，成功回 PRECACHE_DONE/失败回 PRECACHE_FAIL（重试幂等续传）。
3. useVersionCheck handleUpdate：installed 后→发 PRECACHE_NOW→等 PRECACHE_DONE 消息→toast「更新完成，刷新生效」→点确认才 SKIP_WAITING；FAIL=toast「资源下载未完成（网络差），请重试」中止。

## 增补实证
- dist/sw.js（injectManifest+minify）实证：install 仅剩 waitUntil(Promise.resolve())、PRECACHE_NOW/DONE/FAIL 消息链在位。
- build 三连过。零请求面：蜂窝/外部 WiFi→门拦截零 fetch（含网关探测只在门内）；install 零 addAll（验收 6 刷新零下载成立）；NEW_VERSION 零动作（前段已关）。
- 环境限制说明（呈核验）：跨域 no-cors 读不到网关响应体（opaque），「响应含路由器特征」不可实现，取「可达即许可」等效（任务书亦说可达即更新许可）；指纹学习/自动重扫按书实现。
