# 《施工队 · 任务书》P0-315：期望时间提取误抓功率值（X.YKW 当预约日期）修复

首句：施工队接单后第一步：依次读取 .monkeycode/MEMORY.md、.monkeycode/RULES.md、.monkeycode/PLAYBOOK.md（三读，缺一不动手），并读本窗口交接纪律记忆（施工窗读'施工队固定动作清单'节），确认 .monkeycode/WINDOW-SYNC.md 顶部当前任务面板自己名下行后再动手。

## 背景（2026-12-24 20:26 甲方实证，全链已定位）
甲方真机单「3.5KW充电桩（五菱）」导入后卡片显示"预约安装时间 3.5"+过期 294 天。根因链（监理逐环实证）：
1. parser-engines.ts L272-280 extractExpectTime 的第一命中正则 `/\d{1,2}\.\d{1,2}(?:\s*[-~]\s*\d{1,2}\.\d{1,2})?/`（L273）**无上下文排除**，命中功率"3.5"（3.5KW）；
2. 三处写点（L354/L822/L856）把该值落 appointmentDate 并标 appointmentDateSource='expect'（P0-304 机制）；
3. repository.ts L179-198 resolveCountdownDate 对 M.D 简写按本年推算（3.5→今年3月5日）→ 倒计时过期 294 天。
导入路径本身不写预约（P0-229-R1，parser-core.ts:304 已停全文日期扫描），唯期望时间窗（P0-304）仍在写——本单即该路径。

## 干什么
1. **修 extractExpectTime 第一正则（L273）加功率上下文排除**：命中值后若紧跟功率单位（KW/kW/K/千瓦/W/瓦，大小写不敏感）即拒绝该命中，继续找下一个合法命中（不得直接 return 空——一单可能同时有功率和真日期；实现可用负向前瞻或循环跳过）。脱敏复现样例（禁真实数据入仓）：
   `D2026FAKE0001WL	测试客户	13800000000	安徽省安庆市迎江区测试小区	FAKEVIN000	3.5KW充电桩（五菱）	地面 壁挂 电表已安装 挚达五菱`
   期望：导入后 appointmentDate 为空（不被 3.5 污染）。
2. **回归三保**：① 真区间仍提炼——样例含"12.25-12.26"→ appointmentDate='12.25-12.26' 原样保留；② m2（权益到期时间：2026-12-30）与 m3（N周左右）路径零改动；③ X月X日归一路径（L847 一带）零触碰。
3. **存量清洗（同书带）**：扫描库内 appointmentDateSource==='expect' 且值匹配 `^\d{1,2}\.\d{1,2}$` 且该单 rawText 含「同值+KW/kW/千瓦」→ 清 appointmentDate（含区间 from/to 同源值一并清，rawRemark 留痕不动），delivery 报清洗条数。禁清非 expect 来源的预约（用户手约的哪怕是过去日期也不许动）。

## 验收
- 脱敏复现样例导入：卡片无"预约安装时间 3.5"、无过期徽章；
- 三回归样例全过（区间/权益到期/周数）；功率写法变体（7.5KW/3.5千瓦/3.5kW）均不再污染；
- 存量清洗脚本 dry-run 列出命中清单，执行后 expect 功率假预约清零，手约单零误伤；
- build 三连过（node build-check.cjs && tsc --noEmit && vite build && node build-check.cjs --check-dist）。

## 红线
禁动预约框写入口/倒计时口径/地址清洗白名单（COMPACT_NON_ADDRESS_TOKEN L269 勿扩勿缩）；真实订单数据禁入；src 目录锁定；交付后不动 main、不合并、禁部署。

## 交付
分支 task/2026-12-24-P0-315-expect-time-power-guard + specs/2026-12-24-P0-315-expect-time-power-guard/delivery.md（附复现/回归/清洗实证）+ 面板行改「已交付待验」（直达 main 翻牌，仅此文件豁免 task 分支规则）。

**自由接单（甲方 19:47 令）**：不指派固定窗口，任一施工队可接；接单把自家队名标到面板行「现在该谁」列。

## 基线
main @01531b1ba5（开工前再拉最新确认）

监理窗口 · 签发完毕
