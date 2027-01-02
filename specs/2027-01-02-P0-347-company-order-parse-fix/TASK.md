# 《施工队 · 任务书》P0-347 智能识别修正：单位单通道 + 地址链修 + 权益日期防误收

施工队接单后第一步：依次读取 .monkeycode/MEMORY.md、.monkeycode/RULES.md、.monkeycode/PLAYBOOK.md、.monkeycode/WINDOW-SYNC.md 面板全行+本 TASK.md 全文（四读缺一不动手）。

- 仓库：github.com/1535666021/chongdianzhuang-v3
- 访问姿势：GitHub Contents API，令牌=甲方签发 PAT（mask：ghp_…iFxc）
- 基线：main@2694efb8d4（开工前 GET ref 复核）
- 分支：task/2027-01-02-P0-347-company-order-parse-fix

## 问题（甲方 2027-01-02 08:31 真机截图实证四连）

苏宁长城单位单导入后（脱敏样例见附录）：
1. **姓名被截断**："安庆中洲汽车运输有限公司"→ 显示"安庆中洲"——P0279_NAME_RE `/^[一-龥]{2,4}$/`（parser-engines.ts:804 硬校验）把公司名截成 4 字强行通过（个人名字校验用在单位单上）
2. **地址整尾全吞**："安徽省安庆市迎江区安庆市迎江区任店新村 长城魏牌 WEY20261230002115993INS 微信：139… 安装联系人：邵靖峰 139… 订单权益到期时间：2028-12-21"全部进地址字段（重复"迎江区"未去重、权益号/微信/联系人未剔除）→ 掉进"地址待整理"分组
3. **权益到期被当预约时间**："订单权益到期时间：2028-12-21"→ 预约安装时间=2028-12-21，列表显示"还剩719天"排在已预约页——**严重业务错误**（该单预约应空）
4. **安装联系人丢失**：邵靖峰+139 电话无字段可去（个人单姓名校验下被弃）

## 施工前必读实证（先查图后动手）

1. parser-engines.ts：p0286SplitByFeature（765-800）/p0286CleanName（747）/p0286DedupAddress（751——相邻重复单元合并，现仅 P0286 路径存活）/isPollutionToken（302）/cleanCompactAddress（307）/tryTabColumnParse（802 起，P0279_NAME_RE 硬校验:804）；parser-core.ts：APPOINTMENT_EXCLUDE_KEYS（含'权益到期时间'——仅键值块路径生效，流式路径无此防）/extractExpectTime。
2. 分发决策树（parser-engines.ts:21-41 注释块）：本单 P0286 被毙→compact 无"是/否"锚→万联非 D 开头→落地结果错乱。修在**引擎层单点收口**，禁散弹。
3. 回归样本：src/lib/parserRegressionSamples.ts（既有样例全绿=红线）。

## 实现要求

A. **单位单通道（p0286CleanName 前置判定或等价单点）**：姓名段（onM[2]）含「公司/有限公司」→ 整段为客户名，**跳过 P0279_NAME_RE 与 {2,12} 双校验**；tryTabColumnParse 的 c1 校验同步放行单位单（判定函数单点 export 复用）。
B. **联系人提取**：rawText/remark 匹配 `安装联系人[：:]\s*([\u4e00-\u9fa5]{2,4})\s*(1[3-9]\d{9})` → Order 新增**可选字段** contactName/contactPhone（旧单无此字段=null，向后兼容，禁改既有单数据）；订单卡姓名行下方显示「联系人：邵靖峰 139…」（仅单位单有值时）。
C. **地址统一去重+剔除**：所有地址写入口（P0286/compact/万联/兜底修正）统一过 p0286DedupAddress 同款逻辑（函数已存在，禁复制第二份——把 compact 等的原去重替换/挂调，实证后定）；isPollutionToken 增补 `WEY\d{15,}[A-Z]*`（WEY 前缀权益号剔除入 rawRemark）；`微信[:：]?\s*1\d{10}` 与权益到期段整体从地址链剥离（进 rawRemark 留痕）。
D. **权益日期防误收**：extractExpectTime 入口（或调用前）先把 `订单权益到期时间[：:]?\s*\d{4}-\d{2}-\d{2}` 从待解析文本剥除（留 rawRemark）；APPOINTMENT_EXCLUDE_KEYS 增补「订单权益到期时间」供 KV 路径同防——**两路径都要防，禁只修一边**。
E. releaseNotes.ts 头部+1 条。

## 验收标准（脱敏假数据，附录样例必须原样进回归样本）

1. 附录样例导入：customerName=完整公司名（不截断）+ 卡片显示联系人；address=安徽省安庆市迎江区任店新村（无重复/无权益号/无微信/无联系人）；appointmentDate=''（不进已预约）；权益号/微信/权益到期在 rawRemark 可查看原始记录；电话=登记 189… 且联系人 139… 可见。
2. 既有回归样本全绿（parserRegressionSamples 零回归）；个人单（2-4 字姓名）行为与现状逐点一致。
3. npm run build 绿+tsc 0；delivery.md 落 specs/2027-01-02-P0-347-company-order-parse-fix/ 含四误差修复前后对照表。

## 附录：脱敏回归样例（真实订单信息禁入仓，本样例已全面脱敏）

```
9221909961 安庆测试汽车运输有限公司 18900000000 安徽省安庆市迎江区安庆市迎江区任店新村 长城魏牌 WEY20261230000000000INS 微信：13900000000 安装联系人：测试联系人13900000000 订单权益到期时间：2028-12-21
```
（预期：姓名=安庆测试汽车运输有限公司；联系人=测试联系人 13900000000；地址=安徽省安庆市迎江区任店新村；预约空；电话=18900000000）

## 增补（甲方 01-02 08:34 令）：存量订单自动回溯修复——本单强制件，缺一不交

修解析器的同时**必须带存量自动修复**：甲方已导入的错误单（姓名截断/地址全吞/权益日期误收/联系人缺失）在 APP 启动时自动重跑修好，**不许甲方手工逐单改**。

### 实现要求
F. 新迁移模块（src/shared/storage/parseFixMigrateV1.ts 或既有迁移同目录）：APP 启动时执行一次（幂等）：
   1. **命中判定**（任一即重解析）：rawText 含「公司/有限公司」且 customerName≠完整公司名（截断形态）；或 address 含 /WEY\d{6,}/ 或存在相邻重复单元（p0286DedupAddress 同款检测）；或 appointmentDate 非空且 rawText 含「订单权益到期时间」且 appointmentDate==该权益日期；
   2. **修复动作**：用修复后的解析器**重解析 rawText**（复用本单 A-D 修好后的解析层，禁写第二份解析逻辑）→ sanity 守卫（结果有电话+有地址才写）→ updateOrder 覆盖 customerName/address/contactName/contactPhone/appointmentDate（误收的清空）/rawRemark；
   3. **安全**：跑前 `backupLocalData()`（既有工具，禁新写备份）；幂等标记 `order._parseFixV1 = 1`（可选字段，向后兼容），已标记跳过；sanity 不过的单跳过并计数，**禁半修复**（只改一半字段）；
   4. **零触碰**：个人单（rawText 不含公司词且地址干净）一行不动；迁移统计（修复 N 单/跳过 M 单）写 delivery 并 console.log 留痕。
G. 启动挂载点：App.tsx mount 链（与既有迁移/init 同位，禁新起副作用层）。

### 验收增补（与主体验收合并交付）
6. 造 3 条模拟四误差的脏单（附录样例+两条变体：仅地址脏/仅权益日期误收）→ 启动迁移 → 断言：公司名补全/地址去重干净/联系人回填/appointmentDate 清空；**再跑一遍零变化（幂等）**；同批个人单字段逐一比对零变化。
7. 真机验收条款：甲方本机真实脏单（单位单+权益日期误收那单）启动 APP 后自动修好，甲方截图确认=销号条件之一。

## 红线

- 真实订单/客户数据禁入仓/测试/文书（甲方截图仅监理口头引用）；数字字段照抄，禁 OCR。
- Order 加字段=可选扩展，禁改既有单数据格式；解析层单点收口禁散弹。
- 禁 force push main；部署归核验窗；与 P0-344/345/346 并行期 commit 前 GET ref 核 HEAD。

监理窗口 · 签发完毕@01-02 08:35