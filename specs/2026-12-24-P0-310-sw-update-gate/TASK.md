# 《施工队 · 任务书》P0-310：SW 更新网络门——流量/弱网状态零更新零后台流量

首句：施工前先读 MEMORY.md / RULES.md / PLAYBOOK.md 三件套与 WINDOW-SYNC 当前任务面板整行。

## 背景（2026-12-24 16:43 甲方真机二次复发 + 甲方令「今晚必须解决」）
16:43-16:48 甲方在已预约页面刷新，弱 5G（1-8KB/s）下卡「正在启动」6 次。根因：SW 自动更新链**不过网络门**——导航后台 ETag 比对（sw.js:163-172）、307 原子换版自动下载、自动补下载、SWR 后台刷新，蜂窝下照跑→90s join 失败→504→骨架屏永驻→App 整体不可用（复制/点击/水印全废）。App 层 P0-300 双门只挡了页面侧查更，挡不了 SW 自主行为。社区标准答案=progressivewebapps.com Pitfalls 原文「Skip optional downloads on metered or constrained connections」（省流/弱网条件门控一切更新动作）。

## 约束与排队纪律
- **排队：紧随 P0-309 之后开工**（同 public/sw.js 文件，双头必冲突；基线=309 销号合并后 main，开工前再拉确认）。
- 纯增量；禁碰 309 已交付内容；禁碰 304-R2 载荷两文件；src 仅许 App.tsx/useVersionCheck.ts 微改（门同步消息）；真实数据禁入。

## 干什么
1. **SW 内存更新门**：`let updateGate = false`（**默认 closed=安全默认**）；message 监听加 `SET_UPDATE_GATE`——App 启动时 `isAllowedNetwork()`（useVersionCheck.ts 已有，复用）判定后 `navigator.serviceWorker.controller?.postMessage({ type:'SET_UPDATE_GATE', open })`（App.tsx 挂载 effect，fire-and-forget）。
2. **门控四处更新类动作**（门非 open 一律跳过）：
   a. 导航后台 ETag 比对 fetch（sw.js:163-172）——跳过=零后台流量；
   b. P0-307 原子换版下载（同上位置）；
   c. checkAndBackfill/ensureFullDownload 自动补下载触发；
   d. 静态资源 SWR 后台刷新 fetch（sw.js:228 refresh）——直接返缓存。
3. **不过门（核心原则，写进代码注释）**：缓存优先服务本地（导航命中/静态命中任何网络照常）——门只挡「更新类网络动作」，**不挡本地服务**——这是甲方复制/点击功能恢复的前提。
4. 首开无门值（App 未起来发消息）=closed=纯本地模式。
5. PRECACHE_NOW 消息处理同样过门（双保险；App 层已有门）。

## 红线
默认 closed 不可逆改 open 之外的路径；不动 309 交付的完整性校验/回退层（二者互补：309 管"半残时别卡死"，310 管"非家庭网时别更新"）；单轮交付三件套缺一=未交付。

## 验收（逐条+举证）
- stub 四场景：门 closed 时 a/b/c/d 四路 fetch 计数=0；门 open 时行为与现网逐点对拍一致；首开无门值=closed（纯本地服务仍命中）；SET_UPDATE_GATE 消息后 SW 内存门值翻转。
- 蜂窝/弱网真机走查（核验队）：飞行模式开 App=秒开本地（复制可用）——**这是甲方核心验收项**。
- build 三连过；diff=public/sw.js+src/App.tsx（+useVersionCheck.ts 若动）。

## 交付
分支 task/2026-12-24-P0-310-sw-update-gate（基于 309 合并后 main 建）+ specs/2026-12-24-P0-310-sw-update-gate/delivery.md + 面板翻牌。

## 基线
309 销号合并后 main（发书对拍时点：309 仍施工中@39e14ed6df；开工前必拉最新确认）

## 记录
2026-12-24 监理签发（甲方 17:20 令「今晚必须解决，流量状态下禁止刷新/升级」；全网检索定论=条件门控更新类动作；App 层已有双门先例 P0-300，本单=SW 层补门）。
