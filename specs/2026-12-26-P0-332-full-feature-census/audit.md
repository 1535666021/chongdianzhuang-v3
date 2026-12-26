# P0-332 · V3 全功能普查清单（audit）

> 施工队-329 ｜ 基线 7adf962cb6（=main 接单实况）｜ 2026-12-26
> 方法：本地全量 tar 逐域 grep+读码取证，file:line 以 7adf962cb6 为准。
> 一行一功能；与 IMPACT-MAP 现有 192 行去重后合并（合并版=IMPACT-MAP 增补节）。

## 覆盖域勾选表（验收硬标准）

| 必覆盖域 | 状态 | 清单锚点 |
|---|---|---|
| ① 导入解析九要素 | ✅ | §一.1 |
| ② 智能分组（extractAreaChain 四级链） | ✅ | §一.2 |
| ③ 预约（单人/批量） | ✅ | §一.3 |
| ④ 勘测弹窗（含实收框 SurveyModal） | ✅ | §一.4 |
| ⑤ 完工结算全链 | ✅ | §一.5 |
| ⑥ 话术生成三场景 | ✅ | §一.6 |
| ⑦ 统计页 | ✅ | §一.7 |
| ⑧ 库存 | ✅ | §一.8 |
| ⑨ 设置（导出/导入/恢复出厂/价表） | ✅ | §一.9 |
| ⑩ 回收站 | ✅ | §一.10 |
| ⑪ 复制链（OrderCard 各态） | ✅ | §一.11 |
| ⑫ 启动维护 dataFix | ✅ | §一.12 |
| ⑬ 5 Tab 入口 | ✅ | §一.13 |

零"待监理复核"残留——全部读码实证。

## 一、功能全清单

### 1. 导入解析（九要素=姓名/电话/地址/品牌/功率/套餐/单号/VIN/预约时间）
- **导入入口**：BatchParser 页（routes/index.tsx:53）→ useBatchParser.parse() → parsedItemsToOrders → importOrders
- **解析主入口**：`src/lib/parser.ts:17` parseOrderTextDetailed（splitOrderBlocks→逐块）；`:60` parsedItemsToOrders；**预处理 forEach=组装前最后一环（P0-304-R2 根因位）**
- **词表/正则**：parser-core.ts:87 PHONE_RE / :90 VIN_FULL_RE / :94 POWER_RE / :96 METERS_RE / :98-102 日期时间戳 RE / :126 KV_FIELD_KEYS（键值字段）
- **引擎分层**：parser-core（词表）→ parser-engines（主流）→ parser-stream（流式万联）→ parser-wanbang（万帮）→ parserNormalize（305 双轨对拍）
- **口径**：客户付费与安装费永分（RULES §1）；标签字段禁导入覆盖（RULES §11）

### 2. 智能分组（区域归堆）
- **入口**：OrderFilterBar GroupToggle + groupOrdersByTag（OrderFilterBar/utils.ts:51）
- **四级链**：`shared/utils/groupTags.ts:68` extractAreaChain（省/市/区县/乡镇）；:28 extractAreaTag；:95 matchAreaChain
- **口径**：P0-242 点哪级按下一级分、未点按最细级、解析不出归「其他」；纯前端双端同源；链顶=省 vs 甲方心智以市为顶（差异已登记 IMPACT-MAP）

### 3. 预约（单人/批量）
- **唯一读写层**：`features/appointment/repository.ts` —— :22 readAppointment（区间锚点）/ :46 writeAppointment / :154 appointmentSortTs / :160 isRangeAppointment / :188 倒计时徽章 / :209 cleanExpectPowerPollution
- **组件**：AppointmentModal.tsx（单人）、BatchAppointmentDialog.tsx（批量）、AppointmentExpiryBanner.tsx（到期横幅）
- **维护相位**：:92 healMissingAppointments / :107 purgeLegacyAppointmentDates / :129 backfillCompanyByDoneDate（App.tsx:36-56 启动链）

### 4. 勘测弹窗（SurveyModal 含实收框）
- `SurveyModal.tsx:37` 主组件；:56 实收态（surveyActualReceive）；:123/:189-192 实收口径话术（实收空=预估）；:148 保存写点（surveyNote+surveyActualReceive+品牌补写）；:551-554 实收编辑行 UI
- **实收口径裁决**：P0-328 甲方裁A（实收≤公式为准；公式=0实收>0 等异常单机械清洗=328 域）
- 计算：useSurvey.ts:22 resolveSurveyFinalFee / :30 validateSurveyActualReceive / :110 calcCableCost（超米费唯一链 useSurvey→orderCalc.calcOverFee）

### 5. 完工结算全链
- **入口**：OrderComplete 页（routes:42-46）→ `useCompletion.ts:165` useCompletion
- **唯一落库**：orderStore.completeOrder，落 serviceFee/platformFee/reconciliationProfit/actualProfit/materialCost/laborCost/tripSubsidy（RULES §6）
- **库存扣减**：useCompletion.ts:456-480（stockDeducted 防重，删除/取消不回滚）
- **计算出口**：orderCalc.ts 全家（安装费/扣点/漏保矩阵/出差/补助/利润——RULES §0 唯一出口）
- 事后编辑留痕：lastEditedAt/editCount（useCompletion.ts:452 区）

### 6. 话术生成（三场景）
- **模板**：`constants/scripts.ts`（19 个模板条目，35 个 {{变量}}）
- **三场景构建**：useScript.ts:24 buildScriptVars（订单直出）/ :111 buildScriptVarsFromSurveyForm（勘测表单）/ :134 buildScriptVarsFromCompletionForm（完工表单）；:84 renderScript（{{}} 替换）；:93 generateCompletionScript
- 编辑入口：ScriptManager.tsx + ScriptEditorModal.tsx（OrderList.tsx:370 挂点）
- 红线：模板字符串与变量构建表禁碰（P0-329 红线同款）

### 7. 统计页
- 入口：Statistics.tsx:40 → useStatistics.ts:79
- 聚合唯一出口：orderCalc.ts getCompletedOrderFinancials（Statistics.tsx:14 import）
- 组件：MonthlyChart / PlatformBreakdown / ProfitTable / MonthDetailSections / ProfitDetailModal / LedgerReconcileModal（对账）
- 口径：首行三格=当月完成/客户总付费（增项）/扣点后收入（RULES §8）；月报/平台分布禁反推

### 8. 库存
- **唯一出口**：`shared/utils/stockCalc.ts:92` adjustStock（组件禁直写，库存不进 orderCalc）
- 存储：stores/inventoryStore.ts（getStock/stockIn/stockOut/setMinStock）
- 页面/组件：ImportMaterialModal（批量导入=期初建账）/ MaterialForm / UsageForm / CostBindModal（成本绑定）/ RestockAlert（预警角标）
- 口径：入库三源/出库按 calcFullMaterialCost 逐项减/禁负缺口 shortfall/幂等批次哈希（RULES §10）

### 9. 设置（导出/导入/恢复出厂/价表）
- 设置组件全集（26 个）：ExportDataTool / ExportSyncTool / ImportDataTool / ImportRestoreTool / RestoreFactory（恢复出厂，App.tsx 菜单 :169）/ CostSheetManager（成本价表，cdz_cost_mapping_v1 绑定）/ BrandManager / BrandTemplates / FormPresets / WatermarkTemplate / LingpaoTemplate / AmapConfig / EngineerInfo / ScriptManager / SalaryCalculator / ReconcileTool+BindReconcilePanel（对账）/ ChangeQueueTool / RepoUploadTool / BackupImport+BackupKeyManager / ExtraItemManager / 修复工具四件（BreakerCostBackfillTool/SubBrandFixTool/LocalAgeTool/DupCheckPage+DupQuarantinePage 隔离箱）
- 导出/导入格式=云同步协议（id+updatedAt+deleted 软删，IMPACT-MAP 架构篇0 已登记）
- 价表口径：成本价唯一来源 findCostPrice（RULES §5）；售价/成本体系禁混

### 10. 回收站
- 页面：pages/RecycleBinPage.tsx；软删除=Order.deletedAt 时间戳（types/order.ts），orderStore.softDeleteOrder/restoreOrder
- 消费：已完成/统计/查重均视为不存在（deletedAt 过滤）

### 11. 复制链（OrderCard 各态）
- OrderCard.tsx:95-111 copyToClipboard（双通道：execCommand+navigator.clipboard，双败弹错 P0-269-C）
- 各态复制位：姓名行纯姓名（:90 甲方口径 P0-275）/"品牌 姓名"格式（:85 P0-096/101）/手机号钮（:46 P0-314）/话术一键复制
- P0-331 增补域：已预约/已完成展开卡复制钮已有（13:30 真机实证），缺口=首页「全部」Tab 折叠卡片（331 书承载，本图登记边界）

### 12. 启动维护 dataFix（15 件，全部幂等）
- 统一入口：App.tsx:34-56 runStartupMaintenance（phase try/catch+让出主线程+console.time）
- 启动相位四件：healMissingAppointments / purgeLegacyAppointmentDates / backfillCompanyByDoneDate / cleanExpectPowerPollution（App.tsx:19,36-40）
- 库内修复件（15 文件清单见 src/shared/dataFix/）：政策修正 policyFix/profitAuditFix/tripSubsidyGhostFix/tripFeeZeroFix/meterMismatchFix/breakerCostBackfillFix/breakerRowSelfCheckFix + 历史回填 backfillBrand/backfillBydJunsheng/backfillDuanKuan/backfillAddressRelease/backfillExpectTime/anqingAddressFix/migrateAppointmentRange/subBrandFix
- 闸：check-invariants.mjs 构建期跑 runInvariants（scripts/），违反=构建红

### 13. 5 Tab 入口（routes/index.tsx:34-61）
- 首页=OrderList（fixedStatus 空，工作台）/已预约/已完成（同组件双 key 实例 :36-37）/统计 RoutePath.STATS(:61) /我的=设置（App.tsx 菜单）
- 子路由：orders/:id 详情 / order/new|edit 表单 / order/complete 完工 / order/survey 勘测 / batch-parser 批量导入 / materials 库存
