# P0-330 · 交付书（订单归堆：导入按地址自动归类 市→县→镇三级）

> 施工队-329 ｜ 分支 task/2026-12-26-P0-330-region-auto-group ｜ 基线 main@9c988180bb（接单实况）

## 一、改动清单（file:line，基线 9c988180bb）

| 文件 | 改动 | 行数 |
|---|---|---|
| src/shared/utils/regionGroup.ts | **新建**：归堆引擎——classifyRegion/buildRegionGroups/matchRegionClass/upsertRegionIndex/loadRegionIndex | +126 |
| src/features/order/components/RegionGroupTree.tsx | **新建**：三级可折叠视图（每级单数+点级过滤+清除复位） | +89 |
| src/features/order/pages/OrderList.tsx | 3 处接线：import 双件(:27-28)、滤口 matchRegionPath→matchRegionClass(:158)、OrderFilterBar 前挂 RegionGroupTree(:291-292) | +3/-1 |
| src/features/order/components/regionTreeModel.ts | **删除**（324 遗产，唯一消费点 matchRegionPath 被替代后全死） | -15 |

## 二、地名提取规则（引擎口径）

1. 市=extractAreaChain 的 city（无市退省/直辖市级）；区县=chain.district；镇=chain.township。
2. **市辖区判定**：区县名以「区」结尾→区即叶子（镇不下钻，叶名=区名）。
3. **县/县级市**：「县」结尾或市后第二级「市」（潜山市/桐城市，县級市升格补丁）→ 必须下钻镇；地址缺镇段→「(未标镇)」占位保三级齐。
4. 全解析不出（外地无层级/模糊地址）→「其他」桶；新地名首现自动成组（分组=地址的确定性派生，regex 每抓到一个新名即新组并随索引持久积累，禁全量重扫）。
5. 归类=展示派生索引，**零改动订单地址字段**（红线4实证：diff 中 Order 类型/地址写入零触碰）。

## 三、持久化+幂等（件1实证）

- 派生索引 `cdz_region_group_v1`（localStorage）：orderId→{city,district,township,isDistrictLeaf,v:1}；增量 upsert 只补未见 id，重复执行零写入。
- 存量首次升级=一次批量 upsert；新导入单随列表渲染自然入组（分组本就是订单的实时派生）。
- 引擎样例实测（esbuild 直跑，脱敏）：首跑 added=7 → 重跑 added=**0**（幂等）→ 追加新单 added=**1**（自动入组）。

## 四、三类脱敏样例验证（验收硬标准，实测输出）

| 样例 | 归类结果 | 判定 |
|---|---|---|
| 安徽省安庆市怀宁县高河镇某路 | 安庆市/怀宁县/高河镇 | ✅ 县+镇 |
| 安徽省安庆市怀宁县月山镇某小区 | 安庆市/怀宁县/月山镇 | ✅ 县+镇② |
| 安徽省安庆市迎江区某街道 | 安庆市/迎江区/迎江区（叶） | ✅ 市辖区=叶 |
| 安徽省安庆市大观区某广场 | 安庆市/大观区/大观区（叶） | ✅ 市辖区② |
| 江苏省南京市玄武区某路 | 南京市/玄武区/玄武区（叶） | ✅ 外地单独立市组 |
| 某模糊地址无行政层级 | 其他 | ✅ 未命中归桶 |
| 安徽省安庆市潜山市梅城镇某村 | 安庆市/潜山市/梅城镇 | ✅ 县级市→镇 |

三级树实测：安庆市 5 单 ▸ 怀宁县 2（高河 1/月山 1）/迎江区 1/大观区 1/潜山市 1（梅城 1）；南京市 1；其他 1——**逐级单数全对**。
路径过滤实测：点[安庆市，怀宁县，高河镇]→仅单1命中；点[安庆市，迎江区]→仅单3；点[其他]→仅单6。

## 五、交互方案（甲方终审位）

- 形态：**筛选条上方的可折叠归堆面板**（非替换现有分组）——市▸区县▸镇三级，每级右侧单数，点任一级=该级范围过滤（与 P0-277 排序/筛选共存，regionPath 滤口本就在 OrderList:157 链路里）；选中高亮蓝、再点=回退上级、面板头「清除」复位。
- 双端同源实证：纯 zustand 无关的 useState+纯函数引擎，**零 isHome/__APP_SHELL__ 分支**（diff 全文无容器判定），网页/APP 壳同代码同结果。
- 真机截图位：验收走查时由核验窗/甲方真机补图（本窗无真机通道，以组件树+样式内联值交付）。

## 六、回归与红线自查

- `npm run build` 全链绿：build-check 前置通过 → tsc --noEmit 0 错 → check-invariants 过 → vite build ✓ → 后置检查通过。
- 禁动项实证：parser 九要素/322 min 公式/orderCalc 任何出口/Order 类型——diff 零触碰。
- 324 红线：零容器分支（grep isHome/__APP_SHELL__ 于改动文件=零命中）。

## 七、自查实证清单

1. `git diff 基线...分支 --stat` = 4 文件（2 新建 1 改 1 删），无第五文件；
2. rgtest 样例脚本复跑（esbuild bundle→node）= §四表格输出逐格一致；
3. build 原样复跑 = §六绿；
4. OrderList.tsx 中 grep "isHome|__APP_SHELL__" = 零命中。
