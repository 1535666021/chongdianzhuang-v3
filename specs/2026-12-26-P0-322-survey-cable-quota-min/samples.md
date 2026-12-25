# P0-322 回归样本 · 免费额度=min(freeQuota, 套餐米数)

> 口径（甲方 12-26 06:50 令）：「0米」=客户网购套餐，套餐一米线不含；现场用多少米线当场量、填「电缆距离」；超出套餐的线全部向客户付费。
> 测试方法：esbuild 直接打包真实源 `src/shared/utils/orderCalc.ts`（calcOverFee/resolveOrderPackageMeters/DEFAULT_PACKAGE_METERS 均为真入口），
> 旧=修复前 quota 逻辑，新=修复后 quota 逻辑，单价 45 元/米取自价表 `addonMaterialData_batch7_比亚迪_part2.ts` addon_312 settlementPrice（本单未动）。
> 数据全部脱敏（无真实客户/订单信息）。

## 样本A：比亚迪 0 米套包 + 电缆 11 米（3*6）+ freeQuota=30
- 输入：order={packageMeters:'0'}，distance=11，unitPrice=45
- 旧行为：quota=30 → 超米费 0（11 米全免）→ 预估 400（漏 495）
- 新行为：quota=min(30,0)=**0** → 超米费 11×45=**495** → 预估=非电缆小计 400+495=**895** ✅（甲方判例口径）

## 样本B：比亚迪 30 米套包 + 电缆 11 米（3*6）+ freeQuota=30
- 输入：order={packageMeters:'30'}，distance=11，unitPrice=45
- 新行为：quota=min(30,30)=30 → 超米费 **0**
- 断言：与现网逐分一致（新旧均为 0）✅

## 样本C：packageMeters 空 + freeQuota=30 + 电缆 40 米
- 输入：order={packageMeters:''}，distance=40，unitPrice=45
- 套餐米数解析：空 → DEFAULT_PACKAGE_METERS=**30**
- 新行为：quota=min(30,30)=30 → 超米费 10×45=**450**
- 断言：与现网逐分一致（旧 quota=30，同为 450）✅

## 实测输出（node v20，真实 orderCalc 打包件）
```
样本A 0米+11米: 旧额度=30 旧超米费=0 | 新额度=0 新超米费=495
样本A 预估 = 400 + 495 = 895
样本B 30米+11米: 旧额度=30 旧超米费=0 | 新额度=30 新超米费=0
样本C 空+40米: 旧额度=30 旧超米费=450 | 新额度=30 超米费=450
回归断言：A 新超米费==495 && A 预估==895: true
回归断言：B 新旧逐分一致: true
回归断言：C 新旧逐分一致: true
```

## 既有回归零影响说明
- 改动唯一行：`src/features/order/hooks/useSurvey.ts:117`（quota 取小值）；`calcCableCost` 全仓仅 useSurvey.ts 使用，无第二出口。
- 未触碰：calcSurveyTotal / calcOverFee / isCableLikeSurveyCharge / 价表 / orderCalc 结构（红线①②③④满足）。
- 耿耿/朱斌/钱长常等样本属地址解析（P0-320 域），与线缆计费链路无交点，结构上零影响。
