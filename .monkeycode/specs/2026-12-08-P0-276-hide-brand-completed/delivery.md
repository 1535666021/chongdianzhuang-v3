# P0-276 交付书：已完成页隐藏品牌胶囊
任务书：.monkeycode/specs/2026-12-08-P0-276-hide-brand-completed/TASK.md
## 载荷（与任务书范围一致，恰2文件）
- src/features/order/components/OrderCardTags.tsx（hideBrand prop+品牌槽位条件渲染，+3/-1）
- src/features/order/components/OrderCard.tsx（传参 hideBrand={isCompleted}，+1）
## 自查实证清单
1. 语义实证：hideBrand 时品牌槽位（BrandTag 与"缺 品牌"提示）整体不渲染；slots.brand 取值逻辑未动，不影响编辑入口。
2. tsc 0 错误 / vite ✓ / build-check 前置+后置通过。
3. 越界自查：功率/米数/平台/补桩槽位与 P0-271 红胶囊零触碰；P0-275 姓名复制零触碰；三 Tab 中仅已完成态传 true。
