# P0-298 补桩两修（自备桩排除+D款补抽/发货行）· delivery

施工队窗口 交付 2026-12-20 ｜ 依据：specs/2026-12-20-P0-298/TASK.md（基线 main 35693338bd）｜ 分支 task/2026-12-20-P0-298-restock-rules

## 更新说明
补桩清单两修：①备注/原文带「自备桩/桩在客户家/客户自备」的自带桩单不再进补桩发货清单（手动标已补桩退出通道不变）；②备注独立行「带D款桩」自动抽出 D款（已有子品牌不覆盖），补桩发货单 D款行按「挚达 广汽丰田 D款装 N台」发、不输出功率段。

## 载荷（恰 3 文件）
1. restock.ts：SELF_SUPPLIED_PILE_KEYWORDS 模块顶常量数组；needsRestock 不再裸恒真（remark+rawText 双源命中即 false，P0-134 注释/签名/其余面保留）；buildRestockShipmentText D款行分支（sub 含"款"→无功率段），其余行逐字不变、分组 key 不动。
2. parser-engines.ts：DUAN_KUAN_RE=/带?([A-Za-z0-9]款)桩/ + extractDuanKuanFromRemark（幂等、不覆盖既有 subBrand），三引擎 5 处 return item 前插调用（只增不改既有抽法）。
3. releaseNotes.ts：头插 P0-298。

## 验收实证（runner esbuild+node，脱敏样例，11/11 全过）
1. 自备桩排除：备注「40米自备桩」「桩在客户家」、原文「客户自备」→ needsRestock=false；普通单/无备注单→true（恒真其余面零回归）；restockTargets 过滤自备桩单。
2. D款补抽：流式块「龙小平…挚达 广汽丰田\n带D款桩」→ subBrand=D款；KV 块备注「带A款桩」→ subBrand=A款。
3. 发货行：D款行=「挚达 广汽丰田 D款装 1台」且不输出功率段；普通行「挚达 广汽丰田 7kW 1台」逐字回归；功率缺失行「挚达 五菱 功率未填 1台」回归。
4. build 三连过（前置→tsc 0 错→vite→后置）。
5. runner 环境坑记录：import.meta.env 需 esbuild --define、storage 适配器需 localStorage shim（--banner），两条均按 PLAYBOOK 先例处理，未污染仓库。

## 双断言
- 载荷恰 3 文件==任务书范围；既有品牌/平台抽取/分组 key/五菱漏保逻辑零触碰。
- sha256（推送前本地，回拉可复对）：
- 00301475b3e7a958243e9a9eae5e3ef5790d6426c0cf71081591485a052ddebe  src/features/order/restock.ts
- 4d0311b63d71b5b2413f0cd7ac5373d0095f9d1a0bb84875653f398d31398691  src/lib/parser-engines.ts
- f39b46d54f1db4dcc53860f33eebdaa861d08ed950e59c04a4809d46825286b0  src/constants/releaseNotes.ts

施工队窗口 · 交付完毕
