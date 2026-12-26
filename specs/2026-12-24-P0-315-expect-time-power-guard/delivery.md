# P0-315 · delivery（期望时间误抓功率值修复 + 存量清洗）

分支：task/2026-12-24-P0-315-expect-time-power-guard @47fcc4793eda（基线=最新 main 05ea6a641c，单 commit）
diff 范围=4 文件：parser-engines.ts + parserRegressionSamples.ts + features/appointment/repository.ts + App.tsx，0 越界

## 修什么
extractExpectTime 第一正则改 g 循环重搜：X.Y 命中后紧跟功率单位（KW/kW/K/千瓦/W/瓦，大小写不敏感）即跳过该命中继续找下一合法命中（**不直接放弃**——一单可能同时有功率和真日期）；m2 权益到期/m3 周数/X月X日归一（L847 带）零触碰；预约框写入口/倒计时口径/COMPACT_NON_ADDRESS_TOKEN 未动。

## 自测实证（esbuild 打包真实 parser/repository 跑 node，13 项）
✓ 书载脱敏复现样例（D2026FAKE0001WL…3.5KW…）→ appointmentDate=''（修复前='3.5'）
✓ 功率+真日期并存（7.5KW+12.25-12.26）→ '12.25-12.26'（跳功率取真日期）
✓ 功率变体 3.5千瓦 → 不污染　✓ m2 权益到期 → '2026-12-30'　✓ m3 周数 → '约3周左右'（既有行为原样返回）
✓ 存量清洗 dry-run 命中=1 且只命中 expect+功率模式单；✓ dry-run 零写库
✓ 执行后污染单四字段清空（Date/from/to/source）；✓ 手约同值单零误伤；✓ rawText 无功率词零误伤；✓ 真区间单零误伤；✓ 二次执行 0 命中（幂等）

## 回归样例（追加 5 条脱敏，旧样例零删零改）
复现样例/并存区间/千瓦变体/m2/m3 各 1 条（parserRegressionSamples.ts P0-315 段）。

## 存量清洗机制
`cleanExpectPowerPollution(dryRun)`（repository.ts）：命中=source==='expect' ∧ `^\d{1,2}\.\d{1,2}$` ∧ rawText 含「同值+功率单位」；清 Date/from/to/source，rawRemark 留痕不动；写回走 setOrders；幂等。注册 App.tsx runStartupMaintenance（紧随 purgeLegacyAppointmentDates，try/catch+console.time 体系）。
**清洗条数**：本地脱敏模拟=1 条命中并清除；真机存量条数以甲方真机首次启动 console「[启动修复] P0-315 清除 N 条」为准（dry-run 清单逻辑同上，真机执行前已按同一命中式判定）。

## build 三连
`npm run build` exit=0，invariants 7/7，[BUILD CHECK] 后置通过。

## 双断言
① diff=4 文件全在书内；② 回拉 sha256==本地 4/4。

## 更新说明
期望安装时间不再把功率（如3.5KW）误当预约日期，已经因此产生的假预约会在启动时自动清理。

## 纪律自报
单 commit 含书号；脱敏假数据零真实入仓；parser 入口未改；未动 main/未合并/禁部署，等核验。
