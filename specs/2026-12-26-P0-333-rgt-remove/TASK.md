# P0-333 删除订单归堆面板（甲方直令）

- 来源：甲方 2026-12-26 18:39 真机截图（已预约页）+ 口令「这个画圈的地方删除」「胶囊不动，只删我刚才画圈的那部分」
- 基线 HEAD：d3ed98fc85fa7af331d61d6137ded8cd5e52ecda
- 画圈对象：P0-330 订单归堆三级视图 = `src/features/order/components/RegionGroupTree.tsx` 整块（「📍订单归堆」标题 + 市→县→镇折叠列表）

## 边界（甲方逐字确认）
- 删：RegionGroupTree 组件文件 + OrderList.tsx 渲染段（import L28 + L291-292）
- 不动：OrderFilterBar 智能分组胶囊链（「按时间｜智能分组」+ 省市区 chips）、公司四档 Tab（P0-265-A）、品牌/平台下拉、批量预约、订单列表本体
- 行为红线：matchRegionClass(address, null) 恒 true（regionGroup.ts 原文 `if (!path || !path.length) return true`）→ 列表过滤恒全量，一条订单不少

## 死链留档（本单刻意不动，待后续 R 单裁定）
OrderList.tsx 保留：L126 regionPath state / L158 matchRegionClass 过滤调用 / L161 deps / L27 import——regionPath 删面板后无入口恒 null，过滤恒全量，零功能影响；noUnusedLocals=false 构建零告警。连同 regionGroup.ts 引擎（buildRegionGroups/upsertRegionIndex/cdz_region_group_v1 索引）一并留档。

## 接单
施工队-333，12-26 18:4x 接单施工中（自由接单自标）。
