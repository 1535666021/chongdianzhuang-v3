# P0-284 交付书：修改页材料价表价优先（显示/计算/话术同源）
任务书：.monkeycode/specs/2026-12-11-P0-284-material-snapshot-refresh/TASK.md
## 载荷（恰1文件2行）
- src/features/order/hooks/useCompletion.ts initFormMaterials L118-119：sp/cp 由"快照价优先"改"表价优先、快照兜底"（+2/-2）
## 根因回顾（全链实证）
甲方修改完工结算页显示客户价 100（实时表价），话术报 60（订单完工时存档 unitPrice=60，P0-130"快照价优先"设计）；P0-284 改为表价优先后显示/计算/话术同源。
## 关键排除（施工前实证）
"改价"按钮（MaterialPicker.applyPriceEdit）改的是全局成本表（setCostPrice），不存在单级手改客户价需保护——故无需 customPrice 标记，直接表价优先。
## 自查实证
1. 语义实证：sp = 增项表现价 ?? 快照价（无表价才兜底）；cp 同理（表成本>findCostPrice>快照）。subtotal=sp×qty 自动重算。
2. 首次完工（非修改）路径零变化（仅 initFormMaterials 修改模式分支）。
3. tsc 0 错误 / vite ✓ / build-check 前置+后置通过。
## 验收
修改页进单：存档 60 + 表价 100 → 显示/应收/话术全为 100；表价与快照一致时零 diff。
