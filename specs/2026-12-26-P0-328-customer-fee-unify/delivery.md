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
