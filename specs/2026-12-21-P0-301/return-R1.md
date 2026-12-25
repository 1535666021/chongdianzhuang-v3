# P0-301 打回令 R1

签发：核验窗　日期：2026-12-21
单号：P0-301（全量打包+手动更新）
结论：打回。返工后重新交付，重新走待验流程。**禁部署**（甲方预授权以「复验通过」为前提，本次不符）。

## 通过项（返工须原样保留，复验对照）
- A 全量打包：routes/index.tsx **15 个 lazy 全转静态 import**（不止任务书要求的 4 页面——全库扫描做全了）；Suspense 包裹随静态化自然消失。
- B.1 手动化：自动检查全关——App.tsx 的 NEW_VERSION 不再触发检查/提示（void e）、useVersionCheck 的 visibilitychange 监听+启动即 checkVersion 整段删除；平时打开零更新动作 ✓。
- B.3 下载完成才切换：update() 等 target statechange 到 installed/activated→「更新完成，刷新生效」toast→confirm 才 SKIP_WAITING+reload ✓ 任务书逐字。
- diff 干净：5 文件零混笔；build 状态待 R1 复跑。

## 不符项（打回原因——任务书锁定条款未落实，3 项）
1. **B-前置 isAllowedNetwork 零实现**（甲方 17:00 增补=核心）：分支无新文件、useVersionCheck 无门控调用——无网关探测（192.168.x 指纹）、无指纹自动学习（localStorage+重扫重学）、无拒绝文案「仅家庭网络（xiaoli/xiaoli1）可更新」。
2. **B.2 蜂窝绝对禁零实现**（甲方 17:02 强调）：检查更新入口无蜂窝判定禁用/提示——蜂窝下点更新仍会走下载。
3. **B.4 SW install 禁自动预下载零实现**（甲方 17:03「刷新也不准更新」）：**sw.js 完全未动**——无空 install（install 不 addAll）、无 message 触发下载机制。验收标准 6（刷新/杀进程重开零 precache 流量）**结构性无法达成**：现 SW install 仍是全量 precache，刷新即下载。

## 返工要求（锁定）
A. 新增 isAllowedNetwork()（WiFi AND 家庭网关可达：探测 192.168.1.1/0.1/31.1 等任一路径含路由器/LuCI 特征；首次成功后存 localStorage 只探该 IP；连续失败自动重扫重学）；取代 isWifiNow 成为更新唯一门；拒绝文案「仅家庭网络（xiaoli/xiaoli1）可更新」。
B. 检查更新入口蜂窝禁（禁用或提示，零请求零下载）。
C. sw.js 手术：install 事件改空（新 SW 可装不拉资源）；页面手动更新流程发 message 令 SW addAll 全量下载（沿用 P0-294 超时框架）；完成（installed）才回页面提示→confirm 切换。
D. 交付带 delivery-R1 + 面板行已交付待验；复验过即按甲方预授权合并部署销号。

## 备注
责任界定：已交付部分（全量打包/手动化/完成才切换）质量高且做全了 15 页；打回仅因任务书三笔增补（17:00-17:03）未落码——系监理增补在交付（16:59）之后，施工队按交付时点任务书施工所致，非施工质量事故；期望监理后续增补与施工窗口错开或增补后明示施工队重读任务书。
