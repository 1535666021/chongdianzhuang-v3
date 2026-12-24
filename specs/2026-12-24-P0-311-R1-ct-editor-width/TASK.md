# 《施工队 · 任务书》P0-311-R1：完成时间编辑器加宽（数字全可见）

首句：施工队接单后第一步：依次读取 .monkeycode/MEMORY.md、.monkeycode/RULES.md、.monkeycode/PLAYBOOK.md（三读，缺一不动手），并读本窗口交接纪律记忆（施工窗读'施工队固定动作清单'节），确认 .monkeycode/WINDOW-SYNC.md 顶部当前任务面板自己名下行后再动手。

## 背景（2026-12-24 19:50 甲方令+真机截图实证）
P0-311 手改完成时间的行内编辑器太小：日期/时刻数字被切（甲方截图实证只剩"20:"，完整值 2026-12-24 19:49 看不全）。甲方令：**拉长点，最起码改的时候所有数字都能看得到**。

根因实证（监理已核）：编辑器两个 input 复用 tag 小输入样式 className="order-card__tag-input"（OrderCard.tsx L504-520：date input L504-512 + time input L513-520），该样式 src/shared/components/OrderCard.css L120-130 写死 **width: 52px**——52px 只容 4-5 个字符，10 位日期必被切。同排还有 ✓/默认/✗ 三个钮（L521-523）抢宽度。

## 干什么
1. **完成时间行专用宽样式**（不动原 tag-input 类——该类全站小标签共用，动它=全站回归，书外红线）：
   - 新类如 .order-card__ct-input：日期框 min-width 9.5em（10位日期+padding 全显）、时刻框 min-width 5.5em（HH:mm 全显）；font-size 14px（不低于正文可读）；背景/边框/圆角沿用 tag-input 视觉。
   - 容器 .order-card__appointment-info（OrderCard.css L165）允许 flex-wrap: wrap，窄屏挤压时换行不遮数字；✓/默认/✗ 钮不缩小。
2. **仅改 CardCompleteTimeRow**（OrderCard.tsx L461-527 的编辑态分支 L498-525）；显示态/「改」标/恢复默认逻辑零改动；实际安装日期行（L534- 起 CardDoneDateRow）同款 52px 隐患——书内不做（书外需求），但施工若顺手改须书中注明，禁默默扩范围。
3. 禁动 P0-311 的口径链（resolveCompleteTime 唯一出口零触碰）。

## 验收
- 真机/窄屏（≤360px）进入编辑态：日期 2026-12-24 与时刻 19:49 全部字符可见无截断；✓/默认/✗ 可点。
- 米数/车型等小标签输入框样式零变化（回归照）。
- build 三连过（node build-check.cjs && tsc --noEmit && vite build && node build-check.cjs --check-dist）。

## 红线
禁超范围开发；真实订单数据禁入；src 目录锁定；交付后不动 main、不合并、禁部署。

## 交付
分支 task/2026-12-24-P0-311-R1-ct-editor-width + specs/2026-12-24-P0-311-R1-ct-editor-width/delivery.md（附 before/after 宽度实证）+ 面板行改「已交付待验」（直达 main 翻牌，仅此文件豁免 task 分支规则）。

**自由接单（甲方 19:47 令）**：本书不指派固定窗口，任一施工队可接；接单时把自家队名标到面板行「现在该谁」列。

## 基线
main @31d4252c21（开工前再拉最新确认）

监理窗口 · 签发完毕
