# P0-284 打回令 R1

签发：核验窗　日期：2026-12-11
单号：P0-284（修改页材料价表价优先）
结论：打回。返工后重新交付，重新走待验流程。**甲方边界裁定 A（勘测单首次完工亦按表价预填）已生效，随 R1 一并落实。**

## 通过项（返工须原样保留，复验对照）
- 任务书 A 表价优先结构逐字实现（sp/cp 两行的 ?? 兜底链）；build 三连过。
- runner 已实证：表价=快照价时无 diff；表内无此名保留快照原值；首次完工（order=undefined）→ [] 免疫；onEdit 添加材料链零改动；useScript/reconcile 红线零触碰（diff 恰 useCompletion.ts 一处）。

## 不符项（致命）
**核心品牌场景不修复——取值字段漏兼容双表结构**：
- addonMaterialsData 由两类表组成：batch7_比亚迪 等 14 张品牌表（键 settlementPrice 有真值，如 addon_294=80/addon_295=60）+ addonPrice_zhida_wuling.ts（挚达/五菱 25 项，键 **customerPrice** 有真值（zw-05=350 等），**无 settlementPrice 真值**）。
- 施工队实现 `sp = addon?.settlementPrice ?? m.unitPrice`：batch 表品牌（比亚迪等）→ 表价优先生效 ✓；**挚达/五菱订单经 findAddonMaterial 品牌定向命中 zw 项 → settlementPrice 为 undefined → 回退快照价——表价优先不生效**。
- 任务书验收 2 恰以五菱场景为甲方口径实证（"五菱等订单显示 60，表价 100"）——核心验收在挚达/五菱品牌上**无法达成**，此刻部署=把"看起来修了、实际没修"的版本推上线。

## 返工要求（锁定）
A. sp 取值改双表兼容：`addon?.settlementPrice ?? addon?.customerPrice ?? m.unitPrice ?? 0`（batch 表 settlementPrice 优先、zhida_wuling 表 customerPrice 兜底、快照价最后）；cp 链同步核对（costPrice 两表都有，预计不动）。
B. 回归自证（附 delivery-R1）：①比亚迪 batch 项——快照 60/表 settlementPrice 80 → sp=80；②五菱 zw 项——快照 60/表 customerPrice 350 → sp=350；③表价=快照时无 diff；④首次完工 order=undefined → []；⑤表内无此名保留快照；⑥勘测单首次完工（survey.estimatedMaterials）按表价预填（甲方裁定 A）。
C. 交付带 delivery-R1 + 看板翻牌，重新待验；禁部署。

## 备注
责任界定：任务书未点明双表键名差异（batch 用 settlementPrice/zhida_wuling 用 customerPrice），属任务书勘误责任；施工实现方向与结构正确，打回仅针对取值字段兼容性。
