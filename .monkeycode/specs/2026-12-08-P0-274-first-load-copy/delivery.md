# P0-274 交付书：首次加载复制失效修复（SW claim 竞态加固）
任务书：.monkeycode/specs/2026-12-08-P0-274-first-load-copy/TASK.md
## 载荷（与任务书范围一致，恰1文件）
- src/features/order/components/OrderCard.tsx（copyToClipboard 改三层兜底，+15/-10）
## 自查实证清单
1. 三层顺序：write → legacy(textarea+focus+setSelectionRange) → 400ms 重试 write 一次；终败 toast.error，成功 toast.success+hapticVibrate，P0-269-C 可见性保留。
2. tsc 0 错误 / vite ✓ / build-check 后置通过（npm run build 实跑）。
3. 越界自查：三调用点（L171 点按/长按/水印 L341）零改动；sw.js/main.tsx 未碰；其它组件 writeText 不在本单。
