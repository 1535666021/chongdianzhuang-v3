# P0-304 · 期望安装时间提炼 + 原始备注存留 + 地址污染隔离

## 首句
施工前先读 MEMORY.md / RULES.md / PLAYBOOK.md 三件套与《window-handshake》。

## 背景（2026-12-22 甲方令，聊天记录+夏长敏反馈）
1. 客户期望上门安装时间（12.25-12.26 这类）必须提炼到首页订单卡片，单独 UI 区块醒目显示；材料/工艺/邀评/合影**不显示**（甲方 16:10 令）；
2. 原始备注数据必须存住一个字不丢（杨柳单 ORA20261211000026326INS 备注全丢实证）；
3. 地址读不出/被污染的订单进「地址待整理」隔离区，静默分拣不污染正常单，事后可修回（甲方 16:11 令）；
4. 已上传存量订单同样重新整理（免重传，幂等回提）。

## 监理实跑证据（12 段真实群单过 parseBlock，基线 main@63f1f91ecb，沙箱运行，数据未入仓）
- **期望时间全丢**：比亚迪 9 单的 12.22-12.23 / 12.25-12.26 / 2周左右 / 权益到期时间:2027-01-18 无一进入 appointmentDate（实跑输出该字段恒空）；根因：parser-engines L265 COMPACT_NON_ADDRESS_TOKEN 识别日期区间后**只从地址剔除、未存 appointmentDate**；L792 只认 X月X日 格式；
- **原始备注丢失**：杨柳单 remark 完全为空（括号备注 A型漏保…全丢）；比亚迪单 remark 只剩商品名复读（比亚迪 7KW墙盒-30米基础安装），时间窗/电表信息被剔除时丢弃；嫌疑点 L153 电话守卫丢行、L152 三联行剔除、L303-307 地址清洗 remark 不回填；
- **地址污染**：日产单尾混 CGN2026121800062 等桩；汪中杰单尾混 商城订单；
- **地址读不出（崩溃型）**：方兴春单（BYDAH…32位长单号）orderNo 空+address=整段原文；章单 name=迎江区（人名未抽出）+address=整段原文；
- **欧拉单 orderNo 丢失**：ORA20261211000026326INS 未提出（orderNo 空）；
- 杨柳单 address 解析本身正确（省市区镇村组全）——地址错误观感由 orderNo 空+备注空导致，由本单修复覆盖。

## 干什么（编号，一把施工完）
1. **appointmentDate 提取扩展**（parser-engines）：L265 剔除日期区间时**同源存入** appointmentDate（原样保留 12.25-12.26 区间文本）；新增模式：权益到期时间[:：]?(YYYY-MM-DD)、(M.D 单/双日)、约?N周左右?；一单多值取第一个时间窗；L411/L792 既有 X月X日 逻辑不动。
2. **原始备注全文留存**：新增 rawRemark 字段（parser-core ParsedOrderItem + Order 类型），解析全程保留原始文本中除地址外的全部信息段（含括号段、时间窗原文、电表信息），一个字不丢；排查并修 L153/L152 误杀；rawRemark 不上卡片展示（展示走第 3 条 UI 与既有 L317 原始记录入口）。
3. **首页卡片 UI 区块**（OrderCard.tsx，锚 L275 备注行/L317 原始记录入口附近）：加单独一行「预约安装时间 XX」——有值才显示、醒目样式；**只显示时间**（甲方令）；旧单无值不显示不乱版。
4. **地址污染清洗**：地址清洗（L259-265 区域）把工单号（CGN/ORA/BYDAH 系）、渠道词（等桩/商城订单/自动派单）剔出 address；既有 REGIONS 白名单口径不动（P0-249）。
5. **地址待整理隔离区**：解析结果 sanity 判定——address 含原文整段特征 / orderNo 空 / name 命中地名（REGIONS）/ 地址缺省市县主体——命中即订单打「地址待整理」标记，列表独立分组（OrderList.tsx），与正常单隔离；原始数据（rawText/rawRemark）不丢；修复地址后可回正常区；**宁可多进隔离，不可污染正常单**。
6. **欧拉 ORA 单号**：欧拉引擎（pe L710+ p0286SplitByFeature 及其调度）支持 ORA+日期+INS 前缀单号提取。
7. **存量回填**：老订单从已存 rawText 回提 appointmentDate+rawRemark（幂等，照 P0-298-R1 模式，二次跑结果不变）；rawText 缺失的存量单→进隔离区人工处理。

## 文件清单（实证）
- src/lib/parser-engines.ts（L153/L152/L259-265/L303-307/L411/L710-792）
- src/lib/parser-core.ts（appointmentDate 已有、rawRemark 新增）
- 订单类型与 store（src/types、order store：rawRemark/隔离标记）
- src/features/order/components/OrderCard.tsx（L275/L317 锚点，UI 行）
- src/features/order/pages/OrderList.tsx（隔离区分组）
- parsedItemsToOrders 状态映射（_pending→「地址待整理」）

## 验收（脱敏样例，真实数据禁入仓）
- 样例A：张甲 13800000000 12.25-12.26 电表已安装 怀宁县 高河镇阳光小区 LC0CE4DC4T4652620 是 比亚迪 7KW墙盒-30米基础安装 → appointmentDate=12.25-12.26；address 无时间词；rawRemark 含 12.25-12.26 电表已安装；卡片显示预约行。
- 样例B（欧拉脱敏）：ORA 同款格式 → orderNo 提取成功；括号备注完整进 rawRemark；卡片不显示材料/工艺（甲方令）。
- 样例C（崩溃型脱敏）：BYDAH 系长单号单 → 进「地址待整理」隔离区，正常列表不出现。
- 杨柳单格式回归：address 仍完整，orderNo 有值。
- build 三连（typecheck/lint/build）通过；存量回填幂等。

## 红线
不碰统计/对账/导出/补桩口径；不动 P0-302 排序与 P0-137 实际安装日期口径；不动 P0-249 地址白名单；真实订单数据禁入文书（脱敏样例）；单轮交付三件套缺一=未交付。

## 基线
main @63f1f91ecb（发书时）；分支 task/2026-12-22-P0-304-time-remark-isolate（基于 main 建，禁 force push）。

## 记录
- 2026-12-22 监理签发（甲方六连令：首页UI/只留时间/备注存住/存量整理/地址隔离/先跑后出）。
