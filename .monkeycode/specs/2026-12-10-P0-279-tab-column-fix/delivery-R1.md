# P0-279-R1 交付书：VIN_SEARCH_RE 加边界（打回返工）
打回令：.monkeycode/specs/2026-12-10-P0-279-tab-column-fix/return-R1.md
## 载荷（与打回令 A 条一致，恰1文件）
- src/lib/parser-core.ts（VIN_SEARCH_RE 加 (?<![A-HJ-NPR-Z0-9]) 前缀 + (?![A-HJ-NPR-Z0-9]) 后缀，/g 保留，+0/-1 行内修改）
## 三项回归自证（tsx 实跑）
1. ① 非 tab 单行文本含 17 位真 VIN（LVGFC1E73TG008308，前后空格）→ vin 命中 ✓（核验 runner 指定用例）；
2. ② 非 tab 单行文本含 20 位工单号（MP253215294407369801）→ vin = "" ✓（原打回项，修复生效）；
3. ③ 潘昭 tab 样本回归 → name=潘昭 / vin 空 / model=QQ / platform=苏宁，零退化 ✓。
4. tsc 0 错误 / vite ✓ / build-check 前置+后置通过。
