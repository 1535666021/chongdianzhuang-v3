# P0-311-R1 · delivery（完成时间编辑器加宽：数字全可见）

分支：task/2026-12-24-P0-311-R1-ct-editor-width @654dcac0dba2（基线=最新 main bf19bedfaa，单 commit）
diff 范围=2 文件：src/shared/components/OrderCard.css + src/features/order/components/OrderCard.tsx，0 越界

## 干什么
1. 新专用类 `.order-card__ct-input`（OrderCard.css，置于 tag-input 块后）：width:auto+min-width **9.5em**（日期 10 位全显）、font-size **14px**、背景/边框/圆角/透明底视觉沿用 tag-input；修饰类 `--time` min-width **5.5em**（HH:mm 全显）。
2. 容器 `.order-card__appointment-info` 加 **flex-wrap: wrap**——窄屏（≤360px）挤压换行不遮数字，✓/默认/✗ 钮不缩小。
3. 仅 CardCompleteTimeRow 编辑态两个 input 换用新类（date→ct-input，time→ct-input--time）；显示态/「改」标/恢复默认逻辑零改动；P0-311 口径链（resolveCompleteTime/resolveDoneDate）零触碰；CardDoneDateRow 未动（书内不做）。

## before/after 宽度实证
- before：`.order-card__tag-input { width: 52px }`（OrderCard.css L120-130 实证，4-5 字符即切，甲方截图"20:"残字吻合）→ after：日期框 min-width 9.5em≈10 字符+padding、时刻框 5.5em≈5 字符，字号 14px。
- 回归照：`.order-card__tag-input` 类原块一字未动（diff 实证仅新增 ct-input 块+flex-wrap 一行+tsx 两处 className），米数/车型等小标签输入框样式零变化。

## build 三连
`npm run build`（build-check→tsc→vite→build-check 后置）exit=0，invariants 7/7，vite built，sw.js 正常。

## 双断言
① diff -r 基线实证仅 2 文件；② 两文件回拉 sha256==本地（全过）。

## 更新说明
改完成时间时日期和时刻所有数字全可见不再被切窄，小屏自动换行。

## 纪律自报
单 commit 含书号；未动全站共用类；未碰口径链；禁部署未动 main，等核验。
