# P0-311 · delivery（第二施工队交付：已完成订单完成时间可手改——改后为准，默认兜底 + 增补一：预约支持过去日期）

分支：task/2026-12-24-P0-311-editable-complete-time-sg2 @63ad2799353e（基线=最新 main，载荷单提交）
实证时间：2026-12-24 19:1x　diff 范围 7 文件：types/order.ts + shared/utils/orderCalc.ts + order/hooks/useOrderList.ts + settings/lib/reconcile.ts + order/components/AppointmentModal.tsx + order/components/OrderCard.tsx + constants/releaseNotes.ts（全在书内，0 越界）

**⚠ 分支占用说明（呈监理/甲方裁决）**：书名分支 task/2026-12-24-P0-311-editable-complete-time 已被第一施工队交付占用（@657cbb7f56ef，三提交+delivery，甲方令"留分支待核验"）。本队按"第一队禁动+二队施工"口径，在不覆盖不触碰该分支前提下改在 -sg2 分支交付本队实现；一队分支原样保留待裁决。

## 回执
**增补一已并入**（PITFALLS 17 条纪律回执）：AppointmentModal.tsx 两处 min 已删，预约支持过去日期，默认=当天逻辑实证未动。

## 干什么（对应任务书）
1. **新字段**：`order.customCompleteTime?: string`（types/order.ts L41，空=未改）；写回全走 `orderStore.updateOrder`（禁直改 localStorage 已落实）。
2. **入口**：已完成卡片点完工时间行即改——新组件 `CardCompleteTimeRow`（照 CardDoneDateRow P0-178-R1 同款行内编辑）：日期+时刻双输入，✓/Enter/失焦保存，Esc/✗ 取消，stopPropagation 防卡片跳转；有手改时行内"默认"钮=清空 customCompleteTime 恢复系统默认。
3. **唯一出口**：`resolveCompleteTime(o)=customCompleteTime||completionDateTime`（orderCalc.ts）；`resolveDoneDate` 置顶 custom 日期段——天级口径（已完成页分组/排序天级键/月报归月 useStatistics calcMonthStats/对账 ordersToSysRecords）一处联动全跟改后。
4. **留痕**：customCompleteTime 非空时卡片完工时间带「改」橙色小标。
5. **边界**：改过去时间影响月报归月=预期；恢复默认=全回系统值。
6. **增补一**：AppointmentModal L78/L80 两处 `min={getTodayLocal()}` 及 `min={from||getTodayLocal()}` 删除；默认值=当天（initDate 现状实证未动，L28-30）；repository.ts 零改动；过去单"已过期N天"=预期不改。

## build 三连（exit=0）
`npm run build`（=build-check→tsc --noEmit→vite build→build-check 后置）：build-check 前置/后置通过、invariants 7/7 pass、tsc 0 错、vite built in 5.94s、sw.js 生成正常。

## grep 实证
- `grep -rn completionDateTime src`：残留仅 4 处=types/order.ts 定义+注释、orderCalc.ts resolveCompleteTime 定义（唯一出口体）、orderStore.ts completeOrder 写回点、useOrderList.ts P0-302 注释行——**零直读消费残留**（OrderCard/useOrderList 显示与排序全走出口）。
- `grep -rn 'min={' src --include=*.tsx`：预约日期拦点清零；现存 min 均为数字 min（Stepper/UsageForm/SurveyForm/MaterialPicker/CostSheetManager/AmapConfig/ExtraItemManager，与预约日期无关）。
- `grep -rn getTodayLocal`：仅存 AppointmentModal L18-30（默认=当天逻辑原样）。

## 双断言
① 载荷文件清单==任务书范围（7 文件，diff -r 基线实证，0 越界）；② 每文件 sha256==推送后回拉 sha256（7/7 全过，见上）。

## 自查实证清单（核验可抽查）
- types/order.ts L41-42：customCompleteTime 字段带 P0-311 注释。
- orderCalc.ts resolveCompleteTime 定义处 + resolveDoneDate 首行 `if (order.customCompleteTime) return order.customCompleteTime.slice(0, 10)`。
- OrderCard.tsx `CardCompleteTimeRow`：commit 走 updateOrder(order.id,{customCompleteTime:value})；resetDefault 走 {customCompleteTime:undefined}；「改」标 inline span。
- useOrderList.ts L85-86：aTime/bTime 走 resolveCompleteTime。
- reconcile.ts L169-170：tsRaw custom 日期段优先。
- AppointmentModal.tsx L78-80：两处 input 无 min；注释行标明增补一。
- releaseNotes.ts 头部第 3 行 P0-311 条目。

## 更新说明
已完成订单完成时间可手改：点卡片"完工 月-日 时:分"直接改（日期+时刻），改过以改后为准（排序/月报归月/对账全跟），手改带「改」标、可一键恢复默认；预约支持补录过去日期。

## 纪律自报
单 commit 载荷含书号；无真实订单数据（全程脱敏/无数据改动）；禁部署/禁碰 workflow/token/线上配置；一队分支未碰。
