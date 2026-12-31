# 《施工队 · 任务书》P0-346 苏宁日产表接线修正（超米单价 40 绑定 + sn-01 撤出增项弹窗）

施工队接单后第一步：依次读取 .monkeycode/MEMORY.md、.monkeycode/RULES.md、.monkeycode/PLAYBOOK.md、.monkeycode/WINDOW-SYNC.md 面板全行+本 TASK.md 全文（四读缺一不动手）。

- 仓库：github.com/1535666021/chongdianzhuang-v3
- 访问姿势：GitHub Contents API，令牌=甲方签发 PAT（mask：ghp_…iFxc）
- 基线：main 接单时 GET ref 复核
- 分支：task/2027-01-01-P0-346-suning-nissan-overprice-fix

## 问题（甲方 2027-01-01 06:54 真机红笔实证）

P0-343 把苏宁日产表 31 条全部当**增项材料**接进了"添加材料"弹窗——**序号 1 接错了链**：「含管材 YJV-ZR/ZC 3*6 40元/米」的业务含义=**超米费单价**（线缆超套包米数后按 40元/米向客户收），而系统里电缆=套餐固定材料链（套包米数内免费、超米按 overPrice×超米数收，orderCalc.ts 电缆链：FREE_QUOTA_KEYWORDS=['电缆','PVC','YJV']，P0-251 起），**从来不走增项弹窗**。现在的错误接法会让甲方在弹窗里找不到"电缆"，且若手加 sn-01 会造成**双重收费**（增项 40/米 + 超米 40/米）。

## 施工前必读实证

1. src/constants/addonPrice_suning_nissan.ts:30——sn-01 含管材线缆 40元/米（现挂增项弹窗，本单要撤出计价链）:31——sn-02 立柱 200元/个（**保留不动**，弹窗可搜到）。
2. src/shared/utils/orderCalc.ts：calcOverFee(actualMeters, packageMeters, overPrice)（:119 附近）——超米费=超米×overPrice；overPrice 注入点=结算计算链（calculateSettlement 内 :411 调用处），施工队读全函数确认 overPrice 当前来源（品牌配置/默认常量）。
3. src/shared/utils/channelPricelist.ts——命中判定唯一出口 isSuningNissanOrder，本单复用禁另写。
4. P0-343 delivery（specs/2026-12-30-P0-343-suning-nissan-pricelist/delivery.md）——改动面 11 文件，本单最小 diff。

## 实现要求

A. **超米单价绑定**：命中苏宁日产单（isSuningNissanOrder=true）→ 结算链 overPrice=40（元/米）；未命中单 overPrice 来源**一字不变**。实现位置=overPrice 注入点（施工队定，禁散弹式多点改；优先在 calculateSettlement 入口按命中判定覆盖，单点收口）。
B. **sn-01 撤出增项计价**：getChannelAddonMaterials 返回数组剔除 sn-01（保留在数据文件里，注释注明"该条=超米单价载体，计价走 orderCalc 超米链，禁进增项弹窗防双重收费"）；弹窗=30 条。已导入 localStorage 的旧版 31 条表同样剔除（load 时过滤 id==='sn-01' 或 name==='含管材线缆'，禁动用户其他表）。
C. **结算展示**：命中单结算页/话术模板电缆行自然显示"超出套餐 N 米×¥40"；不新增 UI。
D. **releaseNotes.ts 头部+1 条**。

## 验收标准（脱敏假单）

1. 假单 A（预排含苏宁+日产，实敷 45 米/套包 30 米）：超米费=15×40=600；增项弹窗**无**"含管材线缆"项、立柱 200 在；不重复计价（弹窗加不出电缆项=结构性防双收）。
2. 假单 B（非命中，同米数）：超米费与改动前**分毫不差**（overPrice 原口径回归）；增项弹窗与改动前一致。
3. npm run build 绿；tsc 0；P0-343 其余 29 条增项条目/粘贴导入/云同步（若在途）零回归。
4. delivery.md 落 specs/2027-01-01-P0-346-suning-nissan-overprice-fix/，含 overPrice 注入点 file:line+两假单计算过程。

## 红线

- 数字 40 照抄，禁 OCR；真实订单数据禁入仓；禁 force push main；部署归核验窗；与 P0-344/P0-345 并行期 commit 前 GET ref 核 HEAD。

监理窗口 · 签发完毕@01-01 07:00