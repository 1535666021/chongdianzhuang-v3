# P0-329 · 交付书（死代码清理+幽灵引用全仓扫描）

> 施工队-329 ｜ 分支 task/2026-12-26-P0-329-dead-code-ghost-scan ｜ 基线 main@0acbcdbc04（发书基线 5b5b25650 已过时，以实况为准）

## 一、交付物

- 载荷：25 文件修改 + 6 文件删除（见 §二逐条举证），全为减法，零新增运行码
- 幽灵审计：`specs/2026-12-26-P0-329-dead-code-ghost-scan/audit.md`（字段级全清单+定性）
- 冲突域（orderCalc.ts / useScript.ts / src/shared/dataFix/）**零改动**（diff 对拍核实）

## 二、删除清单（41 处，逐条 grep 零引用证据）

### A. 整文件删除（6，模块零 importer 实证）
| 文件 | 证据 |
|---|---|
| src/constants/finance.ts | `grep -rn "constants/finance" src/ scripts/` → 零（DEFAULT_PACKAGES 随文件死） |
| src/shared/storage/pwaStorage.ts | 模块零 import；6 函数（save/getOrdersToDB 等）全仓零引用 |
| src/shared/storage/legacyMapper.ts | 模块零 import（`storage/legacyMapper'` 仅 index.ts barrel 行，已同步清）；normalizeForImport 活在 appointment/repository |
| src/features/order/repository/orderRepository.ts | 模块零 import（纯 store 包装死类） |
| src/features/settings/components/ScriptEditor.tsx | 模块零 import（活的另有 ScriptEditorModal.tsx） |
| src/features/order/hooks/useOverFeeSync.ts | 模块零 import |

### B. 零引用导出（函数/常量/类型）
| 符号 | 位置 | 证据 |
|---|---|---|
| getMinStock | inventoryStore.ts | grep 全仓仅声明+实现 2 处；组件全内联 `inv?.minStock` |
| getStockByName | stockCalc.ts | 全仓零调用（countStockAlerts 存疑保留见 audit §五） |
| removeCostMapping | costMappingStorage.ts | 全仓零调用（removeCostMappingsByCostName 活） |
| readLegacyOrders + LEGACY_ORDER_KEYS | legacyReader.ts | 全仓零调用，常量连带孤儿清 |
| mergeOrders | legacyImporter.ts | 全仓零调用 |
| getCategorySortOrder + CATEGORY_SORT_ORDER + CATEGORY_SHORT_MAP | surveyUtils.ts | 全仓零调用，两常量连带孤儿清+孤儿 import 清 |
| sheetRows / buildSysRecord | reconcile.ts | 全仓零调用 |
| cancelAppointment | appointment/repository.ts | 全仓零调用 |
| ShimmerLine | ShimmerSkeleton.tsx | 全仓零调用 |
| BREAKER_NAMES | brands.ts | 全仓零引用 |
| allMaterialsData | materialData.ts | 全仓零引用（brandList/addonMaterialsData 活） |
| AMAP_KEY_PLACEHOLDER | map.ts | 全仓零引用 |
| ZHIDA_ECOMMERCE_ADDON_PRICES / ZHIDA_WULING_ADDON_PRICES | 两 constants | 全仓零引用（isZhida*Order/ADDON_MATERIALS 活） |
| REGION_LABELS | constants/order.ts | 全仓零引用 |
| DeductionType | types/finance.ts | 全仓零引用 |
| CATEGORY_CODE_MAP / MaterialUsage | types/material.ts | 全仓零引用（MaterialUsageRecord 活） |
| PlatformFeeConfig / addonPriceOverrides / getAddonPrice / setAddonPrice / packageConfig | settingsStore.ts | 全仓零引用（getCostPrice/setCostPrice 有 3 处真实消费，保留） |
| RestockStatus | restock.ts | 全仓零引用 |
| OrderListProps | features/order/types.ts | 全仓零引用 |
| MapConfig | types/map.ts | 全仓零引用（GeoLocation 活） |
| SortBy | OrderFilterBar/utils.ts | 全仓零引用（SORT_OPTIONS 活） |
| buildRegionTree / nodesAtPath / RegionNode | regionTreeModel.ts | 全仓零调用；matchRegionPath 存活已核对无依赖 |

**三重保险**：① 机器全仓引用计数 → ② import/调用模式复核 → ③ scripts/*.mjs/.cjs/.sh 动态加载通道复核（本轮救回构建闸 `runInvariants` 一条——check-invariants.mjs 经 bundle require 调用，差点误删）。

## 三、件3 回归保险（实证）

1. **`npm run build` 全链绿**：`node build-check.cjs` 前置通过 → `tsc --noEmit` **0 错误** → `check-invariants.mjs` 业务不变量通过（含真源码导入管线+SW 配额探针）→ `vite build` 成功 → 后置 dist 检查通过。构建链本身即 parserRegressionSamples 的运行时回归（runImportPipeline 实跑样例）。
2. **三场景话术渲染冒烟（静态全覆盖证明）**：scripts.ts 全部 **35 个 {{变量}}** 与 useScript.ts 变量构建全集交叉比对 = **未覆盖零**；订单直出/勘测表单/完工表单三段构建逻辑均存在于 useScript.ts（该文件只读未动）→ 三场景无 `{{` 残留可能。
3. **parserRegressionSamples 禁删禁改**：本次零触碰（diff 对拍核实）。

## 四、红线自查

- 🚫 orderCalc.ts / useScript.ts / src/shared/dataFix/：零改动 ✅
- 🚫 话术模板字符串/变量构建表、parser 词表/引擎、Order 类型字段定义：零改动 ✅
- 🚫 v5 仓/CI/壳/workflow：零触碰 ✅
- 🚫 真实订单数据：未入仓（本单全程脱敏/无数据）✅
- 删除均为减法，无存活逻辑改写 ✅

## 五、自查实证清单（核验窗按此抽查）

1. 任一删除条：在 main 基线 grep 符号名 → 定义点之外零出现；
2. `git diff main...分支 --stat` → 31 文件、全减无增；
3. 本 delivery §三.1 构建命令原样复跑 → tsc 0 错；
4. audit.md §五 存疑 3 项在分支上 grep 仍在。
