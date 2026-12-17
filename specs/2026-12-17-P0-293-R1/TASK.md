# P0-293-R1 台账对账 xlsx 静态打包 · 任务书（返修单）
# 监理签发 2026-12-17 ｜ 基线 main@90d0d8e5c2 ｜ 已销号再增补→新建 R 单（纪律）

施工队接单后第一步：依次读取 .monkeycode/MEMORY.md、.monkeycode/RULES.md、.monkeycode/PLAYBOOK.md（三读，缺一不动手），确认目录规范、接口约定、红线约束与历史教训后再编码。环境上下文统一以 .monkeycode/CONTEXT.md 为准。

一、问题（甲方 12-17 13:09 真机实证）
台账对账弹窗上传文件后永久停在「解析中…」。真机网速 3KB/s。根因（监理逐行实证）：LedgerReconcileModal.tsx:118 `await import('xlsx')` 懒加载——点击上传才走网络下载 xlsx chunk（数百 KB），import() 无超时、弱网龟速即卡死。解析器 parseLedger.ts 全文件无死循环、handleFile 有 try/finally 不卡状态（均实证），问题唯在此一行。

二、实现要求（一行手术）
1. LedgerReconcileModal.tsx：顶部静态 `import * as XLSX from 'xlsx'`（与 settings/lib/reconcile.ts:3 先例一致），删除 L118 动态 import 行；handleFile 内直接使用 XLSX。
2. parseLedger.ts 的 XLSXMod 类型签名保持不变（typeof import('xlsx') 与静态导入类型兼容），禁改解析逻辑。
3. 取舍理由（甲方弱网环境定案）：PWA 由 SW precache 全量缓存，静态打进主 chunk=部署时一次下载、此后永远本地，点开即用；懒加载省的首屏体积在「点按钮卡两分钟」面前无意义。
4. 红线：不动解析/比对/弹窗任何其他逻辑；不动 P0-294 成果。

三、验收标准
1. build 三连过；主 chunk 增大仅 xlsx 体积，dist 文件清单 xlsx 不再单独成 chunk。
2. 离线（DevTools offline）状态下打开对账弹窗并上传样例 xlsx：解析成功（静态打包后资源全在 SW 缓存，离线可用）。
3. 脱敏样例复跑 P0-293 原验收 1-7 不回归。

四、交付要求
1. 分支：task/2026-12-17-P0-293-R1-xlsx-static，基于 main@90d0d8e5c2。
2. 单轮交付：编码→build 三连→推送→回拉→翻牌「已交付@SHA 待验」。
3. 文书：specs/2026-12-17-P0-293-R1/delivery.md（text 代码块一次性完整）。
4. 施工队只交付，部署归核验窗：待甲方口令「启动核验/合并/部署 P0-293-R1」。

监理窗口 · 签发完毕
