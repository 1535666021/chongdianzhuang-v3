# P0-304 期望安装时间提炼 + 原始备注存留 + 地址污染隔离 · delivery

施工队窗口 交付 2026-12-22 ｜ 依据：specs/2026-12-22-P0-304/TASK.md（基线 main@63f1f91 发书；接单翻牌 b274136 施工中后施工）｜ 分支 task/2026-12-22-P0-304-time-remark-isolate

## 更新说明
订单里的期望上门时间（如12.25-12.26）自动提炼显示在卡片醒目位置；原始备注全文留存一个字不丢；地址有问题的订单自动进「地址待整理」单独分组，修好后自动回正常列表。

## 施工中对任务书的勘正与扩围（三处，均实证驱动）
1. **「name 命中地名（REGIONS）」语义勘正**：REGIONS 是业务区域表（安庆/合肥/其他），不含区县名。地理命中改「区县市省后缀正则 + REGIONS」双判（迎江区实证）。
2. **tab 分列守卫截胡扩围**：任务书锚点 L265 compact 路径，实跑 12 段中凡 CGN/ORA/BYDAH 前缀单号块全部被 tryTabColumnParse（P0-279 守卫优先）截胡——compact 增强一行未执行。处置：p0286 路径同标 treatment（地址污染 token 清洗+期望时间提炼），并对非 tab 全路径（wanbang/sane 早退/三级兜底）加 fillExpectTime 兜底，两路由全覆盖。
3. **修真 bug①②（施工中实证）**：①p0286 电话正则 `1\d{10}` 无左边界，把 ORA/BYDAH 长单号内「1 开头数字段」误判电话→块从中截断→orderNo 恒空（监理实证 orderNo 空之根因）；修 `(?<![A-Z0-9])`。②p0286 stop-word「电表」截断把日期 token 残进地址；地址 token 清洗扩剔 COMPACT 非地址 token。③隔离锚点「单/号/元/室」与 prose 撞字（"这**单**地址…"）致整段原文漏检，锚点改 镇/乡/村/路/街/巷/楼/栋。

## 载荷（11 文件，+244/−14）
1. parser-engines.ts（+99/−13 核心）：extractExpectTime（M.D 区间/单日、权益到期 YYYY-MM-DD、约N周，一单多值取第一，原样文本）+isWholeParagraphAddress+isPollutionToken+fillExpectTime+markAddressIsolate（GEO_NAME_RE 地名后缀）五助手；丢弃行 rawRemark 留痕（服务时间噪声/400热线/三联行/电话守卫/VIN守卫误杀回补）；cleanCompactAddress 返回 removed[]+扩剔工单号（CGN/ORA/BYDAH/HW/≥12位）与渠道词（等桩/商城订单/自动派单）；compact 块 rawRemark 组装+时间窗提炼；p0286 单号前缀+电话边界+地址清洗+rawRemark+期望时间；parseBlock sanity/期望时间双前置（tab/legacy/sane/wanbang 全覆盖）。
2. parser-core.ts：ParsedOrderItem +rawRemark/_addressIsolate/appointmentDateSource；emptyItem 同步。
3. types/order.ts：Order +rawRemark/addressIsolate/appointmentDateSource('expect')。
4. parser.ts：parsedItemsToOrders 映射三新字段。
5. OrderCard.tsx：备注行后「预约安装时间 XX」醒目行（Calendar 图标，有值才显、只显时间，甲方16:10令）。
6. OrderList.tsx：隔离单剥出正常流+顶部「地址待整理(N)」独立分组（已完成页不隔离）。
7. addressIsolate.ts（新）：needsAddressIsolate 派生判定——修复 orderNo/姓名/地址后自动回正常区；唯 rawText 缺失存量单靠存储标记。
8. backfillExpectTime.ts（新）：存量回填 plan/apply 分离+MIGRATION_KEY 幂等+单单隔离（P0-298-R1 模式）；rawText 缺失单→addressIsolate 人工处理位。
9. App.tsx：启动链挂载（P0-298-R1 之后=时序在 purge 之后）。
10. repository.ts：purgeLegacyAppointmentDates 对 appointmentDateSource==='expect' 豁免一行（**冲突处置点**：P0-229-R2 每启清空 appointmentDate，不豁免则本单回填次日即被清——任务书未点名，处置已落 delivery 呈甲方/核验终裁）。
11. releaseNotes.ts：头插一条。

## 验收实证（esbuild+node 对拍真实 parseBlock，脱敏样例 26/26 全过）
- A 组（期望时间）：compact 路径 appointmentDate=12.25-12.26 原样/地址无时间词/怀宁归一/rawRemark 含时间窗+电表/source=expect/健全不隔离；多单取第一窗（权益到期不抢）；CGN 前缀 tab 截胡路径同样提炼。
- B 组（欧拉）：ORA+INS 单号提取成功；括号备注 remark+rawRemark 双留存；健全不隔离。
- C 组（崩溃型）：BYDAH 长单号提出；整段原文地址进隔离（parsedItemsToOrders.addressIsolate=true）。
- D 组（杨柳回归）：健全单 sane 早退不隔离、地址完整、无期望时间不硬造。
- E 组（污染清洗）：尾混工单号/渠道词剔出地址。
- F 组：人名=地名（迎江区）进隔离。
- G 组：三新字段映射全对；H 幂等：回填目标单已有值不重复补。
- build 三连过（build-check 前置→tsc 0 错→vite build→后置检查，rc=0）。

## 自查实证清单（核验抽查用）
1. 期望时间提炼：parser-engines L272 extractExpectTime + L336-341 compact 组装 + fillExpectTime 两处调用（parseBlock L869/L895）。
2. rawRemark 留痕：parser-engines 丢弃行四分支（grep "P0-304：守卫丢弃行留痕"）+ compact removed.join + tab 路径 L804。
3. 隔离判定：markAddressIsolate（L858 区）+ OrderList isolateOrders/normalOrders 两 useMemo + 顶部分组 JSX。
4. purge 豁免：repository.ts L124 `if (o.appointmentDateSource === 'expect') return`。
5. 存量回填：backfillExpectTime.ts plan/apply/runOnce 三段式 + App.tsx 挂载点（P0-298-R1 schedule 之后）。
6. diff 面恰 11 文件零越界（上方清单）；统计/对账/导出/补桩/P0-302 排序/P0-137/P0-249 白名单零触碰。
7. 回拉对拍：远端分支 SHA==本地 2c3c923；11 文件经 GitHub API 真回拉 sha256 全等（见下）。

## 双断言
- 载荷恰 11 文件==任务书范围+PLAYBOOK 强制件；红线全守（grep diff 可复）。
- sha256（本地==GitHub API 回拉，已实测 PASS）：
- fd3647b77ab2eb1c9913406814c3c1adf182985c48ce826bc7b49e40e78bdbd6  src/App.tsx
- 87330bcb7a5544fec9374232f364265a700827fed0336c03b469fe5c6d32d60d  src/constants/releaseNotes.ts
- 9d884f93c35aad7026fb6e85f6543ca0cb9b1b25fb0048b037d71bb8f2ae444f  src/features/appointment/repository.ts
- 2e261a88aec9b491d83541f7803042e86ed2921ca1b7b6094f4d22d490360efd  src/features/order/components/OrderCard.tsx
- 0cc134e2d83bdca9cdd518932e200012cb0c9d6d864b76778bc332f02c1f5f4f  src/features/order/pages/OrderList.tsx
- dc5d3e7ec34f8d3868f2e1d220c2b9a3940977ca59fa0f3c4c42c345ec121ba0  src/lib/parser-core.ts
- 440c08f5d3b024eddf7cfc4de080bdd2c76112811f58bd47a4e12f678c9c9e67  src/lib/parser-engines.ts
- 8aa3b93924f5a69f2f72607825d3e7afe8b1e14e5531c656e8bd292938ea9b1b  src/lib/parser.ts
- 7108d6ab94713dcf421d0519e2ae95521c7aabee5f94473ead2571d1a04a838b  src/shared/dataFix/backfillExpectTime.ts
- 7fcfe48d84d36e253c83ac4cef5e0d1de60a11e26992d076e4ca96c71185982d  src/shared/utils/addressIsolate.ts
- 171fafd5c142f1362ecd6c1b343fa9aeca60b730260a27d66a623b0944020130  src/types/order.ts

施工队窗口 · 交付完毕


## 监理增补响应（12-22 17:55 甲方定盘「双轨跑」，增补笔 0015d88）
1. **纯增量校验**：本单未替换/未下线任何老解析模块；新轨字段（rawRemark/addressIsolate/appointmentDateSource）完全独立成列，老轨输出结构（remark/address/orderNo 等字段存续）不变，可直接挂后续「双轨对拍闸」。
2. **与原书①④⑥的关系**：增补「老引擎输出行为一字不变」与原书①（appointmentDate 提炼）④（地址污染清洗）⑥（ORA 单号提取）存在字面张力——三者均为原书点名项且由监理实证背景（12 单实跑）驱动，故按原书落实；其中④⑥只影响「原先解析错误的块」（旧输出本为污染/空值），对老引擎可正确解析的块**输出逐字不变**（对拍 D 组杨柳回归实证）。若有违甲方定盘本意，请示下，可秒级回退④⑥为纯增量形态。
3. **存量回填对拍一致**：回填只补缺（appointmentDate/rawRemark 为空才写），不改写任何老字段已有值；幂等二次跑结果不变（对拍 H 组）。
