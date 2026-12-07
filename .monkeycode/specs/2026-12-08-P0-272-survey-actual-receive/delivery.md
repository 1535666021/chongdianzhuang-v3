# P0-272 交付书：勘测实收全链生效
任务书：.monkeycode/specs/2026-12-08-P0-272-survey-actual-receive/TASK.md
## 载荷（与任务书范围一致，恰3文件）
- src/shared/utils/orderCalc.ts（新增唯一出口 resolveFinalCustomerReceive，+12）
- src/features/order/hooks/useCompletion.ts（import + L311 包新出口，+7/-2）
- src/features/order/pages/OrderComplete.tsx（实收框勘测锁定，+2）
## 自查实证清单
1. 优先级实证：resolveFinalCustomerReceive——surveyActualReceive 有限且>0 → 终值；否则 override（含0，与原 ?? 语义一致）→ 终值；否则政策应收。
2. tsc 0 错误 / vite ✓ / build-check 前置+后置通过（npm run build 实跑）。
3. 越界自查：useScript.ts（吃 form.customerReceivable 自动同源）、reconcile.ts（吃 order.customerPrice 自动跟）零改动，与任务书边界一致。
