# 《施工队 · 任务书》P0-314：手机号后加复制按钮（全页面）

首句：施工队接单后第一步：依次读取 .monkeycode/MEMORY.md、.monkeycode/RULES.md、.monkeycode/PLAYBOOK.md（三读，缺一不动手），并读本窗口交接纪律记忆（施工窗读'施工队固定动作清单'节），确认 .monkeycode/WINDOW-SYNC.md 顶部当前任务面板自己名下行后再动手。

## 背景（2026-12-24 20:21 甲方令）
甲方令：**预约页、首页、已完成页——所有页面卡片手机号后面同样加一个按钮，功能=复制**（复制该号码）。与 P0-313（姓名后复制钮，已交付待验）同款思路，但范围=全部页面、对象=手机号。

现状实证（监理当轮已扫 OrderCard.tsx 原文）：
- 电话行两分支：单电话行 L246-259（div.order-card__phone，号码 span 在 L258）；多联系人行 L229-245（每联系人一条 .order-card__phone，号码在 L242 `c.relation：c.name c.phone`）。
- 该行现有交互：点按=拨号 tel:（L249/L235），长按=复制（P0-269 现成）。
- 复制基础设施现成：copyToClipboard（L90-121 三层兜底+toast+震动）；Copy 图标已 import（L12）。
- 与 313 同文件（OrderCard.tsx）但不同行区（313 动 header 姓名行，本单动电话行），冲突风险低；313 未合并，开工前若 313 已先合并，基于最新 main 继续即可。

## 干什么
1. **单电话行**（L246-259）：号码 span（L258）后插 Copy 小钮：
   - onClick 先 event.stopPropagation()（**必须**——否则触发行拨号），再 copyToClipboard(order.phone, 成功文案)，空号禁复制（copyToClipboard 内已有口径，禁复制空串）。
2. **多联系人行**（L229-245）：每行联系人号码 span（L242）后同款小钮，复制该行 c.phone，同样 stopPropagation 防拨号。
3. **渲染范围=所有状态卡片**（首页/已预约/已完成全显示——与 313 仅两页不同，本单全页面，书内勿混）。
4. 布局：小钮 margin-left: 8-10px，与号码垂直居中（行容器 align-items 现成）；不挤压右侧、不换行溢出（号码长时按现有截断规则）。
5. 禁自写复制逻辑（复用 copyToClipboard）；禁动拨号/长按复制既有行为；禁动 313 的姓名行改动（若同分支并行，各自守行区）。

## 验收
- 三页卡片：号码后见复制钮；点钮复制号码（toast"已复制：177xxxx5315"+轻震）、**不触发拨号**；多联系人卡每行各有钮、各复制各号。
- 既有拨号（点按）/长按复制零退化。
- build 三连过（node build-check.cjs && tsc --noEmit && vite build && node build-check.cjs --check-dist）。

## 红线
禁超范围开发；真实订单数据禁入；src 目录锁定；交付后不动 main、不合并、禁部署。

## 交付
分支 task/2026-12-24-P0-314-copy-phone-button + specs/2026-12-24-P0-314-copy-phone-button/delivery.md + 面板行改「已交付待验」（直达 main 翻牌，仅此文件豁免 task 分支规则）。

**自由接单（甲方 19:47 令）**：不指派固定窗口，任一施工队可接；接单把自家队名标到面板行「现在该谁」列。

## 基线
main @f6a4caf33d（开工前再拉最新确认；若 P0-313 已合并则包含其改动，两单改动行区不同）

监理窗口 · 签发完毕
