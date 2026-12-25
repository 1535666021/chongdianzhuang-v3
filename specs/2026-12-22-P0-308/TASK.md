# 《施工队 · 任务书》P0-308：业务不变量断言（构建时拦截深链坑）

首句：施工前先读 MEMORY.md / RULES.md / PLAYBOOK.md 三件套与 WINDOW-SYNC 当前任务面板整行。

## 背景（2026-12-22 22:08 甲方裁"我听你的"+监理提议②）
304-R2 根因教训：比亚迪默认被 useBatchParser 预处理 `!platformName→'其他'` 短路，**代码三证全绿仍带病上线 12 天**——此类"结构性短路"人工核验不可见。甲方批：建业务不变量断言，把这类坑从"运行时炸"变"构建时拦"。

## 约束与排队纪律（先于一切）
- **P0-304-R2 已交付待验（@22:07 分支@788e3faae505），本单在其复验绿前禁写码**；两分支并行不冲突（本单禁碰 useBatchParser.ts/backfillBydJunsheng.ts），交付排序在 304-R2 之后。
- 本单纯新增：优先复用已装 devDependencies，**禁装新测试框架**；脱敏样例驱动，零接触真实订单数据。

## 干什么
1. 新增 `src/shared/utils/orderInvariants.ts`：不变量清单=名称+检查函数（纯函数，输入脱敏样例订单/解析输出，返回 {{violated: string[]}}），逐条附 P0 溯源注释。
   - I1 导入断言：比亚迪无平台词脱敏文本 → parseOrderTextDetailed→parsedItemsToOrders 后 platformName='均胜'（**须走与 useBatchParser 相同的预处理序**——这是本单核心：断言必须覆盖导入全链含预处理，否则重蹈三证只验本环）；
   - I2 识别值优先：比亚迪+含"京东"脱敏文本 → platformName='京东'；
   - I3 金额出口：完工样例订单走 orderCalc 全出口（安装费/扣点/利润/漏保）不得 NaN/Infinity；
   - I4 排序断言：今日/未来/过去/无预约四脱敏单 appointmentDate 排序=今日最顶/升序/沉底/最尾（P0-277-R1 口径）；
   - I5 卡片槽位：platformName='均胜' 样例 tagSlotStates().platform=true（'其他' 样例=false）。
2. 新增 `scripts/check-invariants.mjs`：跑上述清单，violated 非空→exit 1 打印违规明细；通过打印 `invariants: N/N pass`。
3. 挂构建：package.json build 串在 build-check 后/tsc 后（姿势自选最简，保持 build 三连语义：build-check→tsc→invariants→vite→build-check）。
4. 每个回归脱敏样例同步追加 lib/parserRegressionSamples.ts（旧样例禁删禁改期望）。

## 增补（2026-12-22 22:36 甲方令"你来补"——外部预置坑吸收，监理补两条断言）

### 件4（增补）：外部预置坑断言（来源 PITFALLS 第九节）
- **P1 缓存配额降级断言**：模拟 caches.open/put 抛 QuotaExceeded（mock），SW 缓存层不得静默崩——catch 后降级不缓存+console 告警（纯函数级 mock，不需真 SW 环境）；
- **P2 存储写入 try/catch 面断言**：localStorage.setItem 抛错场景（隐私模式 mock），启动链 runStartupMaintenance 各 phase 不得中断（现有逐 phase try/catch 覆盖断言：任一 phase 存储抛错→该 phase 跳过+后续照跑）。
- 两条挂进 orderInvariants.ts 清单（I6/I7），check-invariants 同步扩。

## 红线
不碰 304-R2 载荷两文件；不碰 src 其他既有逻辑（纯增量）；真实订单数据禁入；单轮交付三件套缺一=未交付。

## 验收（逐条对应+举证清单）
- 故意临时改 I1 断言期望为错值→构建必须红（exit 1）→恢复→绿（实证拦截力）；
- 故意将比亚迪默认从预处理路径绕过→至少 I1 红（实证覆盖全链）；
- invariants 5/5 pass；build 三连过；tsc 0 错；diff=纯新增两文件+package.json 一行+样例追加。

## 交付
分支 task/2026-12-22-P0-308-business-invariants（基于 main 最新建）+ `specs/2026-12-22-P0-308/delivery.md`（附举证清单）+ 翻牌。

## 基线
main @ed11900（发书时 22:10 对拍；304-R2 已交付待验@788e3faae505）

## 记录
2026-12-22 监理签发（甲方 22:08"我听你的"授权监理提议②；①真机走查/③当日清零/④返工率=纪律文书由监理直落）。
