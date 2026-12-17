# P0-293-R1 台账对账·系统侧仅已完成参与核对 · delivery

施工队窗口 交付 2026-12-17 ｜ 依据：TASK.md 三.e 增补修订（甲方 12-17 11:54 令，监理落仓@d1f7c8c）｜ 分支 task/2026-12-17-P0-293-R1-completed-only（基于 main 61eb0a18d1）

## 更新说明
台账对账系统侧名单只保留已完成订单——对账只对干完的单，待办/已预约一律不参与。

## 载荷（恰 2 文件）
1. LedgerReconcileModal.tsx：sysList 过滤条件追加 `o.status === '已完成'`（位于 companyHit 与 getOrderBusinessDate 月过滤之前，三条件并联）
2. releaseNotes.ts：头插一条 R1 更新说明

## 实证
- 过滤行在位：`o.status === '已完成' && companyHit(...) && getOrderBusinessDate(o).startsWith(month)`（grep 实证）
- build 三连过：前置 build-check→tsc 0 错→vite build→后置 build-check 全过
- 语义走查：🔴🟡🟠✔ 四组输入源即 sysList，已完成过滤后待办/已预约单不进任何组；台账解析与比对引擎零改动（matchLedger/parseLedger 未碰）

## 双断言
- 载荷恰 2 文件==增补范围；P0-293 原交付其余文件零触碰。
- sha256（推送前本地，回拉可复对）：
- e67418b1a9caf239e3c66262a012f2965ce31fcc631d423a67ef4dca60e9c59a  src/features/statistics/components/LedgerReconcile/LedgerReconcileModal.tsx
- d53168df8262686e458d03f73dde4a54e747c5280911313b7e450e56d14cd7c9  src/constants/releaseNotes.ts

## 流程备注（呈甲方裁定）
原书已销号后再增补按 RULES 应新建 R 单；本次监理直接修订原 TASK 并记看板「增补@d1f7c8c5」。本队按 R1 惯例交付（R1 目录+独立分支），不覆盖原 delivery，流程责任不在施工队。

施工队窗口 · 交付完毕
