# P0-329 · 幽灵引用全仓扫描审计报告

> 施工队-329 ｜ 基线 main@0acbcdbc04（接单时实况 HEAD）｜ 2026-12-26
> 方法：全部源码（311 文件）读/写点数机器统计 + 三轮修正（对象简写 `{x,}`、`===` 比较、`obj.x =` 点赋值三种易漏计模式）+ 人工逐字段复核字符串动态引用（`grep -rn 字段名` 全仓逐字段过）。

## 一、结论速览

- **Order 类型 68 字段 + OrderSurvey 8 字段全部扫描完毕**；
- **真幽灵（写>0 读=0）4 个，全部落在红线/冲突域内 → 全部保留登记**（详见 §三）；
- **误报排除 2 个**（`policyFixVersion` 读1写1；`surveyNote` 读6写7——简写属性写入 SurveyModal.tsx:148）；
- **stores 7 个全扫**：settingsStore 2 处死 state 已删（addonPriceOverrides/packageConfig），其余全活；
- **存疑保留 3 项**（§五）。

## 二、读写对称字段（正常，不一一列举）

66 个 Order 字段 + 8 个 Survey 字段全部读写对称（读>0 且写>0），含 `customerPrice`(59/114)、`orderNo`(68/41)、`brandName`(102/40) 等高频字段。对称=非幽灵，删除零风险不成立、无需动作。

## 三、幽灵字段清单（写>0 读=0）→ 全部定性【保留】

| 字段 | 读/写 | 写入点 | 定性理由 |
|---|---|---|---|
| `track2` | 0/1 | parser.ts:91 | parser 引擎红线内（P0-305 新轨结果袋）；Order 类型字段定义禁碰（数据兼容） |
| `lastPolicyFixAt` | 0/1 | dataFix/policyFix.ts:163 | dataFix/=328 冲突域只读；政策修正留痕族设计 |
| `lastProfitAuditAt` | 0/2 | dataFix/profitAuditFix.ts:61,74 | 同上，利润巡检留痕族 |
| `lastEditedAt` | 0/1 | useCompletion.ts:452 | 留痕族设计（结算编辑最后时间）；字段定义在 Order 类型红线内；写点与 editCount 同句，删除会破坏留痕链，等 328 销号后另单评估 |

**共性**：四者均为"写入备查不消费"的留痕/管线字段，无读取点=无任何劫持风险（P0-328 类事故的必要条件是"有读取点"），保留零风险、删除反而破环。

## 四、stores 扫描结论

| store | 结论 |
|---|---|
| settingsStore | `addonPriceOverrides`+`get/setAddonPrice`（增项加价覆盖层，仓外零引用）与 `packageConfig`（声明+初始化为[]，连内部读写函数都无）=死 → **已删**；其余 12 个 state 全活 |
| inventoryStore | `getMinStock` 死（组件全内联 `inv?.minStock`）→ **已删**；setMinStock 有真实消费点 |
| parserStore | `lastResult` 误报（命中 DupCheckPage 同名局部 useState），排除 |
| materialStore / orderStore / uiStore / addressAreaStore | 全活 |

## 五、存疑清单（宁可少清，保留待裁）

| 符号 | 位置 | 保留理由 |
|---|---|---|
| `removeDeletedAddonId` | addonDeleteListStorage.ts:21 | 注释明示"预留：误删回滚用"，设计预留 API |
| `countStockAlerts` | stockCalc.ts | RULES §10"首页角标预警"设计出口（R-11.10 注释），疑未接线 |
| `getAllVehicleBrands` | brands.ts | P0-240 设计 API（订单车辆品牌大名单），疑未接线 |

## 六、与 P0-328 重叠登记（只读不动码）

`surveyActualReceive`（orderCalc.ts:65 读取点所在文件=冲突域）由 328 收口，本书仅登记：扫描实证其写入点=SurveyModal.tsx:148 + useCompletion.ts（读写对称，非幽灵）。

## 七、扫描口径局限（诚实声明）

1. 读/写计数以标识符匹配为准，字符串动态引用已逐字段 grep 复核；`eval`/`new Function` 式动态执行全仓零使用（已查），口径可信。
2. `window[...]`/`localStorage` 键名空间不在本次扫描范围（Order 字段才是标的）。
