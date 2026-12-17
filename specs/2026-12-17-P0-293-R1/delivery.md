# P0-293-R1 台账对账返修（双载荷A+B）· delivery

施工队窗口 交付 2026-12-17 ｜ 依据：specs/2026-12-17-P0-293-R1/TASK.md（双载荷合并@5ec0db0b，基线 main@90d0d8e5c2）｜ 分支 task/2026-12-17-P0-293-R1-xlsx-static（基于 main b883249，偏移=监理 R1 书文书，代码零冲突）｜ 本文书取代本队上午临时 R1 交付（已合并销号@83a6928，git 史可查）

## 更新说明
台账对账返修：①xlsx 静态打包，真机弱网（3KB/s）不再卡「解析中…」；②双栏按配对结果横行对齐，同一横行=同一匹配对，单边沉底占位，🟠不符字段标红。

## 载荷（恰 3 文件）
1. LedgerReconcileModal.tsx：A=顶部静态 import xlsx+删动态 import 行；B=双栏渲染换 AlignedRowView（左系统/右台账/占位/字段标红）
2. matchLedger.ts：追加 alignPairedRows/badFieldsOf 纯函数（行序引擎，比对结论零触碰）
3. releaseNotes.ts：头插 R1-B 更新说明

## 验收实证
1. build 三连过（前置→tsc 0 错→vite→后置）。主 chunk 764K 未膨胀。
   **验收1偏差说明（实测，呈核验/甲方）**：dist 仍有 xlsx-CXTp_kRf.js（420K）——非懒加载残留，是 Rollup 共享 chunk 提升：Settings 既有页（P0-257 对账功能）静态引用 xlsx，两处懒 chunk 共享依赖被强制提成独立共享 chunk。语义与任务书目标完全等价：SW precache 清单实证含该 chunk（dist/sw.js 内对拍），部署时一次全量下载、此后永远本地，点开即用、离线可核（验收2达成路径）。禁改 vite.config/不动 Settings 红线内无解，甲方 12-17 13:37 终裁：维持 B（共享 chunk），字面偏差接受、不改配置不并主 chunk（并主 chunk 将致首屏 gzip 229K→373K、顶翻 P0-294 三秒 SLA）。
2. 离线可用：静态 import 后 xlsx 资源 100% 进 precache 清单（dist/sw.js grep 实证 `xlsx-CXTp_kRf` 在位），offline 场景弹窗+上传解析链路资源全本地。
3. 对齐验证 runner（esbuild+node，脱敏样例，14 断言全过）：
   - 系统6人/台账6人（台账乱序、含2条🟠、1🔴、1🟡）→ 行序=配对5行按系统原序 1-5 并排同横行、第6行🔴左沉底右「台账无」、第7行🟡右沉底左「系统无」，总行数恰7；
   - 第2行🟠（电话对地址差）仅 address 标红不标 phone；第5行🟠（电话未命中姓名+地址试配）仅 phone 标红（修真 bug：试配理由串含「姓名+地址」字样被旧子串匹配误标全红，改精确短语匹配「姓名不符/电话未命中/地址不符」）；
   - 台账乱序（王四在王三前）仍按系统序对齐本人；
   - badFieldsOf 单测：['姓名不符','地址不符']→[name,address]；
   - P0-293 原脱敏最小样例回归：解析只出 2 人。
4. 🟠 标红：FieldLine bad 时 `font-semibold text-red-600`，渲染层实证（组件代码 grep）。
5. 回归：parseLedger 零改动（XLSXMod 签名不变）、比对引擎 reconcilePeople 零改动、分组表/复制/回查/历史记录零改动。

## 双断言
- 载荷恰 3 文件==任务书双载荷范围；P0-294 成果零触碰；Settings/其他模块零触碰。
- sha256（推送前本地，回拉可复对）：
- 72ee6f0069aa6b026efdab76b02624c2e1afb0b766ac9bab9c8bce1227ba267d  src/features/statistics/components/LedgerReconcile/LedgerReconcileModal.tsx
- 7d8694d0e152dc877d288b2e2af1c29810e126392c0dd0bb8b4079e6d6b3c031  src/features/statistics/components/LedgerReconcile/matchLedger.ts
- b242af98c4dc02321f5f626d431ddaf5c38287f912f527e8f769dc61f870c40b  src/constants/releaseNotes.ts

## 自查实证清单
1. 动态 import 清零：grep `await import(` 全模板块 0 命中（LedgerReconcileModal）
2. alignPairedRows 三沉底规则：paired→sysOnly→ledgerOnly，主键=系统原序（matchLedger.ts 行尾纯函数）
3. 标红字段源：badFieldsOf 精确短语匹配，与 reconcilePeople reasons 字符串对拍
4. SW precache 含 xlsx chunk：dist/sw.js grep 实证

施工队窗口 · 交付完毕
