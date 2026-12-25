# P0-298-R1 补桩修复·存量订单补抽 · delivery

施工队窗口 交付 2026-12-20 ｜ 依据：specs/2026-12-20-P0-298-R1/TASK.md（基线 main@3bb8333e，接单翻牌 74d5329 施工中后交付）｜ 分支 task/2026-12-20-P0-298-R1-backfill

## 更新说明
老单自动补资料：应用启动时对全部存量订单跑一次 D款补抽+广汽丰田品牌补全（每版一次、幂等），12-11 龙小类老单（备注"带D款桩"、brandName=丰田）发货行从此=「挚达 广汽丰田 D款装 1台」。

## 载荷（恰 3 文件）
1. backfillDuanKuan.ts（新）：plan（纯函数，幂等跳过已是目标值的单）/ apply（orderStore 合并更新）/ runOnce（MIGRATION_KEY=cdz_migration_duan_kuan_backfill_v1，每设备每版一次；backfillBrand 先例同构）。口径严格按书：①subBrand 空且备注/原文命中 /带?([A-Za-z0-9]款)桩/→回填；②brandName==="丰田"且原文含"广汽丰田"→修正；禁泛化。
2. App.tsx（改）：启动维护 effect 内 schedule 链追加 runDuanKuanBackfillOnce（toast 静默报数）。
3. releaseNotes.ts（改）：头插 P0-298-R1。

## 验收实证（runner esbuild+node，脱敏样例，6/6 全过）
1. 脱敏老单（rawText 含"挚达广汽丰田 带D款桩"，brandName=丰田、subBrand 空）→ 补抽后 subBrand=D款、brandName=广汽丰田；发货行=「挚达 广汽丰田 D款装 1台」✓
2. 幂等：二次 plan 明细=0 ✓（MIGRATION_KEY 每版一次双保险）
3. 回归：已有 subBrand（E款）不被覆盖；needsRestock 自备桩排除回归；不相关单零触碰 ✓
4. build 三连过（前置→tsc 0 错→vite→后置）。
5. 施工自纠：App.tsx 挂钩首插锚点误中平台学习 effect 的 `.map` 回调闭合（方法链被截断、tsc 两错），已清除错插块并挪回维护 effect schedule 链后复跑通过。

## 双断言
- 载荷恰 3 文件==任务书范围；needsRestock 自备桩排除/发货行格式/新单解析路径/P0-299/300 全零触碰。
- sha256（推送前本地，回拉可复对）：
- 6d1cb7db437c500999bb5786cc67344b80785f042d75e1f28afbaf837cab7e99  src/shared/dataFix/backfillDuanKuan.ts
- 300d034b3313ba0a26d4d3acaa6e731a4abd75f09e373308c99f5d0b5a123659  src/App.tsx
- 80ff6e0a09a7c13828a622eb097e04779da1c0b36e822a101be2f761b4673e03  src/constants/releaseNotes.ts

施工队窗口 · 交付完毕
