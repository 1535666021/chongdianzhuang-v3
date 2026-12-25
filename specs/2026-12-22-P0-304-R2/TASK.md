# 《施工队 · 任务书》P0-304-R2：比亚迪均胜真机根治 + 首页默认按预约时间排序

首句：施工前先读 MEMORY.md / RULES.md / PLAYBOOK.md 三件套与 WINDOW-SYNC 当前任务面板整行。

## 背景（监理扫仓全链实证，2026-12-22 21:30）
P0-304-R1 交付的「比亚迪默认均胜」在真机零生效，甲方两次实证：①存量十几单满屏「缺 平台」；②删光订单重走自动识别模块重导，仍全缺平台。监理全链读码锁定根因——**不是 304-R1 代码缺陷，是导入链前一环的历史预处理把修复双双短路**：

- 元凶：`src/features/batchParser/hooks/useBatchParser.ts` 的 `parse()` 内、`parsedItemsToOrders` 之前对解析产物预循环：
  `if (!item.platformName) item.platformName = '其他'`
- 短路链（每环均已实读实证）：
  1. 比亚迪单解析不出平台 → platformName=''；
  2. 预处理抢先把空值填 '其他'；
  3. `src/lib/parser.ts:77` `platformName: it.platformName || (it.brandName === '比亚迪' ? '均胜' : '')`——'其他' truthy，均胜默认**永不触发**；
  4. 卡片槽位判定 `isSlotFilled` 视 '其他' 为缺槽（P0-210 G5，`src/features/order/components/OrderCardTags.tsx` tagSlotStates）→ 显示「缺 平台」；
  5. 存量回填 `src/shared/dataFix/backfillBydJunsheng.ts` 跳过条件「platformName 非空即跳过」→ '其他' 也跳过，**回填链同废**。

## 干什么（3 条，一把施工完）
### 件1：导入预处理改比亚迪感知（根治新单）
文件：`src/features/batchParser/hooks/useBatchParser.ts`（parse() 内 result.items.forEach 段）
- 现：`if (!item.platformName) item.platformName = '其他'`
- 改：空平台时先看品牌——`item.brandName === '比亚迪'` → '均胜'，其余 → '其他'（保持原行为）。
- 口径与 parser.ts:77 完全一致：识别值优先、缺省均胜、甲方可手动改（平台胶囊点击编辑=现成功能，OrderCardTags PlatformTag onClick→onEditPlatform，本单不动）。

### 件2：存量回填放宽（根治存量）
文件：`src/shared/dataFix/backfillBydJunsheng.ts`（planBydPlatformBackfill 跳过条件）
- 现：`if ((order.platformName || '').trim()) continue`（'其他' 被跳过）
- 改：platformName 为空 **或 '其他'** 的比亚迪单均纳入回填；重解析 rawText 取识别值，识别不出填 '均胜'。
- 幂等铁律不动：二次启动零写入；已有真平台值（京东/挚达等）单仍跳过，识别值优先原则不变。

### 件3：首页默认排序改「按预约时间」
文件：`src/features/order/pages/OrderList.tsx` 两处默认值（当前 sortBy 三元第 53 行附近 + initialSortBy 第 276 行附近）：首页（全部/待办 Tab）默认从 'businessTime' desc 改为 'appointmentDate' asc。
- 排序完整口径已实现（P0-277-R1，`src/features/order/hooks/useOrderList.ts` sortOrders appointmentDate 分支）：**今天最顶→未来按预约时间升序（越靠后越往下）→过去沉底→无预约最尾**；同时段上午<中午<下午<晚上；区间单次级在后。该分支写死升序语义，方向按钮对其无效——asc 方向下行为完全一致。
- 保留：下拉切换其他维度自由（业务时间/创建时间/完工时间/姓名均留）；已完成页默认 completeDate、已预约页默认 appointmentDate 零触碰；分组结构（时间组/地址待整理组）不变，排序在组内生效。

## 影响半径（监理已全仓 grep 实证，施工照此走查逐输出位）
件1/件2 使比亚迪单 platformName 从 '其他'/'' → '均胜'（或识别值），全部消费点核查结论：
1. 卡片平台槽：'均胜' isSlotFilled=true → 显示均胜胶囊 ✓
2. `src/constants/platforms.ts:5` 已录 '均胜' 标签映射 ✓
3. `addKnownPlatform` 会把均胜计入已知平台（平台筛选下拉里出现均胜——合理新项）✓
4. 费用：`src/shared/utils/orderCalc.ts` 扣点按 platformFee 存值+吉利免扣，不按平台名算 → 均胜不触发任何费用变化 ✓
5. 公司归属：`src/shared/utils/company.ts` resolveCompany 平台规则只认京东/速家，其余→本杨；回填不动 order.company 显式字段 → 归属不变（真机截图这些单=本杨，前后一致）✓
6. 挚达电商/五菱价表（addonPrice_zhida_*）：品牌键非比亚迪 → 不触发 ✓
7. 统计/导出：PlatformBreakdown、exportExcel 平台列出现均胜（合理新值）✓
8. 回归：`src/lib/parserRegressionSamples.ts` 如对比亚迪无平台样例有期望，按"识别值优先缺省均胜"核对，旧样例禁删禁改期望（若现有期望='其他'且为比亚迪样例，属本单口径内更新，须在 delivery 逐条说明）。

## 红线
补桩一概不管；米数一概不管；不碰已完成页/已预约页默认排序；不碰统计/对账/导出口径；真实订单数据禁入文书（脱敏样例）；单轮交付三件套缺一=未交付。

## 验收（脱敏样例，逐条对应）
- 样例A（比亚迪无平台词脱敏文本）走自动识别导入 → 新单 platformName='均胜'，卡片显示均胜胶囊非「缺 平台」；
- 样例B（比亚迪含平台词如京东脱敏）→ platformName='京东'（识别值优先）；
- 样例C（存量模拟：比亚迪单 platformName='其他'）启动一次 → 回填为均胜/识别值；二次启动零写入（幂等实证：updated=0）；
- 样例D（已有平台值='挚达'的比亚迪单）→ 回填跳过不动；
- 样例E（首页排序脱敏集：今天/明天/未来/过去/无预约各一单）→ 今天最顶→未来升序→过去沉底→无预约最尾，asc/desc 方向按钮对预约维度无效；
- 其他维度下拉切换正常；已完成/已预约页默认不变；
- build 三连过；tsc 0 错。

## 交付
- 分支：task/2026-12-22-P0-304-R2-byd-default-home-sort（基于 main 最新建，禁 force push）
- 三件套：分支 push + `specs/2026-12-22-P0-304-R2/delivery.md`（末尾附举证清单：文件:行/命令/输出摘要）+ WINDOW-SYNC 翻牌「已交付@SHA 待验」

## 基线
main @1d1e873（发书时 21:36 对拍；线上 v269a764）

## 记录
- 2026-12-22 监理签发（甲方 21:32 令"出书"；根因系监理全链读码实证，甲方删单重导配合锁定）。
