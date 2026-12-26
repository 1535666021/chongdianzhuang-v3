# P0-328 delivery（V5施工队一）——件1b/c 已施工 + 件1a/件2 暂停呈报（任务书前提与代码实证矛盾）

- 分支：`task/2026-12-26-P0-328-customer-fee-unify`（基于 main d74370d49a）
- 状态：**部分交付**。件1b、件1c 已完成并验证；件1a、件2 **未施工**，原因=任务书根因#1 与当前 main 代码实证矛盾，按"禁凭记忆施工/疑问呈报"纪律暂停，请甲方裁决后再动（裁决前动=可能误删甲方在用的 P0-272 功能）。

## 一、呈报：任务书前提与代码实证矛盾（file:line）

任务书根因#1 称：`surveyActualReceive`「全仓 grep 无任何写入点……历史幽灵字段」。
**当前 main 实证该字段是活功能，非幽灵**：

| 证据 | file:line | 内容 |
|---|---|---|
| 写入点① | `src/features/order/components/SurveyModal.tsx:148` | 勘测弹窗「实际收款」输入经 validateSurveyActualReceive 校验后 `updateOrder(id,{surveyActualReceive:Number(t)})`——**有写入** |
| 写入点② | `src/features/order/pages/OrderComplete.tsx:225-226` | 完工页该字段>0 时锁定客户应收输入，提示「勘测已锁定实收=…，如需修改请回勘测页改」——**有 UI 消费** |
| 读取点 | `src/features/order/hooks/useCompletion.ts:318` | 完工计算把字段喂给 resolveFinalCustomerReceive |
| 设计背书 | `src/shared/utils/orderCalc.ts:58` 注释 | 「P0-272：勘测实收=客户实收终值唯一裁定——填写（有限且>0）即最终准确数值，**全链最高优先**」——**甲方曾特批该优先级** |

推论：实证单 llbsgmBfDC 的 300 更可能是**勘测时把人把公司侧安装费档位（30米=300）误填进「实际收款」**（数据错），而非幽灵字段劫持（代码按设计工作）。若按任务书件1a/件2 删除字段+清全部单该字段，将**删除 P0-272 在用的勘测锁定功能**并抹掉所有合法勘测实收值。

## 二、请甲方裁决（三选一）

- **A. 功能保留+数据洗澡**：保留 surveyActualReceive 裁决链；件2 改为"清洗误填值"（如：清「无勘测记录却带值」或「值恰=当单安装费档位」的单，口径请甲方定）——本窗推荐，症状是数据错不是设计错。
- **B. 坚持废字段**：甲方确认勘测实收功能一并退役 → 本窗按件1a/件2 全量执行（删 SurveyModal 输入+OrderComplete 锁定+裁决分支+洗澡）。
- **C. 降级优先级**：字段保留但优先级降为 override＞公式＞勘测实收（P0-272 裁决作废需甲方明示）。

## 三、已施工件（本次交付）

### 件1b useScript.ts 订单直出话术禁快照（file:line 为分支内行号）
- `useScript.ts:29-33`：buildScriptVars 前置**公式实时重算**——增项小计=非免费配额材料行 `calcAddonTotal`（电缆/PVC/YJV 由超米口径统一，免费额度 min 规则不动）+ 电缆超米费 `calcOverFee`，合成 `resolveCustomerReceivable(undefined, 增项, 超米)`；**三处 `order.customerPrice` 快照读全废**（amount/addonCost/totalCost），`addonSummary`（客户增项合计展示）同改公式口径。

### 件1c useScript.ts 完工话术禁快照兜底
- `useScript.ts:151-155`：`custTotal = form.customerReceivable`（实时公式值）；`|| order.customerPrice` 快照兜底删除；**修复 `||` 把合法 0 误判缺失**的暗坑（0 值不再兜底到快照）；form 值缺失时退化为增项小计合计（原语义保留）。

### 验证记录（esbuild 打包 node 直跑，脱敏数据）
1. CASE1 llbsgmBfDC 类单（30米套餐/7米线缆/无增项/快照300/勘测实收300 全毒化）→ 完工话术「增项费用：0 元 / 费用合计：0元」✅
2. CASE2 完工场景 form.customerReceivable=0（合法公式零）→ 0，**不再兜底到快照300** ✅
3. CASE3 手改 override=999 → 999 仍优先 ✅（件1b/c 未触碰 override 链）
4. CASE4 0米单 calcOverFee(10米,0米)=450 正常（322 min 规则零触碰，orderCalc.ts 本分支零改动）✅

## 四、实证清单
- `npm run build` 全链路过（tsc 0 错）。
- 双断言：载荷==范围（useScript.ts 单文件）；推送后回拉 sha256 PASS。
- orderCalc.ts 零改动（322/715 口径铁证不回退）。

## 五、遗留（待裁决后施工）
件1a（resolveFinalCustomerReceive 废 surveyActualReceive 分支+清理读取点）、件1d 全仓 customerPrice 展示位巡查（与件1a 裁决联动）、件2 迁移洗澡（方向随裁决 A/B/C 定）。

V5施工队一 · 2026-12-26

---

# P0-328 delivery 增补（续做窗 · 2026-12-26）——件1d + 件2（依 13:13 甲方增补裁定=选 A 施工）

> 本增补与件1b/c 成果同分支续做；件1a 按裁定不动（surveyActualReceive 裁决链保留）。

## 六、件1d 全仓展示位巡查清单（grep 实证，分支 60668340b2 基线）

**A 类=真缺口已改（客户付费展示位直读快照）**
| 位置 | 原行 | 处置 |
|---|---|---|
| 详情页费用明细「客户应收」 | `OrderDetail.tsx:231` 直读 `order.customerPrice` | 改调 `calcOrderCustomerReceivable(order)` |
| 订单卡利润详情「客户应付总额」 | `OrderCard.tsx:57,460,471` 直读快照 | 改调 `calcOrderCustomerReceivable(order)` |

**B 类=已是公式口径，零改动**：useScript 话术（件1b/c 成果）、OrderComplete 完工页（`form.customerPriceOverride ?? profit.customerReceivable` 实时）、ProfitPreview 利润预览（唯一调用方 OrderComplete 传实时 profit）、SurveyProfitPreview/SurveyModal（实收/预估同源单一变量）。

**C 类=公司视角/数据链，红线允许读存值，零改动**：`getCompletedOrderFinancials.customerPay`（orderCalc.ts:161-167 自带 P0-185 禁展示注释）、Statistics/MonthDetailSections/ProfitDetailModal 统计聚合、CostDetail 财务明细、exportExcel 导出、dataFix 各迁移脚本、orderStore 合并、useCompletion 结算写入链（写入即公式口径落库）。

`surveyActualReceive` 7 处命中全为合法链（SurveyModal:148 写入 / orderCalc:64 裁决 / useCompletion:318 透传 / OrderComplete:225-226 锁定提示），件1a 保留不动。

## 七、件1d 改动文件:line
- `src/shared/utils/orderCalc.ts:70-89`：新增 `calcPolicyReceivable`（增项非免费配额小计+calcOverFee 超米费，round2；322 免费额度 min 公式零触碰）与 `calcOrderCustomerReceivable`（未完成单走完整裁决链 实收>override>政策；**已完成单直读落库终值**——完工写入即公式口径固化，且历史单 override 未持久化、盲重算会丢手改值，注释写明）
- `src/types/order.ts:55`：Order 增 `customerPriceOverride?: number`
- `src/features/order/hooks/useCompletion.ts:147`：`buildSettlementBase` 增写 `customerPriceOverride`（与 customerPrice 同链同写，展示重算 override 分支数据源）
- `src/features/order/pages/OrderDetail.tsx:231`：客户应收=公式口径
- `src/features/order/components/OrderCard.tsx:57`：客户应付总额=公式口径
- `src/features/settings/pages/SettingsPage.tsx:82,145,250` + `src/features/settings/components/CustomerFeeCleanTool.tsx`（新建）+ `src/shared/dataFix/customerFeeAnomalyClean.ts`（新建）= 件2 载体
- `src/constants/releaseNotes.ts` 头部追加更新说明一行（PLAYBOOK §7）

## 八、件2 异常实收清洗（机制与红线处置）
- 口径（13:13 增补·机械两类）：① 公式=0 且实收>0；② 实收恰=当单安装费档位（`calcInstallFee(resolveOrderPackageMeters(order))` 对拍）。**真讨价单（0<实收≤公式）天然不命中、一律保留**。
- 清洗动作：异常单清 `surveyActualReceive`（幽灵实收根）+ `customerPrice` 按 `calcPolicyReceivable` 重算写回；只动已完成单；批量一次序列化。
- 修正器模板（RULES §9）：plan/run 分离；`run` 必须 `confirmed:true`（设置页按钮+二次弹窗=甲方确认动作，未确认零写入只 console 列清单）；执行前 localStorage 备份 `cdz_v3_customerfee_backup_<ts>`；版本号键 `cdz_customer_fee_anomaly_clean_v1`，重跑零命中即幂等。
- **红线处置**：真实单号清单不出仓（PLAYBOOK §6 单号禁入交付书）——TASK"清单落 delivery.md"条款与数据红线冲突，按红线落地：清单在设置页工具**本机展示**（单号+异常类型+原值+公式值），甲方本机过目=确认动作；delivery 只记机制不留真实单号。

**使用姿势（合并部署后）**：设置页→「客户付费异常清洗」→ 首屏即命中清单（本机）→ 甲方扫一眼→「执行清洗」→ toast 报清洗单数+备份键。

## 九、验证记录与自查实证清单
1. `npm run build` 全链路绿（前置检查→tsc --noEmit 0 错→invariants 7/7→vite build→后置检查），两轮构建均过（件1d 后/件2+设置页后）。
2. llbsgmBfDC 类单（30米套餐/7米线缆/无增项）：policy=0 → 详情页客户应收显示 0，不再被快照 300 劫持 ✅（公式口径 file:line：orderCalc.ts:73-79）
3. 0米单：`calcOverFee` 免费额度 min 公式零改动（orderCalc.ts 仅新增函数、未动 calcOverFee 本体），715 口径不回退 ✅
4. 手改 override：完工落库 `customerPriceOverride`（useCompletion.ts:147）→ 展示链 override 分支优先；OrderComplete 页内 `form.customerPriceOverride ?? profit.customerReceivable` 未动 ✅
5. 件2 幂等：清洗后实收已清，重跑 plan=0；版本号键留痕 ✅
6. 越界自查：diff 基线仅 10 文件（9 代码/文档+本 delivery），v5 仓/CI/壳零触碰，禁直推 main（翻牌走 main 单独提交 WINDOW-SYNC 一行）✅

施工队（自由接单·续做窗）· 2026-12-26
