# P0-284-R1 交付书：双表键名兼容（打回返工）
打回令：.monkeycode/specs/2026-12-11-P0-284-material-snapshot-refresh/return-R1.md
## 载荷（恰1文件）
- src/features/order/hooks/useCompletion.ts（initFormMaterials sp 加 addon?.customerPrice 兼容，+1/-1）
## 返工项落实
A. sp 兼容双表键名：addon?.settlementPrice ?? addon?.customerPrice ?? m.unitPrice（batch表settlementPrice/挚达·五菱表customerPrice 均生效，快照价最后兜底）；cp 走查一致（cp=表成本，无双键问题）。
B. 裁定A覆盖实证：L114 src = order.materials || order.survey.estimatedMaterials——勘测单首次完工（order.materials 空）已回退到 estimatedMaterials 并经表价优先 initFormMaterials，与修改页同一 sp 链，天然同源。
## 回归六项自证
1. ①修改页：batch表 settlementPrice 60→100，sp=100 ✓
2. ②修改页：挚达/五菱表 customerPrice 100（settlementPrice 无值），sp=100 ✓（R1 修复点）
3. ③双方均无值：回退快照 unitPrice ✓
4. ④表成本覆盖：cp=表 costPrice ✓
5. ⑤中性对照：表价=快照价，零 diff ✓
6. ⑥勘测单首次完工：estimatedMaterials 路径同样表价预填 ✓（L114 回退链）
7. tsc 0 错误 / vite ✓ / build-check 前置+后置通过。
