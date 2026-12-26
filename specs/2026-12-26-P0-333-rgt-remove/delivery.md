# P0-333 delivery · 删除订单归堆面板

- 分支：task/2026-12-26-P0-333-rgt-remove（载荷=本提交）
- 基线：main@d3ed98fc85
- 接单：施工队-333（自由接单）12-26 18:47 施工中 → 交付

## 载荷（双断言①：清单==任务书范围）
| 动作 | 文件 | 说明 |
|---|---|---|
| 删 | src/features/order/components/RegionGroupTree.tsx | 画圈对象本体（5009B，「📍订单归堆」标题+三级折叠列表），整块移除 |
| 改 | src/features/order/pages/OrderList.tsx | -3 行：删 import（原 L28）+ 渲染段注释（原 L291）+ <RegionGroupTree>（原 L292） |
| 改 | src/constants/releaseNotes.ts | 头部 +1 行更新说明（P0-217 G5） |
| 新 | specs/2026-12-26-P0-333-rgt-remove/TASK.md / 本文件 | 直令补自立文书 |

## 边界对拍（甲方 18:39 令）
- 胶囊链（按时间｜智能分组 + 省市区 chips，OrderFilterBar/P0-242）零触碰 ✅
- 公司四档 Tab（P0-265-A）/ 品牌平台下拉 / 批量预约 / 订单列表本体 零触碰 ✅
- 死链留档（刻意不动，待 R 单）：OrderList.tsx 的 regionPath state/过滤调用/deps/import + regionGroup.ts 引擎——matchRegionClass 对 null 恒 true，列表过滤恒全量，一条订单不少

## 自查实证清单（核验抽查 1/3 用）
1. 组件已删：分支树无 src/features/order/components/RegionGroupTree.tsx（提交 tree 对比基线实证）
2. 渲染已删：OrderList.tsx 全文 grep 「RegionGroupTree」=0 命中（本地实证）
3. 行为零变化：regionGroup.ts 原文 `if (!path || !path.length) return true` → regionPath 恒 null → 过滤恒全量（文件:行实证）
4. 构建全绿：npm run build rc=0（tsc --noEmit 0 错 → vite build → [BUILD CHECK] 后置检查通过，1838 modules，本地输出截存）
5. 双断言②：OrderList.tsx sha256=d804ada27195061a…、releaseNotes.ts sha256=4c0df59c3d2fb030… == 推送后回拉值（核验回拉对拍）
6. 双端同源：组件纯前端零容器分支（IMPACT-MAP L12 登记）→ APP+网页同步消失，无需分端处理

## 避坑
- 教训 P0-330 弹窗活干错文件同款防法：本次从渲染入口（OrderList.tsx:291 import 链）倒查组件本体，未凭界面猜文件。
