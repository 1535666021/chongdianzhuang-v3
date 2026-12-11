═══════════════════════════════════════
施工队 · 任务书
═══════════════════════════════════════

施工队接单后第一步：依次读取 .monkeycode/MEMORY.md、.monkeycode/RULES.md、.monkeycode/PLAYBOOK.md（三读，缺一不动手），确认目录规范、接口约定、红线约束与历史教训后再编码。

单号：P0-284
问题：修改完工结算页显示客户价 100（实时表价），生成话术却报 60（订单旧快照价）——显示与计算双源不同步。

根因（监理逐层实证）：
1. 话术金额 buildScriptVarsFromCompletionForm（useScript.ts）：custTotal 第一分支=form.customerReceivable（profit.customerReceivable 传入），=60；
2. 60 来自订单完工时保存的 materials 快照 customerSubtotal=60（当时表价 60）；材料数据表现值 settlementPrice=100（addonMaterialData_batch7 比亚迪 addon_296 实证）；
3. 修改页显示层实时查表=100，计算链吃快照=60——判定与显示不同源（V4-000 铁律病在 v3 的实例）。

实现要求（锁定一处）：
A. useCompletion.ts：修改模式（isEditMode）初始化 form.materials 时，逐条按 id 匹配当前增项/辅材数据表，把 settlementPrice（及 costPrice，若表内更新）刷新为表内现值，并重算 customerSubtotal=settlementPrice×quantity；匹配不到 id 的保留快照原值（不动）。首次完工（非修改）路径零变化。

边界与红线：
- 只改 useCompletion.ts 修改模式初始化一处；禁止碰显示层、话术模板、orderCalc、保存链；
- 刷新只发生在进入修改页时（一次性），编辑过程中改价/改数量仍走现有 updateMaterial 逻辑；
- 本地 build 通过；脱敏；单轮交付；任何位置不得出现令牌/密钥明文；不含部署。

验收标准：
1. build 通过。2. 模拟：订单快照 customerSubtotal=60 且表价=100 → 进入修改页后 form 材料 settlementPrice=100、customerSubtotal=100 → 话术 custTotal=100；表价=快照价时不产生任何 diff。3. 首次完工路径与 P0-272 后行为逐点一致。
