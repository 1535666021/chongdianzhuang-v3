# 施工队 · 任务书 P0-328

## 首令（入场必做，缺一禁动手）
读 MEMORY.md → .monkeycode/RULES.md → .monkeycode/PLAYBOOK.md → .monkeycode/WINDOW-SYNC.md 面板全行 → 本 TASK.md 全文，再动手。

## 仓库与访问姿势
- 仓库：github.com/1535666021/chongdianzhuang-v3（git 直连 raw 会 SSL EOF，一律 Contents API）
- 姿势：GET/PUT `/repos/{owner}/{repo}/contents/{path}`，`Authorization: Bearer <令牌>`（令牌由本窗口注入获得，禁明文写进任何文件）
- 基线 main HEAD：48c7bce87

## 一、需求
客户付费（完工话术「增项费用/费用合计」、完工页「客户应收」）的**计算与展示统一为公式唯一口径**，废两条取值旁路，并对老数据一次性迁移洗澡。甲方 12-26 11:08 拍板：①口径统一 ②老数据洗澡 ③双端差异判别暂缓（不做）。

## 二、根因（监理已逐行读死，file:line 实证）
1. `src/shared/utils/orderCalc.ts:59-68` `resolveFinalCustomerReceive`：**:65 `surveyActualReceive` 只要 >0 无条件优先**于公式；该字段全仓 grep **无任何写入点**（仅 `useCompletion.ts:318` 读取）——历史幽灵字段，残留值永久劫持新计算。
2. `src/features/order/hooks/useScript.ts:39`：订单直出话术 `addonCost/totalCost = String(order.customerPrice||0)`——**旧快照直读**。
3. `src/features/order/hooks/useScript.ts:140`：完工话术 `custTotal = form.customerReceivable || order.customerPrice`——**快照兜底**。
4. 实证单 llbsgmBfDC（五菱 3.5kW 30米 挚达 仅安装 不出差，线缆7米<30米套餐）：公式口径=增项0+超米0=**0**；APP 完工话术显示**增项300/合计300**——300 恰=30米套餐安装费档位（`useCompletion.ts:357` calcInstallFee），系幽灵字段/快照把公司侧安装费劫持成客户付费。

## 三、修复件
### 件1【取值链统一】客户付费唯一口径=公式
- 公式定义：`policyReceivable = 增项材料小计 + 电缆超米费（calcOverFee，免费额度=min 规则不变）`；**手改 override 仍优先于公式**（甲方特批设计，保留）。
- a) `orderCalc.ts` `resolveFinalCustomerReceive`：删除/废用 `surveyActualReceive` 参数与 :65 优先分支；全仓 grep 清理该字段所有读取点。
- b) `useScript.ts:39`（buildScriptVars 订单直出场景）：`addonCost/totalCost/amount` 改用公式重算（增项小计取 order.materials 非免费配额行；超米复用本文件 L71-76 既有 calcOverFee 逻辑），**禁读 order.customerPrice**。
- c) `useScript.ts:140`（buildScriptVarsFromCompletionForm 完工场景）：`custTotal = form.customerReceivable`（实时公式值），删 `|| order.customerPrice` 快照兜底。
- d) 全仓 grep `customerPrice`/`surveyActualReceive`：凡**客户付费展示位**（话术/卡片/完工页/利润预览）禁直读快照。注：`getCompletedOrderFinancials.customerPay=customerPrice+serviceFee` 是铁律允许的公司流水合计，只可用于公司视角，**禁用于客户付费展示**（既有红线，本次重申）。

### 件2【老数据迁移洗澡】
- App 启动一次性迁移（存迁移版本号，幂等防重复）：① 清所有单的 `surveyActualReceive` 字段；② 已完成单 `customerPrice` 按公式重算（手改存值>policyReceivable）写回。
- 迁移只动本地存储数据，不动云/不动其他字段；迁移代码进 `src/shared/dataFix/`（有 backfillBydJunsheng.ts 先例）。

## 四、红线
1. **客户付费与安装费永分**（RULES）：客户付费展示只含公式口径客户钱；`serviceFee`（安装费=公司结算）永不混入客户付费。
2. 手改 override 优先保留；322 免费额度 min 公式禁动（0米单预估 715/电缆费口径不回退）。
3. 真实订单/客户数据禁入仓，测试一律脱敏假数据。
4. 不动 v5 仓/CI/壳；禁超范围开发。

## 五、交付三件套
1. task 分支 `task/2026-12-26-P0-328-customer-fee-unify` push（禁直推 main）
2. 单目录 delivery.md：改动文件:行 + 公式口径说明 + 迁移验证记录
3. 面板翻牌：本行改「已交付@SHA 待验」

## 验收（核验窗对照）
- llbsgmBfDC 类单（30米套餐/7米线缆/无增项）：话术增项费用=0、费用合计=0
- 0米单（方兴春类）：预估 715 口径不回退、电缆免费额度 min 规则仍生效
- 手改 override 用例：override 值仍优先展示
- `npm run build` 通过
## 增补（甲方 12-26 13:13 裁定：选 A，讨价还价条款定实收功能保留）
- **件1a 取消**：surveyActualReceive 裁决链（orderCalc.ts 实收最高优先）**保留不动**——P0-272 设计 + 甲方讨价还价条款（实收≤公式、以实收为准）双重背书。
- **件2 数据洗澡口径改定为机械清洗异常单**，两类：① 公式=0 且实收>0；② 实收恰=当单安装费档位（calcInstallFee（套餐米数）值）。**真讨价单（0<实收≤公式）一律保留不动**。
- 清洗前先把异常清单（单号+异常类型+原值+公式值）落 delivery.md，甲方扫一眼确认后执行。
- 件1d 全仓 customerPrice 展示位巡查照常；验收追加：异常单清洗后实收不再劫持 llbsgmBfDC 类单。
