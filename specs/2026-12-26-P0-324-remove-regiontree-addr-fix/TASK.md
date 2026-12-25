《施工队 · 任务书 P0-324》

【首令】本窗上岗首单：①逐字读 MEMORY.md ②读 RULES.md ③读 PLAYBOOK.md ④读 .monkeycode/WINDOW-SYNC.md 顶部当前任务面板找到本行 ⑤读本 TASK.md。纪律：禁凭记忆施工；动仓前查实况（main HEAD+面板）；网络三级自证首单必做（无令牌 zen→带令牌 zen→带令牌读 WINDOW-SYNC，逐级贴原始输出存档）。

【仓库】github.com/1535666021/chongdianzhuang-v3（main）。访问姿势：GitHub Contents API + 令牌（env 注入，禁明文回显）；禁直连 raw（甲方网络 SSL EOF）。

一、需求（甲方 12-26 07:16 令「好」，两件并一书）
件A：把市/县区域树（RegionTree）从代码里彻底删掉——APK 首页/预约/完工三页清净；网页版本就不渲染，删后零变化。
件B：地址隔离规则5误伤根治——「地址待整理」里关着地址完整的真单（耿耿/朱斌/钱长常），必须自动出区；真垃圾单（无地址/残缺地址）继续在区。

二、根因（已实证，文件:行）
件A：RegionTree 渲染条件 isHome=window.location.pathname==='/'（OrderList.tsx:117）。网页版部署在子路径 → isHome=false 从不渲染（死组件）；APK 壳跑 http://localhost/ 根路径 → isHome 恒真 → 三页诈尸。数据源 companyOrders（OrderList.tsx:170）只按公司过滤、无状态过滤 → 树统计全库全状态（甲方截图：安庆市129/安徽安庆市34）。
件B：addressIsolate.ts needsAddressIsolate 规则5：`a.length >= 8 && !/[镇乡村路街巷楼栋楼]/.test(a)`——现代地址「安徽省安庆市宜秀区碧桂园中梁东方印/皖江春晓小区」不含这些字且长度≥8 → 误判隔离。

三、修复件
件A-1：删 src/features/order/components/RegionTree.tsx 文件。
件A-2：OrderList.tsx 删三处：:27 import、:117 isHome 定义、:281-286 渲染块。
件A-3：companyOrders（:170）**保留**——:273 还喂订单列表与计数，动了列表塌。
件B-1：addressIsolate.ts 规则5收窄：带「省+市+区/县+小区/苑/园/府/城/广场/中心」结构（或正则 ^省.+市.+区）的地址豁免隔离；豁免只加不减，真残缺单（llbug 类样本）必须仍在区。
件B-2：回归样本固化（samples.md）：耿耿（安徽省安庆市宜秀区碧桂园中梁东方印）、朱斌（安徽省安庆市迎江区皖江春晓小区）、钱长常 → 出区；parserRegressionSamples.ts 原文 samples 禁删禁改。

四、红线
①禁动 companyOrders 及列表/计数链（useTagCounts 同源）；②禁动 react-router/路由结构；③地址豁免只收窄、禁放大隔离面；④计算唯一入口 orderCalc 零触碰；⑤PWA 与 APP 同源，一处修两端愈；⑥施工期增补=同一动作刷新面板行内文本。

五、交付三件套+验收
分支 task/2026-12-26-P0-324-remove-regiontree-addr-fix；delivery.md（三样本出区实测+真垃圾单仍在区实测+网页版 diff 检查记录）；本地 npm run build 过。
验收：APK 三页无树；网页版行为与删前逐像素一致；耿耿/朱斌/钱长常自动出区；真垃圾单零逃出；build 零报错。

监理窗口 · 签发完毕