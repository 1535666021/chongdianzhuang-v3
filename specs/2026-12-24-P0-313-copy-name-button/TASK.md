# 《施工队 · 任务书》P0-313：已完成/已预约页卡片姓名后加复制按钮

首句：施工队接单后第一步：依次读取 .monkeycode/MEMORY.md、.monkeycode/RULES.md、.monkeycode/PLAYBOOK.md（三读，缺一不动手），并读本窗口交接纪律记忆（施工窗读'施工队固定动作清单'节），确认 .monkeycode/WINDOW-SYNC.md 顶部当前任务面板自己名下行后再动手。

## 背景（2026-12-24 20:11 甲方令）
甲方令：**已完成页卡片姓名后面空开一点加一个按钮，按一下复制客户姓名；已预约页同样**（"多多空一点"=间距给足）。

现状实证（监理已核，全在 OrderCard.tsx 一个组件内）：
- 复制基础设施现成：copyToClipboard（L90-121，三层兜底 writeText→execCommand→400ms 重试+toast+震动）；P0-275 口径=复制**纯客户姓名**（L85-86 nameText，空则退化 identityText，禁复制空串）；Copy 图标已 import（L12）。
- 现有交互：姓名+状态整行是复制热区（L180-186，点行任意处已可复制）——但**无可见按钮**，甲方要的是看得见、按得准的按钮。
- 卡片按 status 渲染（isCompleted 等），status=已预约/已完成 均可判定，**无需新 props**。

## 干什么
1. 姓名 span（L205，customerName 展示位）后插入复制小钮：
   - 渲染条件：order.status === '已预约' 或 isCompleted（仅这两类卡片显示；首页/待办卡片**不显示**——书外范围）。
   - 用已 import 的 Copy 图标（尺寸 14px+padding，触达热区 ≥28px）；与姓名间距 margin-left: 10px（甲方"多多空一点"）。
   - onClick：先 event.stopPropagation()（防触发卡片跳详情+防整行热区重复复制），再调 copyToClipboard(nameText, 成功文案)——口径/兜底/toast/震动全部复用 P0-275 现成链，禁自写复制逻辑。
2. 现有整行热区复制**保留不动**（既有用户习惯依赖，禁删）。
3. 视觉：按钮不挤压右侧状态标签（已完成/已预约 badge 位置不变）；窄屏长姓名 truncate 规则不变。

## 验收
- 已完成页+已预约页卡片：姓名后见复制钮、间距足、点按复制纯姓名（toast"已复制：龙小平"+轻震）；点钮不跳详情页。
- 首页（待办）卡片无此钮（范围锁）；姓名超长截断不崩。
- build 三连过（node build-check.cjs && tsc --noEmit && vite build && node build-check.cjs --check-dist）。

## 红线
禁超范围开发（首页/其他页不加）；真实订单数据禁入；src 目录锁定；交付后不动 main、不合并、禁部署。

## 交付
分支 task/2026-12-24-P0-313-copy-name-button + specs/2026-12-24-P0-313-copy-name-button/delivery.md + 面板行改「已交付待验」（直达 main 翻牌，仅此文件豁免 task 分支规则）。

**自由接单（甲方 19:47 令）**：不指派固定窗口，任一施工队可接；接单把自家队名标到面板行「现在该谁」列。

## 基线
main @d468c60c22（开工前再拉最新确认）

监理窗口 · 签发完毕
