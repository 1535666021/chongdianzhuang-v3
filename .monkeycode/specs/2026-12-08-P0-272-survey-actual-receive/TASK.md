═══════════════════════════════════════
施工队 · 任务书
═══════════════════════════════════════

施工队接单后第一步：依次读取 .monkeycode/MEMORY.md、.monkeycode/RULES.md、.monkeycode/PLAYBOOK.md（三读，缺一不动手），确认目录规范、接口约定、红线约束与历史教训后再编码。

单号：P0-272
问题：勘测页填写的"实收"全链不做数——完工页结算利润不做数、完工页客户实收框不做数、完工话术金额不做数、对账不做数。

根因（监理逐行实证）：
- 勘测实收存 order.surveyActualReceive（SurveyModal.tsx:148），全仓仅 types/order.ts:72 声明 + 勘测弹窗两处消费（回填 SurveyModal.tsx:56、话术 L190），结算链零读取。
- 完工结算应收 = resolveCustomerReceivable(form.customerPriceOverride, 增项应收, 电缆应收)（useCompletion.ts:311），无勘测值参与。
- 完工话术 custTotal = form.customerReceivable || order.customerPrice（useScript.ts:24），同源无勘测值。
- 对账取 order.customerPrice（reconcile.ts:186），保存写回值，间接受阻。

甲方口径（本单最高依据）：一切以勘测页实收为准——填写（合法正数）即为最终准确数值，全链最高优先；留空则不干预，维持 override（完工手改）＞政策应收 的现有逻辑。

实现要求（锁定三处，计算唯一出口在 orderCalc.ts）：
A. src/shared/utils/orderCalc.ts 新增唯一出口 resolveFinalCustomerReceive({ surveyActualReceive, override, policyReceivable })：surveyActualReceive 有限且>0 → 返回它；否则 override 有限且>0 → 返回它；否则返回 policyReceivable。
B. src/features/order/hooks/useCompletion.ts：L311 的 customerReceivable 计算改走 A——surveyActualReceive 取 order.surveyActualReceive，override 取 form.customerPriceOverride，policyReceivable 仍用 resolveCustomerReceivable(form.customerPriceOverride, addonReceivable, cableReceivable) 原结果。import 增 resolveFinalCustomerReceive。保存/写回链路一行不动（customerPrice 等自动写终值）。
C. src/features/order/pages/OrderComplete.tsx：客户实收输入框加锁定——order.surveyActualReceive 有值（有限>0）时 disabled + title="勘测已锁定实收，如需修改请回勘测页改"。

边界与红线：
- 唯一出口在 orderCalc.ts；禁止碰 useScript.ts（custTotal 吃 form.customerReceivable，B 改后自动同源）与 reconcile.ts（吃保存值自动跟）。
- 禁止碰 parser.ts；禁止改 src 目录结构；测试一律脱敏假数据；单轮交付，一次完整 diff；任何位置不得出现令牌/密钥明文。

验收标准：
1. 本地 build（npm run build）通过。
2. 勘测实收=200：完工页实收框显示 200 且禁用；保存后 order.customerPrice=200；生成话术金额=200；对账客户实收=200。
3. 勘测实收留空：全链行为与现状逐点一致（完工手改 override 仍有效）。
4. 勘测实收=-5 或 'abc'（现存脏数据）：不拦截、按留空处理（resolveFinalCustomerReceive 内保守回退）。
