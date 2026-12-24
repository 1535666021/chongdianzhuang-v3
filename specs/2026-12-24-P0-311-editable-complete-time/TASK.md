# 《施工队 · 任务书》P0-311：已完成订单完成时间可手改（改后为准，默认兜底）

首句：施工前先读 MEMORY.md / RULES.md / PLAYBOOK.md 三件套与 WINDOW-SYNC 当前任务面板整行。

## 背景（2026-12-24 18:45 甲方令，18:48 三次催办授权签发）
已完成订单完成时间现=系统完工自动记（P0-302 completionDateTime）。甲方令：加**可手改**的完成时间——**改过以改后为准；没改沿用默认**（18:45 甲方原话）。四点默认经甲方催办默许：①入口=已完成卡片点完成时间行即改；②日期+时刻都可改（补录历史单可用）；③改后时间四口径全跟（排序/卡片显示/月报归月/对账）；④手改留痕区分默认。

## 约束
- 与 P0-310（已交付待验，改 sw.js/App.tsx）**文件不相交，可并行施工**，基线=main 最新（含 309 已合并 67944f3），开工前再拉确认。
- 真实订单数据禁入；脱敏样例驱动。

## 干什么
1. **新字段**：order.customCompleteTime?: string（空=未改）。写回唯一出口 orderStore.updateOrder（禁直改 localStorage）。
2. **入口**：已完成卡片完成时间行可点→复用现有时间选择组件（日期+时刻）；改完 updateOrder 存 customCompleteTime。
3. **口径唯一出口**：全库 grep completionDateTime 消费点（已完成页排序/卡片显示/统计月报归月/对账/台账对账），统一改走 `resolveCompleteTime(o) = o.customCompleteTime || o.completionDateTime`（放 orderCalc.ts 或 types 旁 util，全库唯一）；**禁散点直读旧字段**（grep 复核）。
4. **留痕**：customCompleteTime 非空时卡片时间带「改」小标/异色区分系统默认。
5. 边界：改过去时间影响月报归月=预期行为（补录就为此）；清空手改=回默认（入口提供"恢复默认"）。

## 验收
- 手改一单→四口径（排序位/卡片显示/月报月份/对账）全部跟随改后时间；恢复默认→全回系统值。
- grep 实证：除 resolveCompleteTime 定义与写回点外，无 completionDateTime 直读残留（导出/对账/统计全过唯一出口）。
- 手改留痕可见；build 三连过；diff 范围=卡片组件+orderStore/types+统计对账消费点（releaseNotes 1 行可选）。

## 交付
分支 task/2026-12-24-P0-311-editable-complete-time + specs/2026-12-24-P0-311-editable-complete-time/delivery.md（附 grep 实证+口径对拍）+ 面板翻牌。

## 基线
main @67944f3（309 已合并，发书 18:49 对拍；开工前再拉最新）

## 记录
2026-12-24 监理签发（甲方 18:45 令+18:46/18:48 两次催办；四点默认=推荐方案）。
