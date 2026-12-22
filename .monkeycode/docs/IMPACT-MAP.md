# 影响半径地图（IMPACT-MAP · 监理立，2026-12-22 甲方令）

> 用途：甲方令"动一发而牵其身——每次修改先查本图，某一个接口/字段通到哪里要心里有数，禁靠猜"。
> 每单任务书的影响半径节从本图取数；新发现的消费点随时增补。全量 grep 于 main @1d1e873。

## 字段篇 1：platformName（平台，标签字段）+ platform（老轨遗留字段）
读写出口：
- 写-解析：lib/parser-engines.ts（词表行内匹配→platformCandidates）、parser.ts:77（组装默认：比亚迪→均胜）、lib/parser-stream.ts / parser-wanbang.ts（流式/万帮专用）
- 写-导入预处理：features/batchParser/hooks/useBatchParser.ts（parse() 内 forEach：**空平台先填'其他'再进组装——304-R2 已改比亚迪感知**）
- 写-回填：shared/dataFix/backfillBydJunsheng.ts（304-R1/304-R2）、policyFix/meterMismatchFix/tripFeeZeroFix/tripSubsidyGhostFix（修单器按单号找错单，平台值变化不触发误修）
- 读-展示：OrderCardTags.tsx（平台槽=platformName||platform，'其他'视为缺槽）、OrderCard.tsx、OrderFilterBar（筛选/TagCloud）、constants/platforms.ts（标签映射，均胜已录:5）
- 读-归属：shared/utils/company.ts（resolveCompany：京东→到每家/速家→未分/其余→本杨；不动 order.company 显式值）
- 读-费用：shared/utils/orderCalc.ts（扣点按 platformFee 存值+吉利免扣，**不按平台名算费率**）
- 读-价表：constants/addonPrice_zhida_ecommerce.ts / addonPrice_zhuling_wuling.ts（挚达电商/五菱品牌键，比亚迪不触发）
- 读-业务：restock.ts（补桩）、useCompletion/useSurvey/useScript/useOrderList（页内逻辑）、appointment/repository.ts
- 读-统计导出：PlatformBreakdown.tsx / ProfitDetailModal.tsx / ProfitTable.tsx / Statistics / exportExcel.ts / SalaryCalculator / CostDetail
- 老轨 platform 字段另 20+ 消费方（finance/statistics/legacyMapper 等）：platformName 优先、platform 回退；改平台相关逻辑两字段必须同时考虑。
- 关键教训（304-R2 根因）：**任何"默认值"注入点若在 parse→组装之间还有预处理，必须以预处理为唯一真相源核对全链**——parser.ts:77 的默认被 useBatchParser 预处理短路 12 天无人发现，因三证都只验了本环。

## 字段篇 2：排序维度（sortBy/sortOrder）
- 默认值：OrderList.tsx（Tab 三元：已完成→completeDate/已预约→appointmentDate/首页→businessTime→**304-R2 改 appointmentDate**）；Tab 切换重置（防残留）
- 比较器：useOrderList.ts sortOrders——completeDate 天级倒序+时刻（P0-302）；appointmentDate=P0-277-R1 写死升序语义（今天最顶/未来升序/过去沉底/无预约最尾/时段次序/区间次级），方向按钮对其无效；businessTime=预约>完工>创建混排
- 读出口：features/appointment/repository.ts readAppointment/appointmentSortTs（区间止日锚点）
- UI：SearchSortBar 下拉+方向按钮；SORT_OPTIONS 在 OrderFilterBar/utils.ts
- 改排序只动默认值=低风险；动比较器=全 Tab 影响，必须先还原甲方工作流。

## 接口篇（待补：parser 入口/importOrders/setOrders/runStartupMaintenance……随单增补）
