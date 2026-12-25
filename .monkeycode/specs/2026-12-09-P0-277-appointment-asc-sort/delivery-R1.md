# P0-277-R1 交付书：无预约单沉底修复（打回返工）
打回令：.monkeycode/specs/2026-12-09-P0-277-appointment-asc-sort/return-R1.md
## 载荷（与打回令 A 条一致，恰1文件）
- src/features/order/hooks/useOrderList.ts（aPast 判空删除+key 空串护栏，+3/-3）
## 自查实证清单
1. 语义实证：aPast = aDate < today——空串恒真 → 无预约单归沉底组；key('')='9999-12-31' → 沉底组内排最尾（P0-106）；今天组内无空日期参与，升序/时段/区间逻辑零变化。
2. 越界自查：其余逻辑一行未动，SLOT_ORDER/区间次级/其它 Tab 分支保持。
3. tsc 0 错误 / vite ✓ / build-check 通过（本地实跑）。
