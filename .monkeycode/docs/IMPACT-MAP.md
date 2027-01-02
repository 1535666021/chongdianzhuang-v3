# 影响半径地图（IMPACT-MAP · 监理立，2026-12-22 甲方令"动一发而牵其身，大纲必须全面"）

> 用途：改任何字段/接口/函数前，先查本图确认"通到哪里"，禁靠猜。
> **先查图后答问铁律（2026-12-22 甲方令）**：监理答甲方任何问题=先查本图+架构篇0+RULES/WINDOW-SYNC，已进图秒答；未进图按方法论现扫后当场增补再答；答问必给文件:行号证据。
> 数据基准：main @1d1e873 全量 tar 本地逐行 grep（字段篇行号清单）；**P0-332 全功能普查增补（2026-12-26）基准=7adf962cb6，见篇末「全功能普查篇」**（platformName 94 行/33 文件；platform 老字段 69 行/28 文件；platformFee 28 文件）。私有仓 code search 索引不全，**零命中不算证据，一律本地全量 grep**。
> 维护纪律：每单任务书影响半径节从本图取数；单交付后发现新消费点=本图漏项，监理须当日增补。

## 架构篇 0：模块全景与唯一出口索引（查"某功能入口出口/是否模块化"查本节，秒答）

> 一行一模块：入口 → 出口 → 铁律/文件。基准 main@1d1e873。

| 列表分组 | 智能分组（区域归堆）=**现成功能**（GroupToggle+groupOrdersByTag：extractAreaChain 省/市/区县/乡镇四级链；P0-242 点哪级按下一级分、未点按最细级、解析不出归「其他」；胶囊带单数；纯前端无容器分支=双端同源） | 与甲方12-26口径差异：链顶=省（甲方心智以市为顶）；市辖区天然为叶（无乡镇可解析） | OrderFilterBar/GroupToggle.tsx、OrderFilterBar/utils.ts:areaGroupLabel、shared/utils/groupTags.ts extractAreaChain |
| 业务总纲 | 工单一生八步（导入→归堆→预约→现场→讨价→完工→复制→完单） | RULES.md「业务总纲·工单一生」节=唯一口径（12-26 甲方定版）；顺序不符=打回 | RULES.md 业务总纲 |
| 功能 | 入口 | 出口（唯一性） | 铁律/文件 |
|---|---|---|---|
| 订单展示/操作 | OrderList/OrderDetail/OrderForm/OrderComplete/OrderSurvey 5 页面 | 写回唯一 orderStore.updateOrder/setOrders/importOrders（禁直改 localStorage） | stores/orderStore.ts |
| 数据导出/导入 | 设置页导出/导入按钮 | 写回仍唯一 orderStore（导入=合并入库按 id 去重新值覆盖）；格式=云同步协议（id+updatedAt+deleted软删），远期上云零改造 | features/settings + stores/orderStore |
| 订单展示 | 区域树/地址隔离 | RegionTree 已删（P0-324，原 isHome=pathname容器差异致APP三页诈尸，网页版死组件）；addressIsolate 规则5带省市区+小区结构豁免（耿耿/朱斌/钱长常样本出区，parserRegressionSamples 禁删） | OrderList.tsx / shared/utils/addressIsolate.ts |
| APP壳 | vite define __APP_SHELL__ 编译时门控（Capacitor 6 打包） | 壳内零更新链不注册 SW（main.tsx:41 门控）；资源全内置飞行模式可开；isHome 容器差异已随删树根除（P0-324）；壳迁 v5+正式签名+CI 并入 P0-326 重建（323 并入、325件3 划归） | v5 仓（326 迁入）；__APP_SHELL__ 留 v3 src |
| 自动识别导入 | BatchParser 页→useBatchParser.parse() | 解析 lib/parser.ts（入口禁改）→组装 parsedItemsToOrders→importOrders；**预处理 forEach 是组装前最后一环（304-R2 根因位）** | features/batchParser/ |
| 解析引擎 | splitOrderBlocks→parseBlock | 多引擎：parser-core（词表/类型）/parser-engines（主流）/parser-stream（流式）/parser-wanbang（万帮）/parserNormalize（305 新轨对拍） | lib/ |
| 计算 | 展示层禁自算 | **金额/数量/费率唯一出口 orderCalc.ts**（安装费/扣点/漏保矩阵/利润/出差/补助） | shared/utils/orderCalc.ts |
| 计算 | 电缆免费额度 | **免费额度=min(freeQuota,套餐米数)**（P0-322 改写 P0-251「freeQuota 优先」：0米套包全收/30米套照旧；fq=0 或无 packageMeters → 套餐口径兜底30） | useSurvey.ts calcCableCost → orderCalc.ts calcOverFee |
| 预约 | AppointmentModal/日历/BatchAppointment | **唯一读写层 appointment/repository.ts**（readAppointment 区间锚点/appointmentSortTs/purge 清洗） | features/appointment/ |
| 完工 | completeOrder（完成页提交） | 唯一落库 serviceFee/platformFee/reconciliationProfit/actualProfit/materialCost/laborCost/tripSubsidy | useCompletion.ts |
| 统计 | Statistics 页 | 聚合唯一 getCompletedOrderFinancials（禁反推）；月报/平台分布/总计 | features/statistics/ |
| 材料库存 | 入库三源/手动领用 | **唯一出口 adjustStock**（组件禁直写/禁负/幂等批次哈希） | features/material/ |
| 数据修复 | App.tsx runStartupMaintenance（phase 编排，首屏后 requestIdleCallback） | dataFix 15 修复器各自幂等（RUN_AT_KEY/MIGRATION_KEY）；repair/repository 错单重刷 | shared/dataFix/ |
| 存储 | zustand stores 7 个 | shared/storage 14 个 localStorage 适配器 | stores/+shared/storage/ |
| 数据常量 | 价表/品牌/平台/政策 | constants/ 64 文件外置；费率唯一 PLATFORM_FEE_RATE；成本唯一 findCostPrice；归属唯一 company.ts；补桩别管米数别管 | constants/ |
| 路由/外壳 | routes/ + App.tsx | 底部 5 Tab；启动链/骨架屏/学习映射挂 App | routes/+App.tsx |
| 更新链/网络门 | App.tsx:76-79 mount 自动查更；ready 卡 App.tsx:199 handleUpdate。**结构洞（P0-317 在修 12-24）**：sw.js activate 清理信未排序 keys()（sw.js:158-164，309修复9 漏网姊妹坑）；**页面层更新状态机**（useVersionCheck.ts hasUpdate/phase 全内存 :112-117+CHECK_DATE 查到新版也写去重钥匙 :146/153→重进丢提示，P0-318 在修）→旧缓存误杀；Pages 全量部署旧 hash 文件即 404→回退旧壳死链（缓存在=活/不在=504定格 splash）；换版闸无完整性双保险（SKIP_WAITING 前未逐 URL verify） | **查更+下载唯一门 isAllowedNetwork 双门**（useVersionCheck.ts:40-58=isWifiNow:28-37 蜂窝拒+网关探测；checkVersion 第一门 :119-121 零请求零提示；startSilentDownload 再过门 :97-101）；SW PRECACHE 仅响应页面 PRECACHE_NOW（sw.js:120-124）；SW NEW_VERSION 不触发自动检查（App.tsx:136）；**原已知口子已堵（P0-310 销号@230b339，12-24 19:17）**：SW 内存更新门默认 closed，App 启动 isAllowedNetwork 过门后经 postMessage 同步 SET_UPDATE_GATE，门控导航 ETag 比对/原子换版/自动补下载/SWR 刷新四路动作；门 closed=零后台流量零更新；本地缓存服务任何网络不过门照常用 | useVersionCheck.ts+sw.js+App.tsx |
| 话术生成 | ScriptEditorModal/ScriptPicker 生成话术弹窗 | **变量构建唯一出口 useScript.ts**（buildScriptVars L25-73 / buildScriptVarsFromSurvey L105-151）；默认模板 constants/scripts.ts——**存量模板在用户 localStorage（scriptStorage.ts），改默认模板必须带存量迁移** | features/order/hooks/useScript.ts |
| 计算 | 客户付费唯一口径 | 公式 policyReceivable=增项小计+电缆超米（override 手改优先）；**order.customerPrice/surveyActualReceive 禁作客户付费展示值**（surveyActualReceive=无写入点幽灵字段，残留劫持根因；P0-328 废用+迁移清洗） | orderCalc.ts resolveFinalCustomerReceive（:59-68）/useScript.ts buildScriptVars（:39 订单直出/:140 完工场景） |

> **更新链审计档**：`.monkeycode/docs/UPDATE-CHAIN-AUDIT.md`（2026-12-24 全维审计+309 修复规划权威版，答更新/缓存/SW 问题先查此档）。

**双轨过渡带（唯一没做到"一门"的已知债，V4 收敛）**：
- platformName↔platform（老 28 文件）、appointmentFrom/To↔appointmentDate（legacy 锚点）——读出口全为"|| 回退"；
- P0-305 对拍闸 normalizeTrack2 新轨旁路验证，老轨保底；304-R2 教训=双轨间任何预处理都可能短路默认值。

**查法**：问"X 功能入口/出口"→查本篇定位域→细节查字段篇行号清单。

## 字段篇 1：platformName（33 文件 94 行，全列如下）

### 写出口（改值必查这 6 处，互相之间存在"预处理短路"风险）
- lib/parser-engines.ts:200（KV键值）/439-440（挚达五菱二维门槛）/494（P0195粘连流）/587-623（PLATFORM_HINT_WORDS 行内候选→platformCandidates[0]）
- lib/parser-core.ts:117（PLATFORM_HINT_WORDS 词表=PLATFORM_NAMES 去'其他'按词长降序）/231-234（extractPlatformName 全文扫）/321-328（serviceType+remark 兜底+从备注剥词）
- lib/parser-stream.ts / lib/parser-wanbang.ts（流式/万帮专用解析）
- lib/parser.ts:77（组装默认：比亚迪→均胜，**304-R1 装上的默认**）
- features/batchParser/hooks/useBatchParser.ts（parse() 内 forEach 预处理：**`!platformName→'其他'` 抢在组装前=304-R2 根因元凶**；归一化 getPlatformLabel+addKnownPlatform）
- shared/dataFix/backfillBydJunsheng.ts（304-R1/304-R2 存量回填）
- features/order/repository/legacyImporter.ts:65-67+113（老 v7 迁移：raw字段→rawText 兜底 extractPlatformName）+ legacyImporterUtils.ts:151-156
- features/order/repair/repository.ts:192（错单修复时按 fresh 重刷 platformName）
- stores/orderStore.ts:148（importOrders 标签保护：旧值||新值，库内优先——**回填直写 setOrders 不走此路**）

### 读出口（展示/判定/统计，按语义分组全列）
**A. 卡片与列表（展示+交互）**
- features/order/components/OrderCardTags.tsx:163-168+PlatformTag（平台槽=platformName||platform；'其他'=缺槽红胶囊；点击→onEditPlatform 手改现成功能）
- features/order/components/OrderCard.tsx:63（platformDisplay）/220（onEditPlatform 透传）
- features/batchParser/pages/BatchParser.tsx:127（导入预览"平台: x | 品牌: y"回显）
- features/order/components/OrderFilterBar/OrderFilterBar.tsx+useTagCounts.ts（平台筛选/标签云计数）

**B. 价表路由（判定函数=平台词命中，均胜实测不触发任何一张）**
- constants/addonPrice_zhida_ecommerce.ts:42-45（isZhidaEcommerceOrder：平台含'挚达'且0米）
- constants/addonPrice_zhida_wuling.ts:47-51（isZhidaWulingOrder：'挚达'+'五菱'）
- constants/brands.ts isWanbangGeelyOrder（'万帮'+吉利系）
- shared/utils/company.ts:2-17（isDaomeiOrder/resolveCompany：京东→到每家/速家→未分/其余→本杨）
- features/order/hooks/useCompletion.ts:29/41/259-262（完工核算价表路由+扣点）/useSurvey.ts:63/76-83（勘测价表路由+费率）/useScript.ts:43（话术 buildPlatformBrand）

**C. 费用（不按平台名算，只读 platformFee 存值+吉利免扣）**
- shared/utils/orderCalc.ts 全链（费率唯一来源 PLATFORM_FEE_RATE，platformRate() 已废平台差异）/OrderCard.tsx:55/59（卡片扣点展示）

**D. 业务功能**
- features/order/restock.ts:41/57-83（补桩清单分组键 platformNameOf→"均胜 比亚迪…"新行=合理）
- features/appointment/repository.ts（预约模块内平台相关判定）
- features/order/seed/seedOrders.ts（种子数据）

**E. 统计/导出/财务（只读展示）**
- features/statistics/components/PlatformBreakdown.tsx:24-31（平台分布聚合 getPlatformLabel）/ProfitDetailModal.tsx/ProfitTable.tsx/Statistics/monthDetail
- features/statistics/components/LedgerReconcile/matchLedger.ts:28-30（对账匹配主键=rawText，非平台）
- shared/utils/exportExcel.ts（导出平台列）/settings/SalaryCalculator.tsx/finance CostDetail+useFinance

**F. 修单器（按单号找错单重算，平台值变化不触发误修）**
- shared/dataFix/policyFix.ts/meterMismatchFix.ts/tripFeeZeroFix.ts/tripSubsidyGhostFix.ts/App.tsx（启动链编排）

### 关联族（改 platformName 必须连带考虑）
- platform（老字段，28 文件 69 行）：Platform 类型枚举 src/types/order.ts；消费=上面 B/C/E 全部"||platform"回退处+finance/statistics/legacyMapper 等；**两字段恒成对出现，改一必查二**
- platformFee（28 文件）：金额字段，MONEY_KEYS（orderStore.ts:9）补全更新通道——回填禁碰
- 词表链路：constants/platforms.ts PLATFORM_MAP（均胜已录:5）→ parser-core PLATFORM_HINT_WORDS（无均胜——词表外平台名本就识别不出，属已知口径）
- 存储：shared/storage/platformStorage.ts（已知平台列表 addKnownPlatform——'均胜'会进筛选下拉，合理新项）

## 字段篇 2：排序维度
- 默认值：features/order/pages/OrderList.tsx（Tab 三元 53 行附近+initialSortBy 276 行附近；Tab 切换重置防残留）
- 比较器：features/order/hooks/useOrderList.ts sortOrders——completeDate 天级倒序+时刻（P0-302）；appointmentDate=P0-277-R1 写死升序语义（今日置顶/未来升序/过去沉底/无预约最尾/时段次序/区间次级），方向按钮无效；businessTime=预约>完工>创建混排
- 读出口：features/appointment/repository.ts readAppointment/appointmentSortTs（区间止日锚点；expect 提炼豁免清洗 125 行）
- UI：SearchSortBar 下拉+方向按钮；SORT_OPTIONS 在 OrderFilterBar/utils.ts
- 分组：groupOrdersByTag（分组内排序生效；分组维度独立于排序维度）
- 教训：改排序只动默认值=低风险；动比较器=P0-277 全 Tab 影响，必须先还原甲方工作流

## 304-R2 影响判定（施工照此走查，已逐点实证）
| 消费点 | 比亚迪'其他'/''→'均胜'后 | 结论 |
|---|---|---|
| 卡片平台槽 | '均胜'非缺槽→显均胜胶囊 | ✓预期 |
| 导入预览/筛选/统计/导出 | 显示均胜行 | ✓合理新值 |
| 价表四路由（挚达电商/挚达五菱/万帮吉利/京东到美） | 判定要求挚达/万帮/京东，均胜全不命中 | ✓零触发 |
| 费用扣点 | 按 platformFee 存值+吉利免扣，与平台名无关 | ✓零变化 |
| 公司归属 | 均胜非京东/速家→本杨；回填不动 order.company | ✓归属不变 |
| 补桩清单 | 新增"均胜 比亚迪"分组行 | ✓合理 |
| 话术 buildPlatformBrand | "均胜 比亚迪"进话术文本 | ✓合理 |
| importOrders 重导同单 | 148 行旧值优先，均胜不被刷掉 | ✓保护生效 |

## 字段篇 2：survey.wiringParty（P0-316 增补 2026-12-24）
- 定义：types/survey.ts:16 `wiringParty: '我方布线' | '客户自布线'`（P0-224 既有字段，禁新增）
- 读出口：OrderDetailInfoSections.tsx:36（详情"布线方式: 客户自布线"行）；useScript.ts:54 cableDistance（自布线单=0 的话术残句根因）/63 actualCable/73 installDetail
- 话术模板线缆句式全列（constants/scripts.ts，自布线单须写"客户自布线"禁"0米"残句）：L84 完工 general-install-summary「安装详情：线缆 {{cableDistance}} 米」；L113-114 勘测 lixiang-survey-complete 材料预估+增项费用；L68 完工A「使用电缆 {{actualCable}} 米」；L134 理想安装完成材料用量；L184/236/288 各品牌「电缆用量：{{actualCable}}米」
- 存储坑：模板存用户 localStorage，改默认模板对存量用户无效=须启动迁移+幂等（P0-315 存量清洗先例）

## 方法论（本图存在的原因）
1. 304-R1 教训：**默认值注入点若在 parse→组装之间还有预处理，必须以预处理为唯一真相源核对全链**——parser.ts:77 被 useBatchParser 预处理短路 12 天，三证只验本环未发现。
2. 凡改 X 字段：先本地全量 grep 出全部读写行→写出口逐环节核执行序→读出口按语义分组逐组判影响→任务书附判定表。
3. 每轮改动交付后重跑 grep 对比差异清单，确认无漏网消费点。

（行号全量清单附后，grep 基准 main@1d1e873）
<details><summary>platformName 33 文件行号全量清单</summary>

- src/App.tsx（2处）: 149:const platformName = order.platformName?.trim()；150:return platformName && platformName !== '其他' ? platform
- src/constants/addonPrice_zhida_ecommerce.ts（2处）: 42:export function isZhidaEcommerceOrder(brand?: string, p；44:const p = (platformName || '').toLowerCase()
- src/constants/addonPrice_zhida_wuling.ts（2处）: 47:export function isZhidaWulingOrder(brand?: string, plat；50:const p = (platformName || '').toLowerCase()
- src/features/appointment/repository.ts（1处）: 145:&& /京东/.test(o.platformName || o.platform || '')
- src/features/batchParser/hooks/useBatchParser.ts（4处）: 83:if (item.platformName && item.platformName !== '其他') {；84:item.platformName = getPlatformLabel(item.platformName)；85:addKnownPlatform(item.platformName)；87:if (!item.platformName) item.platformName = '其他'
- src/features/batchParser/pages/BatchParser.tsx（1处）: 127:平台: {po.platformName || '其他'} | 品牌: {po.brandName || '未
- src/features/order/components/OrderCard.tsx（1处）: 63:const platformDisplay = order.platformName || order.pla
- src/features/order/components/OrderCardTags.tsx（3处）: 97:return isWanbangGeelyOrder(order.brandName, order.platf；111:const platform = isSlotFilled(order.platformName || ord；178:const platform = order.platformName || order.platform
- src/features/order/hooks/useCompletion.ts（4处）: 29:const findAddonMaterialBrandKey = (order: any) => (isZh；41:const power = (order.powerKw || (isWanbangGeelyOrder(or；260:const canApplyWanbangTemplate = !isDaomei && isWanbangG；262:const isZhidaWuling = !isDaomei && isZhidaWulingOrder(o
- src/features/order/hooks/useOrderList.ts（3处）: 20:if (filter?.platform && (order.platformName || order.pl；172:/** 平台选项：从 platformName/platform 动态提取，去重过滤空值与「其他」 */；176:const platform = order.platformName || order.platform
- src/features/order/hooks/useScript.ts（1处）: 43:platformBrand: buildPlatformBrand(order.platformName ||
- src/features/order/hooks/useSurvey.ts（7处）: 76:const wanbangHit = !daomeiHit && isWanbangGeelyOrder(or；81:: isZhidaEcommerceOrder(order.brandName, order.platform；83:: isZhidaWulingOrder(order.brandName, order.platformNam；88:}, [order.brandName, order.platformName, order.platform；125:const wanbangHit = !daomeiHit && isWanbangGeelyOrder(or；142:const zhidaHitNow = isZhidaWulingOrder(order.brandName,；156:}, [effectiveBrand, materialUsageCount, order.brandName
- src/features/order/pages/OrderComplete.tsx（2处）: 112:value={getPlatformLabel(order.platformName || order.pla；305:zhidaEcommerce={isZhidaEcommerceOrder(undefined, order.
- src/features/order/pages/OrderList.tsx（1处）: 380:onClick={() => { updateOrder(editPlatformOrder.id, { pl
- src/features/order/repair/repository.ts（1处）: 192:['orderNo', fresh.orderNo], ['platformName', fresh.plat
- src/features/order/repository/legacyImporter.ts（5处）: 65:let platformName = asStr(；66:raw.platformName || raw.operator || raw.运营商 || raw.plat；113:({ brandName, platformName, powerKw, packageMeters, ser；114:brandName, platformName, powerKw, packageMeters, servic；131:platformName,
- src/features/order/repository/legacyImporterUtils.ts（2处）: 151:export function fillOrderTextFallbacks(rawText: string,；154:if (!next.platformName) next.platformName = extractPlat
- src/features/order/restock.ts（4处）: 41:return order.powerKw || (isWanbangGeelyOrder(order.bran；57:export function platformNameOf(order: Order): string {；58:return (order.platformName || order.platform || '').tri；69:const key = [platformNameOf(order), order.brandName || 
- src/features/order/seed/seedOrders.ts（1处）: 88:platformName: platform,
- src/features/statistics/components/LedgerReconcile/matchLedger.ts（1处）: 29:return [order.customerName, order.phone, order.address,
- src/features/statistics/components/PlatformBreakdown.tsx（1处）: 24:const platform = getPlatformLabel(o.platformName || o.p
- src/features/statistics/components/ProfitDetailModal.tsx（1处）: 45:return <div key={order.id} className="grid grid-cols-[1
- src/lib/parser-core.ts（7处）: 27:platformName: string;；136:platformName: ['运营商', '平台', '信息来源', '渠道', '来源', '工单来源']；194:platformName: '',；323:if (!item.platformName) {；324:item.platformName = extractPlatformName(item.serviceTyp；326:if (item.platformName && item.remark.includes(item.plat；327:item.remark = stripWordFromText(item.remark, item.platf
- src/lib/parser-engines.ts（8处）: 200:item.platformName = pickKv(kv, KV_FIELD_KEYS.platformNa；440:if (/挚达五菱/.test(text)) { item.platformName = '挚达'; item；494:if (mPlat) item.platformName = mPlat[0]；623:if (platformCandidates.length > 0) item.platformName = ；812:platformName: '',；826:if (/挚达/.test(remark)) item.platformName = '挚达'；830:if (item.platformName === pw) break；831:if (remark.includes(pw)) { item.platformName = pw; brea
- src/lib/parser-stream.ts（2处）: 196:item.platformName = platformMatch[1];；199:if (fb) item.platformName = fb[0];
- src/lib/parser-wanbang.ts（7处）: 71:function parseFooter(block: string): { platformName: st；73:let platformName = '';；79:if (line.includes('万帮')) platformName = '万帮';；83:if (!platformName && /万帮/.test(block)) platformName = '；84:return { platformName, appointmentDate };；119:item.platformName = footer.platformName;；127:if (!item.platformName) item.platformName = footer.plat
- src/lib/parser.ts（1处）: 77:platformName: it.platformName || (it.brandName === '比亚迪
- src/lib/parserRegressionSamples.ts（8处）: 7:{ name: '万联变体1', input: 'D2026100101010001WL五菱缤果ProQ138；16:{ name: '微信包装(P0-132)', input: '「方中发💍189 5605 1764 16:4；18:expect: { orderNo: '6930661288138735200', serviceType: ；20:expect: { platformName: '速家', orderNo: 'HAVAL2026010100；22:expect: { customerName: '测三三', phone: '13900001111', or；26:{ name: 'P0-219 万联流路径回归（手机号变体）', input: 'D2026100101010；27:{ name: 'P0-219 流式路径回归（手机号变体）', input: '693066128813873；38:{ name: '比亚迪默认均胜(P0-304-R1样例E)', input: '测丙\n1380000222
- src/shared/dataFix/backfillBydJunsheng.ts（5处）: 3:* 口径：brandName=比亚迪 且 platformName 为空 → 以 order.rawText ；22:if ((order.platformName || '').trim()) continue；26:parsedPlatform = parseOrderTextDetailed(raw).items[0]?.；37:/** 执行回填：仅补 platformName，其他字段一律不动（批量一次序列化） */；43:const patch = new Map(details.map((d) => [d.orderId, { 
- src/shared/utils/company.ts（3处）: 2:export const isDaomeiOrder = (o: { platformName?: strin；15:export function resolveCompany(o: { platformName?: stri；17:const p = o.platformName || o.platform || ''
- src/shared/utils/exportExcel.ts（1处）: 28:getPlatformLabel(order.platformName || order.platform),
- src/stores/orderStore.ts（1处）: 148:platformName: oldOrder.platformName || (order as any).p
- src/types/order.ts（1处）: 76:platformName?: string
</details>
<details><summary>platform 老字段 28 文件行号全量清单</summary>

- src/App.tsx（1处）: 152:.filter((platform): platform is string => typeof platfo
- src/constants/addonPrice_wanbang_geely.ts（2处）: 68:export function isWanbangGeelyOrder(brand?: string, pla；72:return /吉利|银河|极氪/.test(`${platform || ''} ${extra || ''
- src/constants/parser.ts（1处）: 5:platform: /平台[：:]\s*(.+?)(?:\n|$)/,
- src/features/order/components/OrderCardTags.tsx（6处）: 63:{slots.platform ? (；107:export function tagSlotStates(order: Order): { brand: b；113:return { brand, power, meters, platform, restock }；179:if (!platform) return null；180:const label = getPlatformLabel(platform)；181:return <span className="order-card__tag order-card__tag
- src/features/order/components/OrderFilterBar/BrandPlatformSelect.tsx（4处）: 44:platform: string | null；46:onPlatformChange: (platform: string | null) => void；53:platform,；60:<SelectField title="选择平台" placeholder="全部平台" value={pla
- src/features/order/components/OrderFilterBar/OrderFilterBar.tsx（2处）: 44:() => extractPlatformOptions(filterOrders(orders, { ...；66:platform={state.platform}
- src/features/order/components/OrderFilterBar/useFilterState.ts（5处）: 10:platform: string | null；27:const [platform, setPlatform] = useState<string | null>；55:platform,；60:}), [statusFilter, selectedTag, installType, brand, pla；64:statusFilter, groupMode, selectedTag, installType, bran
- src/features/order/components/OrderFilterBar/useTagCounts.ts（6处）: 12:platform: state.platform,；19:}, [orders, state.statusFilter, state.installType, stat；26:platform: state.platform,；30:}, [orders, state.statusFilter, state.installType, stat；36:platform: state.platform,；41:}, [orders, state.statusFilter, state.selectedTag, stat
- src/features/order/hooks/useOrderForm.ts（3处）: 13:platform: Platform；36:platform: '其他',；69:platform: existingOrder.platform || '其他',
- src/features/order/hooks/useOrderList.ts（1处）: 177:if (platform && platform !== '其他') set.add(platform)
- src/features/order/pages/OrderDetail.tsx（1处）: 270:平台收取的服务费（{order.platform}）{tripSourceLabel(order) ? ` ·
- src/features/order/pages/OrderForm.tsx（2处）: 135:value={form.platform}；136:onChange={(e) => updateField('platform', e.target.value
- src/features/order/pages/OrderList.tsx（3处）: 376:{knownPlatforms.length ? knownPlatforms.map((platform) ；378:key={platform}；382:{platform}
- src/features/order/repository/legacyImporter.ts（3处）: 38:const platform = mapPlatform(raw.platform)；45:platformFee = round2(customerPrice * platformRate(platf；130:platform,
- src/features/order/repository/legacyImporterUtils.ts（2处）: 77:/** P0-204：费率唯一来源=PLATFORM_FEE_RATE（平台差异化费率与0.2兜底已废止）；p；78:export function platformRate(platform: Platform): numbe
- src/features/order/restock.ts（6处）: 73:const [platform, brand, sub, power] = key.split('|')；74:return { platform, brand, sub, power, count }；75:}).sort((a, b) => `${a.platform}${a.brand}${a.sub}${a.p；77:// P0-298：D款行=subBrand 含"款"→「platform brand subBrand装 N；79:lines.push(`${row.platform} ${row.brand} ${row.sub}装 ${；82:const parts = [row.platform, row.brand]
- src/features/order/seed/seedOrders.ts（2处）: 67:const platform = pick(PLATFORMS)；87:platform,
- src/features/settings/components/SalaryCalculator.tsx（3处）: 22:const [platform, setPlatform] = useState<string>(PLATFO；49:}, [brand, packageMeters, actualMeters, platform, selec；128:value={platform}
- src/features/settings/pages/SettingsPage.tsx（1处）: 67:| 'platform'
- src/features/statistics/components/MonthDetailSections.tsx（2处）: 47:{nameOf(o)}{o.isBusinessTrip === true && <span classNam；103:{nameOf(o)} <span className="text-xs text-gray-400">{o.
- src/features/statistics/hooks/useStatistics.ts（3处）: 21:platform: string；114:const p = o.platform || '其他'；117:platform: p,
- src/lib/parser.ts（1处）: 95:platform: '其他' as Platform,
- src/shared/storage/legacyMapper.ts（1处）: 36:platform: (legacy.platform || '其他') as Platform,
- src/shared/storage/legacyReader.ts（1处）: 11:platform: string
- src/shared/storage/platformStorage.ts（2处）: 20:export function addKnownPlatform(platform: string): voi；21:const value = platform.trim()
- src/shared/utils/orderCalc.ts（2处）: 176:export function buildPlatformBrand(platform: string, br；177:return `${platform || ''} ${brandName || ''}`.trim()
- src/stores/settingsStore.ts（1处）: 6:platform: string
- src/types/order.ts（2处）: 21:platform: Platform；119:platform?: string | null
</details>

## 全功能普查篇（P0-332 增补 2026-12-26 · 基准 main@7adf962cb6）

> 甲方 12-26 13:32 令：补图到全，问"有没有这功能"图上秒答+file:line 实证。
> 详单（含覆盖域勾选表）= specs/2026-12-26-P0-332-full-feature-census/audit.md；本篇=合并进图的速查表。与架构篇0 已有行互补（本篇给到行级实证，不重复登记模块级出口）。

| 功能 | 入口 | 出口/计算链（file:line 实证） | 铁律/口径 |
|---|---|---|---|
| 导入解析·九要素 | BatchParser 页（routes/index.tsx:53） | parser.ts:17 parseOrderTextDetailed→splitOrderBlocks→parsedItemsToOrders(:60)；预处理 forEach=组装前最后一环（304-R2 根因位）；词表 parser-core.ts:87 PHONE_RE/:90 VIN/:94 功率/:96 米数/:126 KV_FIELD_KEYS | 客户付费与安装费永分；标签字段禁导入覆盖（RULES §11）；parser 入口禁改 |
| 智能分组·四级链 | OrderFilterBar GroupToggle | groupOrdersByTag（OrderFilterBar/utils.ts:51）→areaGroupLabel(:38)→extractAreaChain（shared/utils/groupTags.ts:68 省/市/区县/乡镇四级） | P0-242 点哪级按下一级分/未点最细级/解析不出归「其他」；纯前端双端同源 |
| 预约·单人/批量 | AppointmentModal / BatchAppointmentDialog | **唯一读写层 appointment/repository.ts**：readAppointment:22（区间锚）/writeAppointment:46/appointmentSortTs:154/isRangeAppointment:160/倒计时:188 | To 空=同日；排序 To+单日优先；徽章按 To（RULES §7）；清洗相位 heal:92/purge:107/backfillCompany:129 |
| 勘测弹窗·实收框 | 卡片勘测钮→SurveyModal.tsx:37 | 实收态:56；口径:123/:189-192（空=预估）；保存写点:148（surveyNote+surveyActualReceive+品牌补写）；实收编辑行 UI:551-554；计算 useSurvey.ts:22 resolveSurveyFinalFee/:30 validate/:110 calcCableCost | **实收口径=甲方 328 裁A**（实收≤公式为准；异常单=328 域）；金额唯一出口 orderCalc |
| 完工结算全链 | OrderComplete 页（routes:42-46） | useCompletion.ts:165→orderStore.completeOrder 唯一落库 7 字段（serviceFee/platformFee/reconciliationProfit/actualProfit/materialCost/laborCost/tripSubsidy）；库存扣减:456-480 stockDeducted 防重 | 完工=唯一写入完成数据入口（RULES §6）；出差单 platformFee 落库即 0；删除/取消不回滚 |
| 话术生成·三场景 | ScriptEditorModal/ScriptPicker（OrderList.tsx:370） | 模板 constants/scripts.ts（19 模板 35 变量）；变量构建唯一出口 useScript.ts：buildScriptVars:24（订单直出）/buildScriptVarsFromSurveyForm:111（勘测）/buildScriptVarsFromCompletionForm:134（完工）；renderScript:84 {{}}替换 | 存量模板在用户 localStorage（scriptStorage.ts），改默认模板必须带存量迁移；模板与构建表禁碰 |
| 统计页 | Statistics.tsx:40 | useStatistics.ts:79→getCompletedOrderFinancials 聚合唯一出口（orderCalc） | 首行三格口径（RULES §8）；月报/平台分布禁反推 |
| 库存 | 材料 Tab / ImportMaterialModal / UsageForm | **adjustStock 唯一出口**（shared/utils/stockCalc.ts:92）；inventoryStore getStock/stockIn/stockOut/setMinStock；预警=RestockAlert 红标+角标 | 组件禁直写；禁负缺口 shortfall；幂等批次哈希；入库三源（补桩复制/手动/批量=期初建账）；删除/取消不回滚（RULES §10） |
| 设置·导出/导入/出厂/价表 | App.tsx 菜单:169 起 | ExportDataTool/ExportSyncTool/ImportDataTool/ImportRestoreTool/RestoreFactory/CostSheetManager（成本绑定 cdz_cost_mapping_v1）等 26 组件（features/settings/components/） | 导出/导入=云同步协议（id+updatedAt+deleted 软删）；成本价唯一来源 findCostPrice；售价成本体系禁混（RULES §5） |
| 回收站 | RecycleBinPage.tsx | 软删=Order.deletedAt（types/order.ts）；orderStore.softDeleteOrder/restoreOrder；已完成/统计/查重视不存在 | P0-199-R1 dupQuarantine 隔离箱另列（DupQuarantinePage） |
| 复制链·OrderCard 各态 | OrderCard 卡片各态 | copyToClipboard OrderCard.tsx:95-111（双通道 execCommand+clipboard，双败弹错 P0-269-C）；姓名行纯姓名:90（P0-275）；品牌+姓名:85（P0-096/101）；手机号钮:46（P0-314） | P0-331 增补域：已预约/已完成展开卡复制钮已有（13:30 真机实证禁动）；缺口=首页「全部」Tab 折叠卡（331 书承载） |
| 启动维护·dataFix | App.tsx:34-56 runStartupMaintenance | phase try/catch+让出主线程+console.time；启动相位四件：heal/purge/backfillCompany/cleanExpectPowerPollution（App.tsx:19,36-40）；库内修复器 15 件（src/shared/dataFix/ 全清单）；构建闸 check-invariants.mjs→runInvariants | 全部幂等；禁首屏前同步执行；真实数据禁入仓 |
| 5 Tab 入口 | routes/index.tsx:34-61 | 首页=OrderList 工作台/已预约/已完成（同组件双 key :36-37）/统计:61/我的=设置；子路由：详情 orders/:id、表单 new/edit、完工 complete、勘测 survey、批量导入 batch-parser、库存 materials | 首页=待处理工作台非历史库；「全部(N)」=去重总数；区域展示最高市→区县→乡镇不下钻村（12-28 甲方裁定） |

| 计费出口·P0-348 | orderCalc.ts:226/233 isCableLikeSurveyCharge + :74 calcPolicyReceivable + cableRouteBackfill.ts + batch5/7/11/14 18条目 | 钱只走距离路：按米敷设条目=CABLE码+freeQuota=套餐米数（判定①②）；名字兜底③不限categoryCode（:233，PVC码敷设条目同认；R1 排除guard=含「安装服务|按次」不入距离路，addon_313 按次套包¥1350实证）；calcPolicyReceivable米数只认survey.cableDistance、材料行数量仅无距离字段时兜底（:74）；免费词表isFreeQuotaMaterial(:216)仍管结算滤行——与电缆判定并集口径，改判定必同改；存量清洗=runCableRouteBackfill(App启动链n7,备份键cdz_backup_cable_route_v1+幂等键cdz_cable_route_backfill_v1,已完成单零触碰) | 同名单双份：材料表18条↔backfill A_CLASS_NAMES，改表不改单=漏网；距离字段唯一真相源=胶囊(packageMeters)经calcOverFee(orderCalc.ts:113) |
