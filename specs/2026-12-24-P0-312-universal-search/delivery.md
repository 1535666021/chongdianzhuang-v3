# P0-312 · delivery（订单搜索全方位化：全字段+任意位数+范围锁当前页）

分支：task/2026-12-24-P0-312-universal-search @82a44fa63a92（基线=最新 main 31d4252c21，单 commit 载荷）
实证时间：2026-12-24 19:5x　diff 范围=**1 文件**：src/features/order/hooks/useOrderList.ts（filterOrders 关键词分支 L37-64），0 越界

## 干什么（对应任务书 5 条）
1. **全字段匹配**：关键词分支扩展为 24 字段（customerName/phone/address/orderNo/vin/brandName/subBrand/platformName/installer/notes/remark/cardNote/rawRemark/surveyNote/completionNotes/vehicleModel/pileName/installMode/meterNumber/powerKw/packageMeters/serviceType/nature/completeDate/actualInstallDate）+ contacts 数组逐联系人 name/phone 展开 + rawText 兜底。includes 子串+toLowerCase 不变，**无最小长度门槛**。
2. **范围锁当前页（红线）**：关键词分支位置不动（状态闸 L16-19 之后），只作用于已过闸订单；未改/未绕过状态分支；无跨页穿透实现。
3. **唯一出口实证**：grep 全仓 toLowerCase/includes 候选=BottomSheetSelect(选项过滤)/SalaryCalculator/ExtraItemManager(材料搜索)/parser-engines(解析引擎)——均非订单关键词过滤，无第二出口，无需合并。
4. 未碰搜索框 UI/排序/其他页面；未碰 orderCalc.ts；脱敏假数据驱动（测试用 王某某/13800000000）。

## build 三连
`npm run build`（build-check→tsc --noEmit→vite build→build-check 后置）exit=0，invariants 7/7，vite built 5.82s。

## 功能自测（真实 filterOrders 打包跑 node，9/9 全过）
✓ 单字"王"命中已完成页　✓ 联系人手机后四位 8888 命中已预约页　✓ 单号连续片段 24001 命中
✓ 仅 rawRemark 存在的词命中　✓ 一位数字命中　✓ 旧用例零退化（姓名/地址）
✓ 穿透回归×2：待办页/已预约页搜仅存在于已完成单的关键词→结果均为空

## grep 实证
- 订单关键词过滤唯一出口=filterOrders（useOrderList.ts）；无第二出口残留。
- 状态闸 L16-19 原样未动（diff 可见仅 L37-64 区块变更）。

## 双断言
① 载荷清单==书内范围（diff -r 实证仅 1 文件）；② 回拉 sha256==本地 sha256（✓）。

## 更新说明
订单搜索全方位化：姓名/手机/单号/VIN/品牌/平台/师傅/备注/rawText 全字段随便搜，数字一位也能命中，联系人手机号后四位可搜；搜索范围锁当前页不串页。

## 纪律自报
单 commit 含书号；真实订单数据零入仓；禁部署/未动 main/未合并，等核验。
