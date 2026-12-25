# P0-324 回归样本 · RegionTree 删除 + 地址隔离规则5收窄

> 测试方法（真实源码打包，非手算）：esbuild bundle `src/lib/parser.ts`（parseOrderText/parsedItemsToOrders）+
> `src/shared/utils/addressIsolate.ts`（needsAddressIsolate 真入口）+ 全量 `parserRegressionSamples.ts`（32 条，禁删禁改未动）+
> `src/constants/order.ts`（REGIONS），node v20 实跑。旧逻辑=修复前规则5原样复制对照。
> 全部数据为仓库既有脱敏样例与合成数据，无真实客户信息。

## 件A · 区域树删除
- 删除 `src/features/order/components/RegionTree.tsx`（唯一引用方 OrderList 已摘净）。
- OrderList.tsx 三处摘除：:27 import / :117 isHome / 渲染块；`companyOrders`（:170）未碰。
- 摘后全仓 RegionTree 残留引用=**0**（grep 实证，regionTreeModel 因 matchRegionPath 仍在用而保留）。
- 网页版：`isHome = pathname==='/'` 在子路径部署恒 false，树本就不渲染 → 删后零变化；APK 壳根路径恒真 → 三页诈尸源拔除。

## 件B · 规则5收窄（addressIsolate.ts，豁免只加不减）
豁免条件（满足其一即不隔离）：`^.{2,8}省.{2,12}市.{1,12}(区|县)` 结构，或含 小区/苑/园/府/城/广场/中心 锚点。
前置规则（空格/≥40字/地名撞名/有原文无单号/已完成回收站）一字未动。

### 实测输出
```
[断言1] 全 32 条 parser 回归样本过隔离判定：旧隔离 22 条中 20 条保持隔离（原整段原文样本零逃出）；
        仅 2 条结构化现代地址按新书口径正确出区：
        - 均胜流式尾段(P0-141)：安徽省淮北市某区凤凰社区（省+市+区+社区，true->false）
        - P0-315 书载样例：安徽省安庆市迎江区测试小区（省+市+区+小区，true->false）
[断言2] 误伤单1 安徽省安庆市宜秀区碧桂园中梁东方印：旧=true 新=false ✅（出区）
[断言2] 误伤单2 安徽省安庆市迎江区皖江春晓小区：旧=true 新=false ✅（出区）
[断言3] 合成垃圾单"随便一段没有锚点的长文字描述哈哈哈哈"：新=true ✅（仍在区）
[断言3] 镇/村锚点地址、地址未知：本就不触发规则5，新旧一致 ✅
```

### 核验窗真机必查（本窗数据红线触不到）
- 钱长常真单自动出区（地址本窗不可见，须真机走查；豁免规则同上，理论出区）。
- 耿耿/朱斌两单=误伤单1/2 的同形地址，真机复核。
- APK 三页（首页/预约/完工）零区域树渲染（结构实证=全仓引用0+build过；真机截图走查）。
