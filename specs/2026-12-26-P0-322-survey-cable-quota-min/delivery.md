# P0-322 交付 · 勘测弹窗 0米套包电缆费入预估（免费额度取小值）

- 分支：task/2026-12-26-P0-322-survey-cable-quota-min（基线 main@e367cbabdded18738774e8fb40a512b36ff0c754（推码时实时 HEAD；交付后查窗注记））
- 载荷：src/features/order/hooks/useSurvey.ts（1 行）+ specs/2026-12-26-P0-322-survey-cable-quota-min/samples.md（新增）
- 交付时间：2026-12-26（新施工队窗口首单）

## 修复内容（唯一一行，useSurvey.ts:117）
- 旧：`const quota = fq > 0 ? fq : resolveOrderPackageMeters(order)`
- 新：`const quota = fq > 0 ? Math.min(fq, resolveOrderPackageMeters(order)) : resolveOrderPackageMeters(order)`
- 根因实证：比亚迪价表 addon_312 freeQuota=30（addonMaterialData_batch7_比亚迪_part2.ts:31）优先于套餐米数 → 0米套包单 11 米全免。修复后取小值。

## 自查实证清单（核验窗可按 1/3 抽查）
1. 【载荷范围】`diff -r 基线 工作区 -x node_modules -x dist -x .git -q` → 仅 useSurvey.ts 改动 + samples.md 新增（delivery 除外），0 越界 ✅
2. 【样本A】比亚迪 0米套包+11米+3*6：免费额度 0、超米费 495、预估=400+495=**895**（node 实跑真实 orderCalc 打包件）✅
3. 【样本B】比亚迪 30米套包+11米：免费额度 30、超米费 0，与现网逐分一致 ✅
4. 【样本C】packageMeters 空+freeQuota=30+40米：套餐米数回退 DEFAULT=30，免费额度 30、超米费 450，与现网逐分一致 ✅
5. 【既有回归零影响】calcCableCost 全仓仅 useSurvey.ts 一处使用；耿耿/朱斌/钱长常样本属 P0-320 地址解析域，与本链路无交点 ✅
6. 【build】`npm run build` RC=0，tsc 0 错误，[BUILD CHECK] 后置检查通过 ✅
7. 【红线核对】calcSurveyTotal/calcOverFee 结构未动；isCableLikeSurveyCharge 判定未动；取小值仅 useSurvey.ts:117 一处；PWA/APP 同源共修 ✅
8. 【数据红线】samples.md 全脱敏，无真实客户/订单数据 ✅

## 更新说明
- 修复勘测弹窗 0 米套包电缆超米费漏计：免费额度改为 min(freeQuota, 套餐米数)（比亚迪判例 400→895）。
