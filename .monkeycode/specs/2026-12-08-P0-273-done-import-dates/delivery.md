# P0-273 交付书：完工/导入日期两行双色放大
任务书：.monkeycode/specs/2026-12-08-P0-273-done-import-dates/TASK.md
## 载荷（与任务书范围一致，恰1文件）
- src/features/order/components/OrderCard.tsx（小字区改两行双色放大，+6/-4）
## 自查实证清单
1. 结构实证：外层 fontSize 13/lineHeight 1.5 去统一灰；完工行 #16a34a+fontWeight 600 条件渲染；导入行 #6b7280 恒渲染；日期取值口径（slice/toLocaleDateString）零改动。
2. tsc 0 错误 / vite ✓ / build-check 后置通过。
3. 越界自查：git diff 基线仅该 hunk，状态胶囊/按钮区零触碰。
