# P0-271 交付书：0米胶囊醒目化
任务书：.monkeycode/specs/2026-12-04-P0-271-zero-meter-highlight/TASK.md
## 载荷（与任务书范围一致，恰1文件）
- src/features/order/components/OrderCardTags.tsx（PackageMetersTag 非编辑态 style 三分支，isZero 置顶）
## 自查实证清单
1. 等于0才变色：isZero = value!=='' && isFinite && ===0；'0'/'0.0' 命中红底白字（#dc2626/#fff）；'30'、''、'其他' 走原分支（diff +4/-1 行）。
2. tsc 0 错误 / vite build 通过 / build-check 后置通过（同上实跑）。
3. 不碰 commit 判定（R1 范围）、不碰其它槽位（git diff 基线仅该 hunk）。
