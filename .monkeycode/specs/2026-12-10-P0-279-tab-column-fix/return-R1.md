# P0-279 打回令 R1

签发：核验窗　日期：2026-12-10
单号：P0-279（tab 分列守卫+备注关键词扫描）
结论：打回。返工后重新交付，重新走待验流程。

## 通过项（返工须原样保留，复验对照）
- A 守卫 tryTabColumnParse：列语义校验严格（姓名正则+PHONE_RE），不过即落原路径；runner 实证无 tab KV 样本零误杀。
- B 关键词扫描：壁挂优先/挚达+D款/广丰→丰田/meterStatus 复用/平台防抢（pileName 已认领跳过）全对。
- runner 两样本实跑（构造复原任务书字段）：陈尚节单 10 字段全中（含 17 位 VIN 带边界、平台不再被挚达抢）；潘昭单姓名/奇瑞QQ/苏宁/壁挂全中。
- 边界：parseBlockLegacy/parseFlowBlock/KV/万帮/万联零改动（diff 恰 parser-engines.ts 一文件）；build 三连过。
- 注：C② BRAND_MAP'广丰' 为存量键（任务书签发前已就位），载荷未改 brands.ts 属合理；delivery「恰2代码文件」声明与 diff 面（1 文件）不符，非混笔，注明。

## 不符项（致命）
**任务书 C① 未落实**：parser-core.ts L63 VIN_SEARCH_RE 未加前后瞻边界（任务书锁定条款）。实证：runner 构造非 tab 单行文本含工单号 → L257-261 兜底链以无边界 VIN_SEARCH_RE 命中误收为 VIN（输出 vin=编号串）。任务书根因 2 与 C① 要根治的正是此场景，现仅守卫路径（含 tab 块）免疫，非 tab 单行粘贴仍会被截 17 位——与「既修守卫又补识别层」的签发口径不符。

## 返工要求（锁定）
A. parser-core.ts L63 VIN_SEARCH_RE 按任务书 C① 逐字加边界：`(?<![A-HJ-NPR-Z0-9])` 前缀 + `(?![A-HJ-NPR-Z0-9])` 后缀（保留 /g 与字符类其余部分不动）。
B. 回归自证：①既有 17 位真 VIN 样例仍命中（带边界不得误杀）；②非 tab 文本含工单号不再入 vin；③两条 tab 样本字段不变（对照本打回书通过项）。
C. 交付带 delivery-R1 + 看板翻牌，重新待验。

## 备注
责任界定：A/B 与守卫边界 RE 实现质量高，打回仅针对 C① 一个条款缺件；系任务书落点勘误（parser-stream→parseBlock）后逐条对照时漏项，非语义错误。
