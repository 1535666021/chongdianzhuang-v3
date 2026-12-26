# P0-293 台账对账工具 · delivery

施工队窗口 交付 2026-12-17 ｜ 基线 main@6664c65b0a（推分支时 main HEAD 已漂至 6bb8d962，领先4笔全是文书零代码：WINDOW-SYNC×1+TASK×2+本看板行；代码零冲突，分支从 HEAD 起）｜ 分支 task/2026-12-17-P0-293-ledger-reconcile

## 更新说明
统计页新增「台账对账」：上传师傅台账 xlsx 本地解析（懒加载），双栏对比只核人——✔对上/🟠信息不符/🔴台账少了（一键查原始记录）/🟡系统少了；少了的人直接带完整工单列（日期/姓名/电话/地址/作业项目/品牌/单号），整组 TSV 复制发会计；记住每次核对记录，开弹窗自动定位最后已核月份的下一月。全程零金额。

## 载荷清单（与任务书范围对拍：6 文件，与 sha256 对拍见末节）
1. src/features/statistics/components/LedgerReconcile/parseLedger.ts（新增）
2. src/features/statistics/components/LedgerReconcile/matchLedger.ts（新增）
3. src/features/statistics/components/LedgerReconcile/ledgerReconcileStore.ts（新增）
4. src/features/statistics/components/LedgerReconcile/LedgerReconcileModal.tsx（新增）
5. src/features/statistics/pages/Statistics.tsx（导出绿钮旁加「台账对账」入口+渲染弹窗，其余行零改动）
6. src/constants/releaseNotes.ts（头插一条更新说明）

## 任务书要点落实
- 三/四件拆分、目录锁定 src/features/statistics/components/LedgerReconcile/，既有风格照抄（仿 ProfitDetailModal/Modal.css）。
- 系统侧取数：activeOrders（回收站/隔离箱排除）+ companyHit 公司过滤 + getOrderBusinessDate 唯一入口月过滤（orderCalc.ts，未另写日期逻辑）。
- 台账解析：全 sheet 遍历、/月/正则提月（阿拉伯+中文数字「五月台账」均认）、表头行认列（姓名/用户姓名+电话锚）不认列号、重复表头行跳过、姓名为空跳过（合计行）、遇「销售明细表」停止、cellDates:true 日期、清洗（姓名/地址去全角空格、姓名去*、电话去空格/尾.0/只留数字）。
- 比对：宽身份=order.phone+原文全部11位号；✔=电话命中+姓名命中+地址通过；🟠=电话命中但姓名/地址存疑，或电话未命中按姓名+地址试配；🔴=系统有台账无（仅🔴组可「查原始记录」：原文11位号+姓名写法回搜台账，命中红字提示疑似同人并排显示，甲方人工裁定）；🟡=台账有系统无。地址比对前剥「省市区县」字符防同城不同区被行政区划前缀误配。
- 历史记录：localStorage（cdz_ledger_reconcile_v1），只存比对计数，不存文件本体、零金额；月份自动=最后已核月+1，无记录默认上一自然月。
- xlsx 动态 import 懒加载（独立 chunk），主 chunk/统计 chunk 不驮 xlsx。
- 红线：全程零金额字段（parseLedger 只取 7 列无金额列；分组行无金额）；解析全本机。

## 验证实证（runner：esbuild bundle + node，脱敏样例，18 断言全过）
- 任务书脱敏最小样例（3月台账+重复表头+合计行+销售明细区块）：解析只出 2 人（王小明/李测试）✔
- 多 sheet 遍历（五月台账/9月账单/无表头杂项）=4 条、月份 5/9 正确、整月缺失自然跳过 ✔
- 表头列序不一致（电话在用户姓名前）+ 星号脱敏（马宏*→马宏）：认列不认位 ✔
- Excel 序列号 46031→2026-01-09 ✔
- 判定四组：✔正常命中1 / 🟠电话对地址差1 / 🔴系统单边1 / 🟡台账单边1 ✔
- 多号：系统单原文含第二电话、台账用第二电话→命中不判❌ ✔
- 多名：同一人两姓名写法（台账名出现在原文）→✔ ✔
- 🔴 回查：台账电话错一位+姓名同→疑似同人命中1；完全无关联→不提示；无原文订单字段拼接兜底 ✔
- 历史连核：store 同月覆盖+跨月追加（runner 外人工走查 modal 逻辑）✔
- 零金额：结果 JSON 无 customerPrice/serviceFee/platformFee/金额/profit ✔
- npm run build 三连过（前置 build-check→tsc 0 错→vite build→后置 build-check），xlsx 独立 chunk（xlsx-*.js）实证 ✔

## 双断言
- 载荷清单==任务书范围：恰 4 新文件 + Statistics.tsx + releaseNotes.ts 两改，双跑 diff 除载荷外 0 差异（ledgerTest 为本地临时 runner，未入库）。
- sha256 对拍见下节，推送后回拉再对拍。

## 载荷 sha256（推送前本地）
- 
f3729ebafbda673df8bd714209729710901e65c5feb75e7fc7660b256366e1ba  src/features/statistics/components/LedgerReconcile/parseLedger.ts- 3767c0e97b463689f169a8b0bb958ae908738d4365345c4cc16a12cba9b45efd  src/features/statistics/components/LedgerReconcile/matchLedger.ts- ad934e3d580ebe7da8bb14f8b261b546f83353bf3e765b3b47108bc63ac64986  src/features/statistics/components/LedgerReconcile/ledgerReconcileStore.ts- 1609258a401d44cc08167aa7cf930883447dce2c285fe177a5c12675f7d0b4dc  src/features/statistics/components/LedgerReconcile/LedgerReconcileModal.tsx- 9d7b2c1171242a06642b507748ef21d456b398dfb9c03522345688c698ec8201  src/features/statistics/pages/Statistics.tsx- 2d27a6baa7e7d9c60b3343b1bd95579508788008d3c61c0e7e4681d1251e9f32  src/constants/releaseNotes.ts

## 自查实证清单
1. 入口在 Statistics.tsx 导出绿钮下一行（台账对账蓝框钮），modal 传 activeOrders：Statistics.tsx:100（补丁后行号，见 diff）
2. 日期唯一入口 getOrderBusinessDate：LedgerReconcileModal.tsx sysRowCells + matchLedger 未自算日期
3. 🔴 回查仅 sysOnly 组：LedgerReconcileModal.tsx toggleRaw（result.sysOnly[idx]）
4. 懒加载：LedgerReconcileModal.tsx `await import('xlsx')`；dist 产物 xlsx 独立 chunk 实证
5. 零金额：parseLedger LedgerPerson 无金额字段；T5 runner 断言零金额关键词

施工队窗口 · 交付完毕
