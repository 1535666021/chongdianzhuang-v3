# P0-281 交付书：虚拟滚动锚定（保存后点击失效根治）
任务书：.monkeycode/specs/2026-12-11-P0-281-virtual-scroll-anchor/TASK.md
## 载荷（与任务书范围一致，恰1文件）
- src/features/order/hooks/useVirtualRows.ts（anchorRef/rowsRef 声明 + measure 锚定捕获 + rows 快照与 useLayoutEffect 补偿 + import，+18/-1）
## 自查实证清单
1. 结构实证：锚定捕获在行高变化回写与 setVersion 之前；补偿在 useLayoutEffect（DOM 提交后同步执行，无闪烁）；anchorRef 一次性消费后清空。
2. 口径实证：scrollTop 计算与窗口 rows 计算同一 scrollY 语义（减 listTop 换算）。
3. 越界自查：渲染结构/DOM/窗口化逻辑/阈值一行未动；OrderCard/OrderList 未碰；<100 单全渲染路径零变化（锚定仅在 measure 检测行高变化时触发）。
4. tsc 0 错误 / vite ✓ / build-check 前置+后置通过（precache+dist/sw.js 生成正常）。
## 复验要点
① 行高不变时 anchorRef 不触发（无多余滚动）；② 行高变化时视口第一行内容位置保持；③ 低于 100 单全渲染行为零变化；④ 连续多次保存不叠加错位（锚点一次性消费）。
