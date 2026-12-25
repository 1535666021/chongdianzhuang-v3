# P0-324 交付 · 删区域树整组件 + 地址隔离规则5收窄

- 分支：task/2026-12-26-P0-324-remove-regiontree-addr-fix（基线=推码时实时 main HEAD）
- 载荷：OrderList.tsx（三处摘除）、addressIsolate.ts（豁免块）、RegionTree.tsx（删除）、samples.md、delivery.md
- 交付时间：2026-12-26（新施工队窗口）

## 修复内容
- 件A：RegionTree.tsx 整删；OrderList 摘 import/isHome/渲染块；companyOrders 与列表/计数链零触碰。
- 件B：needsAddressIsolate 规则5前插豁免（省+市+区/县结构 或 小区/苑/园/府/城/广场/中心 锚点）；只加不减。

## 自查实证清单（核验窗可按 1/3 抽查）
1. 【载荷范围】越界 diff=0：仅 OrderList.tsx/addressIsolate.ts 改动 + RegionTree.tsx 删除 + 本目录 2 文书 ✅
2. 【APK 三页零树】全仓 RegionTree 引用=0（grep，不含 regionTreeModel）✅；真机三页截图=核验走查项
3. 【网页版零变化】isHome 子路径恒 false 从不渲染（OrderList 原 :117 实证），删=无变化；PWA 构建 [BUILD CHECK] 通过，核验可拉基线同 build 对比 dist
4. 【误伤出区】碧桂园中梁东方印/皖江春晓小区 旧=true→新=false（node 实跑真实 needsAddressIsolate）✅
5. 【垃圾零逃出】32 条 parser 回归全过：20 条旧隔离保持隔离，2 条释放均为省+市+区结构化现代地址（正确出区，非整段原文）✅
6. 【合成垃圾】无锚点长文本仍在区；镇/村锚点、地址未知新旧一致 ✅
7. 【build】npm run build RC=0，tsc 0 错，[BUILD CHECK] 后置检查通过 ✅
8. 【红线】路由结构未动；orderCalc 零触碰；parserRegressionSamples 禁删禁改遵守；数据全脱敏 ✅

## 更新说明
- 删除市/县区域树组件（APK 三页清净）；地址隔离规则5收窄：省+市+区/县 或 小区锚点地址豁免隔离，误伤三单出区。
