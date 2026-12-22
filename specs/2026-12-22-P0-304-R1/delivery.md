# P0-304-R1 · delivery（真机验收修复：倒计时/污染剔除/均胜默认/长单号兼容/隔离区出区）

基线：main@f388a4ed（开工拉取）；分支：task/2026-12-22-P0-304-R1-fixes（基于交付时最新 main）
实证日期：2026-12-22 20:29

## 干了什么（对应任务书 5 条）

1. **倒计时"还剩NaN天"根治**：`src/features/appointment/repository.ts` 新增 `resolveCountdownDate()`——M.D / M.D-M.D 月.日格式按本年推算（区间取止日，日期合法性校验），标准格式走 Date.parse；解析不出返回 null 不显示（原文行本显原值），禁显 NaN。`getAppointmentCountdown` 仅改两行，只增不改。
2. **王小红单地址尾巴剔除**：`src/lib/parser-engines.ts cleanCompactAddress` 增量剔除——功率尾巴（"7KW"）+ 渠道品牌词尾巴（"日产"，BRAND_WORDS 词表单 token 匹配），被剔 token 进 rawRemark 留痕。CGN/等桩为 P0-304 既有剔除，未动。
3. **比亚迪=均胜默认**：解析侧 `src/lib/parser.ts parsedItemsToOrders`——brandName=比亚迪且解析识别不出平台时 platformName 默认「均胜」（Order 入库层，甲方可手动改）；存量回填新增 `src/shared/dataFix/backfillBydJunsheng.ts`——brandName=比亚迪且 platformName 空→重解析 rawText：识别出平台值填识别值，无则填均胜；已有平台值不覆盖；幂等零写入二跑。App.tsx setTimeout 链挂 phase（无 KEY，每次启动幂等扫）。
4. **长单号兼容**：
   - `ORDER_NO_PREFIX_RE` 增 `BYDAH\d`（R2-B 单号保护，防字母长单号入 VIN/备注单号口）；
   - compact 身份行单号口增 `BYDAH[A-Z0-9]{15,}`；姓名段 `[一-龥]{2,4}`→`{1,4}`（章单单字名根因：原正则不认单字名→身份行失败→流式错抓"迎江区"当地名入名）；
   - 流式行内单号口（P0-212 segRe）+ 整行单号口 + p0286 单号口均增 BYDAH 口径。
5. **隔离区自动出区**：新增 `src/shared/dataFix/backfillAddressRelease.ts`——addressIsolate 单重跑 `parseBlock(rawText)`，新结果过 sanity（无标记+地址非空）→ 清 addressIsolate 回正常区 + 保守修正（orderNo 原空才补；姓名原空或命中地名后缀才补；地址原空或整段不可读才替换），已人工整理字段一律不碰；幂等。App.tsx 挂 phase。

## 未碰（红线自检）
- 补桩/米数零改动；P0-302 排序/P0-137 实际安装日期/统计/对账/导出零触碰；
- P0-305 对拍闸/新轨（parserNormalize/parseDiff/track2）零触碰（parser.ts 90-91 行原样）；
- sw.js 零触碰；P0-249 白名单口径零改动（仅 cleanCompactAddress 增量两行）；
- 旧回归样例零删零改期望（仅追加 5 条新样例）。

## 自查实证清单（核验窗按此抽查）

| # | 验收项 | 证据 |
|---|---|---|
| 1 | 任务书5条全部落地 | 载荷 8 文件 diff -rq 对最新 main：仅 parser-engines/parser/repository/App/releaseNotes/regressionSamples 6 改 + backfillBydJunsheng/backfillAddressRelease 2 新增，其余 0 差异 |
| 2 | 倒计时 M.D 区间 | prove 脚本 A1-A5 PASS：12.25-12.26→"还剩4天"；12.25-12.28→止日12.28"还剩6天"；"垃圾串"→null 不显 NaN；标准格式"2026-12-25"→"还剩3天"不回归 |
| 3 | 王小红同款 | prove B1-B5 PASS：地址="安徽省安庆市怀宁县高河镇四季阳光20号楼105室"，无 CGN/等桩/日产/7KW，单号姓名齐，不过 sanity |
| 4 | 章单同款 | prove C1-C4 PASS：orderNo=1290854245297909760、customerName="章"（不再错抓"迎江区"）、地址含"迎江区一号公园一栋"、无隔离标记 |
| 5 | 方兴春同款 | prove D1-D5 PASS：orderNo=BYDAH109WCD20261214152356507146、姓名地址齐、长单号不被截 VIN、无隔离标记 |
| 6 | 比亚迪默认均胜 | prove E1/E1b/E2 PASS：orders 入库层 platformName=均胜；识别出"挚达"时不覆盖；回归样例"比亚迪默认均胜"PASS（样例 E 走 orders 层对拍） |
| 7 | 全量回归对拍 | 25 样例跑通 23 PASS；2 FAIL（P0-141 均胜KV / P0-227 奇瑞公告，appointmentDate 期望空串实出权益到期日）经基线对照实证：开工基线 f388a4ed 同脚本同款 FAIL=历史遗留（verify.sh 只 diff 样例文件不跑解析故未现形），非本单引入；按铁律旧样例禁改期望，权益到期提炼系 P0-304 已销号口径，红线不碰 |
| 8 | build 三连 | npm run build rc=0：前置 build-check PASS → tsc --noEmit 0 错 → vite build 1829 模块 → 后置 build-check PASS |
| 9 | 载荷==任务书范围 | 任务书文件清单：parser-engines（主战场）✓ OrderCard 未改（倒计时逻辑在 appointment/repository.ts，OrderCard 无需动）✓ order store 未改（回填走 dataFix 两件+App.tsx 挂链，store 本体零触碰）✓ |
| 10 | 存量回填幂等 | backfillBydJunsheng/backfillAddressRelease 均幂等筛选（二跑零写入），无 MIGRATION_KEY 每次启动可重跑；设置页手动入口照 backfillBrand 惯例预留 |

## 载荷文件清单（8）
- src/lib/parser-engines.ts（6 处增量：ORDER_NO_PREFIX_RE/cleanCompactAddress/compact 身份行/流式行内单号口/流式整行单号口/p0286 单号口）
- src/lib/parser.ts（parsedItemsToOrders 比亚迪默认均胜 1 行）
- src/features/appointment/repository.ts（resolveCountdownDate 新增 + getAppointmentCountdown 两行）
- src/App.tsx（import×2 + setTimeout phase×2）
- src/constants/releaseNotes.ts（头部 1 行）
- src/lib/parserRegressionSamples.ts（追加样例 A-E 共 5 条）
- src/shared/dataFix/backfillBydJunsheng.ts（新增）
- src/shared/dataFix/backfillAddressRelease.ts（新增）

## 更新说明
P0-304-R1：真机验收修复——倒计时兼容12.25-12.26月.日格式不再NaN/地址尾巴剔工单号等桩品牌功率词/比亚迪默认均胜平台+存量回填/BYDAH长单号+单字人名兼容隔离区自动出区
