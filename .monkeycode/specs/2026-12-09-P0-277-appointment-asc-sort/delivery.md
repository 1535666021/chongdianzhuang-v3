# P0-277 交付书：已预约页按确认预约时间升序（今天置顶/过去沉底）
任务书：.monkeycode/specs/2026-12-09-P0-277-appointment-asc-sort/TASK.md
## 载荷（与任务书范围一致，恰1代码文件）
- src/features/order/hooks/useOrderList.ts（sortOrders 的 appointmentDate 分支整体替换为甲方规则，+14/-9）
## 自查实证清单
1. 规则实证：①过去单（to<today）沉底；②今天及未来按 to 升序（今天自然最前）；③同日 SLOT_ORDER 上午0<中午1<下午2<晚上3，未识别=9；④同日期同时段区间单在后（保 P0-157-158）。
2. 清理实证：原"今日置顶"特判与数字分支内 appointmentDate 死代码块（TS 收窄 no overlap）一并清除，区间次级键上移至专属分支。
3. 隔离实证：getSortValue/businessTime/completeDate/customerName/createdAt 分支零改动。
4. tsc 0 错误 / vite ✓ / build-check 前置+后置通过（本地 npm run build 实跑）。
