# 施工队 · 任务书 P0-316 话术自布线口径

> 开工先读 `.monkeycode/MEMORY.md`，再读本 TASK.md 全文。

## 一、需求（甲方 2026-12-24 21:09 令，配图实证）
勘测话术 + 完工话术：当订单 `survey.wiringParty === '客户自布线'` 时，话术文本中凡涉及线缆/电缆米数的句子必须写「客户自布线」，**禁止出现『线缆 0 米 / 电缆 0 米』类残句**。
实证：甲方截图——勘察记录"布线方式: 客户自布线"的完工单，弹窗话术显示"安装详情：线缆 0 米"（红圈）。

## 二、实证点位（已核，禁凭印象改）
- 字段：`src/features/order/types/survey.ts:16` → `wiringParty: '我方布线' | '客户自布线'`（P0-224 已有字段，**禁新增字段**）
- 详情渲染：`src/features/order/components/OrderDetailInfoSections.tsx:36`（`survey.wiringParty === '客户自布线' && <div>布线方式: 客户自布线</div>`）
- 变量构建：`src/features/order/hooks/useScript.ts:54` → `vars.cableDistance = String(survey.cableDistance || 0)`（自布线单=0 的来源）
- 模板：`src/constants/scripts.ts` 全量扫，已知句式（漏一处=打回）：
  - L84 完工 `general-install-summary`：「安装详情：线缆 {{cableDistance}} 米」
  - L113-114 勘测 `lixiang-survey-complete`：「材料预估: 国标 YJV-3*6mm²阻燃铜芯电缆{{cableDistance}}米」「增项费用:布线{{cableDistance}}米，超出套餐{{overMeters}}米×¥{{overPrice}}=¥{{overFee}}」
  - L68：「使用电缆 {{actualCable}} 米。{{addonSummary}}」
  - L134：「材料用量: 国标 YJV-3*6mm²阻燃铜芯电缆 ：{{actualCable}}米」
  - L184 / L236 / L288：「电缆用量/电缆：{{actualCable}}米」

## 三、实现口径（三件套，缺一不可）
1. **变量构建层**：`useScript.ts` 新增派生变量（命名自定，如 `cableText`）——`wiringParty==='客户自布线'` 时取值「客户自布线」；否则维持原「线缆 X 米」句式不变。勘测语境（材料预估/增项费用）与完工语境分别给合理读法，禁残句。
2. **默认模板升级**：`scripts.ts` 上述句式全部升级为变量式。
3. **存量迁移（必须）**：模板落库在用户 localStorage（`src/shared/storage/scriptStorage.ts`），只改默认模板对存量用户无效——启动时对存量模板检测旧句式并自动升级（P0-315 存量清洗先例）；**幂等**，二次启动不得重复替换。

## 四、红线
- 禁改 `wiringParty` 字段定义与详情页渲染
- 禁动增项费用/费用合计/套餐米数等数字计算逻辑
- 我方布线单、无 survey 老单：输出与现网**逐字一致**，零变化
- 单分支交付，src 目录结构/其他模块零触碰

## 五、交付三件套 + 验收
- task 分支 push + 分支内 delivery.md + 看板翻牌「已交付待验」
- delivery 必附三单样本话术输出对拍：①客户自布线单（勘测+完工两套话术，含"客户自布线"无"0 米"残句）②我方布线单（逐字不变）③无 survey 老单（逐字不变）
- 本地 build 通过 + 存量迁移幂等实证

—— 监理窗口 · 签发完毕
