# P0-304-R2 · delivery（比亚迪均胜真机根治 + 首页默认按预约时间排序）

基线：task/2026-12-22-P0-304-R1-fixes@b87707972c（= main 最新 + R1 全部载荷；**基线选择理由**：件2 物理依赖 R1 的 src/shared/dataFix/backfillBydJunsheng.ts，main 上无此文件，R1 未合并；合并序 R1→R2 时本分支差异=纯 R2，干净合入）
实证日期：2026-12-22 22:07

## 干了什么（对应任务书 3 件）

1. **件1 导入预处理比亚迪感知**：`src/features/batchParser/hooks/useBatchParser.ts:87`——`if (!item.platformName) item.platformName = '其他'` 改为 `item.brandName === '比亚迪' ? '均胜' : '其他'`。断根因短路链第 2 环：比亚迪单解析不出平台 → 不再被抢先填'其他' → parser.ts:77 均胜默认生效（R1 载荷）→ 卡片平台槽 isSlotFilled=true 显均胜胶囊非「缺 平台」。口径与 parser.ts:77 完全一致：识别值优先、缺省均胜、甲方可手动改。
2. **件2 存量回填放宽**：`src/shared/dataFix/backfillBydJunsheng.ts planBydPlatformBackfill`——跳过条件由「platformName 非空即跳过」改为「非空且非'其他'才跳过」；'其他'=预处理历史遗留缺槽纳入回填：重解析 rawText 取识别值，识别不出填均胜。幂等铁律不动（二次启动零写入），真平台值（京东/挚达等）仍跳过。
3. **件3 首页默认排序**：`src/features/order/pages/OrderList.tsx` 两处——53 行 defaultFilter.sortBy 末支 'businessTime'→'appointmentDate'；54 行 sortOrder 改为仅首页全部/待办 'asc'（已完成/已预约保持 'desc' 零触碰）；276 行 initialSortBy 同步。排序语义=P0-277-R1 已实现的 appointmentDate 分支（今天最顶→未来升序→过去沉底→无预约最尾；同时段上午<中午<下午<晚上；区间单次级在后），方向按钮对该维度无效（写死升序）。

## 未碰（红线自检）
- 补桩/米数零改动；已完成页默认 completeDate/已预约页默认 appointmentDate+desc 零触碰（54 行三元显式保 desc）；
- 统计/对账/导出口径零触碰；useOrderList.ts sortOrders 逻辑零改动（只改 OrderList 默认值）；
- OrderFilterBar/useFilterState.ts 未动（sortOrder UI state 'desc' 系 P0-277 已预约页现状，不影响写死升序行为，不在书点名范围）；
- parserNormalize/parseDiff 对拍闸零触碰；sw.js 零触碰。

## 自查实证清单（核验窗按此抽查）

| # | 验收项 | 证据 |
|---|---|---|
| 1 | 载荷==任务书范围 | 分支 diff = 4 文件（useBatchParser/backfillBydJunsheng/OrderList/releaseNotes）+ delivery 新增；其余 0 差异 |
| 2 | 样例A 比亚迪无平台词导入 | prove2 件1：真源码文本提取 useBatchParser.ts:80-88 预处理段执行——platformName='均胜' PASS |
| 3 | 样例B 含京东识别值优先 | prove2 件1：platformName='京东' PASS |
| 4 | 件1 不回归对照 | 非比亚迪→'其他' PASS；比亚迪+挚达→'挚达'不覆盖 PASS |
| 5 | 样例C 存量'其他'回填 | prove2 件2 真函数 planBydPlatformBackfill：r2a('其他')/r2c('')纳入→均胜 PASS；模拟执行后二跑 0 条（幂等）PASS |
| 6 | 样例D 挚达跳过 | r2b('京东')不在回填计划 PASS |
| 7 | 样例E 五单排序 | prove2 件3 sortOrders 真函数：乱序输入→today,tomorrow,future,past,none PASS；asc/desc 两方向结果一致（写死升序实证）PASS |
| 8 | 件3 默认值两处 | OrderList.tsx 静态断言：53 行末支 appointmentDate、54 行仅首页 asc、276 行 initialSortBy 同步、已预约 desc 零触碰 全 PASS |
| 9 | 回归零恶化 | 25 条全量：23 PASS，2 FAIL（P0-141/P0-227 权益到期口径）与 R1 基线对照实证开工即存在（R1 delivery 已声明），零新增 |
| 10 | build 三连 | npm run build rc=0：前置 build-check PASS → tsc --noEmit 0 错 → vite build（1829 模块）→ 后置 build-check PASS |

## 载荷文件清单（4+1）
- src/features/batchParser/hooks/useBatchParser.ts（件1，1 行）
- src/shared/dataFix/backfillBydJunsheng.ts（件2，跳过条件 2 行）
- src/features/order/pages/OrderList.tsx（件3，三处默认值）
- src/constants/releaseNotes.ts（头部 1 行）
- specs/2026-12-22-P0-304-R2/delivery.md（本文件）

## 影响半径走查（照书 8 条逐位核查结论与监理一致）
均胜入 PLATFORM_MAP:5 ✓；卡片槽 isSlotFilled ✓；addKnownPlatform 下拉新项=合理 ✓；orderCalc 不按平台名计费零影响 ✓；company.ts 只认京东/速家归属不变 ✓；挚达/五菱价表品牌键非比亚迪不触发 ✓；统计/导出平台列出现均胜=合理新值 ✓。

## 更新说明
P0-304-R2：比亚迪均胜真机根治——导入预处理比亚迪感知（空平台+比亚迪→均胜）+存量回填纳入其他缺槽+首页默认按预约时间排序（今天最顶→未来升序→过去沉底→无预约最尾）
