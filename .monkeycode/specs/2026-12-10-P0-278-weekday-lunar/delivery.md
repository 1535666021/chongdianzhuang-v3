# P0-278 交付书：预约日期行加周几+农历
任务书：.monkeycode/specs/2026-12-10-P0-278-weekday-lunar/TASK.md
## 载荷（与任务书范围一致）
- package.json / package-lock.json（+lunar-javascript）
- src/shared/utils/lunarDate.ts（新建：weekdayCn/lunarCn，空串护栏）
- src/shared/utils/lunar-javascript.d.ts（新建：最小类型声明）
- src/features/order/components/OrderCard.tsx（预约日期行 displayText 后追加 +import，+1/-0 行改动）
- src/constants/releaseNotes.ts（+1）
## 自查实证清单
1. 农历实测样例（node 直跑 lunar-javascript）：2026-12-10→周四·农历冬月初二；2026-12-09→周三·农历冬月初一；2026-01-01→周四·农历冬月十三（以历算库为准）。
2. 渲染实证：appt.to 分支 displayText 后追加" {周X} · 农历X月X"；countdown 标签位置不变；"日期待补/未预约"分支与已完成页 CardDoneDateRow 零改动。
3. 隔离实证：useAppointment/displayText 未动（P0-160 唯一出口不受波及）；话术/对账零变化。
4. tsc 0 错误（含新 d.ts）/ vite ✓ / build-check 前置+后置通过。
5. 越界自查：无新目录（utils 内两文件）；src 结构未变。
