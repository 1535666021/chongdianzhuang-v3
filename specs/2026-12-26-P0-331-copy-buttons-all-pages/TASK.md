# 施工队 · 任务书 P0-331

## 首令（入场必做，缺一禁动手）
读 MEMORY.md → .monkeycode/RULES.md → .monkeycode/PLAYBOOK.md → .monkeycode/WINDOW-SYNC.md 面板全行 → 本 TASK.md 全文。

## 仓库与访问姿势
- 仓库：github.com/1535666021/chongdianzhuang-v3（一律 Contents API，禁直连 raw）
- 姿势：GET/PUT `/repos/1535666021/chongdianzhuang-v3/contents/{path}`，`Authorization: Bearer <令牌>`（令牌窗口自注入，禁明文入文件）
- 基线 main HEAD：以接单时面板行内基线为准（发书时 e992cb545）

## 一、需求
按业务总纲第 7 步（RULES「业务总纲·工单一生」，甲方 13:13 定版）：**姓名/电话一键复制按钮补齐全页面**——首页/预约页/完工页/详情页，凡显示姓名电话的位置统一有复制按钮，**复用 P0-327 修好的四层写链**（clipboard 写链+成功 toast，327 已销号于 d0df96f42，禁重造轮子）。

## 二、现状
- P0-327 已修复底层写链（WebView 假成功四层写链）+ 成功/失败提示，销号已部署。
- 复制按钮现状分布在订单卡片等位置；**完工页/预约页等页面缺姓名电话复制按钮**（OrderComplete.tsx 仅话术复制，无姓名电话复制）。

## 三、修复件
### 件1【复制按钮全覆盖】
- 逐页扫描：凡渲染 order.customerName / order.phone 的组件，补复制按钮（统一小组件，如已存在则复用禁重造）。
- 至少覆盖：首页订单卡片、预约页、完工页（OrderComplete）、订单详情页。
- 点击→写链复用 327 出口→成功 toast「已复制」/失败红条，双端（网页+APP 壳）一致。

### 件2【回归】
- 已有复制按钮的位置不许改坏（327 验收样例回归）。

## 四、红线
1. 禁改 327 修好的写链本体（发现写链新问题→呈报禁私修）。
2. 禁动 Order 类型/解析/计算；真实订单数据禁入仓。
3. UI 与 326-A 体验风格一致（禁另起样式体系）。

## 五、交付三件套
1. 分支 `task/2026-12-26-P0-331-copy-buttons-all-pages` push（禁直推 main）
2. 单目录 delivery.md（逐页改动 file:line + 覆盖清单）
3. 面板行改「已交付@SHA 待验」

## 验收
- 四页（首页/预约/完工/详情）姓名电话复制按钮齐；点击有 toast
- 327 既有复制位置回归无恙；npm run build 过
