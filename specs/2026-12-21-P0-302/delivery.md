# P0-302 完工时刻记录+已完成页按天倒序 · delivery

施工队窗口 交付 2026-12-21 ｜ 依据：specs/2026-12-21-P0-302/TASK.md（基线 main@09d0705e，接单翻牌 6134bb2 施工中后交付）｜ 分支 task/2026-12-21-P0-302-completion-datetime

## 更新说明
点完工记时刻（月-日 时:分），已完成页按天倒序（今天在上）、同一天内完工晚的排前面；卡片完工时间显示精确到分钟。

## 载荷（恰 5 文件）
1. types/order.ts：Order 增可选字段 completionDateTime?: string（YYYY-MM-DD HH:mm 本地时区；可选字段，无时刻老单天然回退）。
2. orderStore.ts：completeOrder（点完工唯一出口）记 completionDateTime（本地时区内联格式化，紧跟 completeDate，P0-228 注释不动）。
3. useOrderList.ts：sortBy==='completeDate' 分支——天级倒序（resolveDoneDate 天回退口径不变）+同天按 completionDateTime HH:mm 倒序；无时刻同天返回 0 走稳定排序。
4. OrderCard.tsx：完工行有 completionDateTime 显示「月-日 时:分」优先，无字段回退原 actualInstallDate MM/DD（原行保留）。
5. releaseNotes.ts：头插 P0-302。

## 验收实证（runner esbuild+node，脱敏样例，4/4 全过）
1. completeOrder 落库时刻格式 ^YYYY-MM-DD HH:mm$ 且为本地时区（实测 23:01）✓
2. 四单混合（12-21 09:15 / 12-21 14:30 / 12-19 / 12-20 无时刻）→ 排序 b,a,d,c=天级倒序+同天晚在前 ✓
3. 同天无时刻单 E 不掉队不炸、回退链 resolveDoneDate 口径零变化 ✓
4. 修真 bug 两处：①排序方向初版反了（最老在前）→ 已改 desc 方向；②types 字段误插 OrderFilter+漏 ? 号 → 已修正。
5. build 三连过。

## 双断言
- 载荷恰 5 文件==任务书范围；actualInstallDate 回退链/统计/对账/导出/导入零触碰。
- sha256（推送前本地，回拉可复对）：
- 1d0228bd6bfdfc8de042f26bbc43b6fdb09dc47a250df19cac0f4979324dc6dc  src/types/order.ts
- 505842116c3587730a3a6771be347e5ef10dc122aa067c6f6705b041a7588543  src/stores/orderStore.ts
- e179cf35ed9750f21cb86be3990baf6ed38ab559cbd07c2b9b725fb595113caf  src/features/order/hooks/useOrderList.ts
- 2e8c8e8b51fbe8cca4743ecb9aad73e3b5115b868dcde6b0eb689fabe788953f  src/features/order/components/OrderCard.tsx
- e944261892d51c8ad2fbd25890fc31c582fb6a90dc64f6de3bc6ab343595aede  src/constants/releaseNotes.ts

施工队窗口 · 交付完毕
