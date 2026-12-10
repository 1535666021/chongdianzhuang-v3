# P0-283 交付书：复制原文成功即关弹窗
任务书：.monkeycode/specs/2026-12-11-P0-283-copy-close-modal/TASK.md
## 载荷（恰1文件1行）
- src/shared/components/RawTextModal.tsx（copy() 成功路径追加 onClose()，+1）
## 自查实证
1. 成功路径：writeText 成功 → toast.success → onClose（弹窗即关）；失败路径：toast.error 不关窗。
2. 遮罩/X/关闭按钮 onClose 逻辑零改动。
3. tsc 0 错误 / vite ✓ / build-check 后置通过。
