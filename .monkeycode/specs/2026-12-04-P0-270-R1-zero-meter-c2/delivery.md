# P0-270-R1 交付书：卡片就地编辑0米放行（补丁单）
任务书：.monkeycode/specs/2026-12-04-P0-270-R1-zero-meter-c2/TASK.md
## 载荷（与任务书范围一致，恰1文件）
- src/features/order/components/OrderCardTags.tsx（PackageMetersTag.commit 判定 n<=0→n<0）
## 自查实证清单
1. 判定放行0：OrderCardTags.tsx commit() `if (!Number.isFinite(n) || n < 0) {` —— 0 通过，负数/NaN 仍拦，文案不变（diff +1/-1 行）。
2. tsc 0 错误 / vite build 通过 / build-check 后置通过（npm run build 实跑输出 "✓ built"+"[BUILD CHECK] 后置检查通过"）。
3. 越界自查：除上述1行判定外 0 改动（git diff 基线仅该 hunk）。
