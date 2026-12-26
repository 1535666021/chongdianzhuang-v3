# 施工队 · 任务书 P0-332（甲方 12-26 13:32 确认出书）

## 首令（入场必做，缺一禁动手）
读 MEMORY.md → .monkeycode/RULES.md → .monkeycode/PLAYBOOK.md → .monkeycode/WINDOW-SYNC.md 面板全行 → 本 TASK.md 全文。

## 仓库与访问姿势
- 仓库：github.com/1535666021/chongdianzhuang-v3（一律 Contents API，禁直连 raw）
- 姿势：GET/PUT `/repos/1535666021/chongdianzhuang-v3/contents/{path}`，`Authorization: Bearer <令牌>`（令牌窗口自注入，禁明文入文件）
- 基线 main HEAD：以接单时面板行内基线为准

## 一、需求
**V3 全功能普查·进图**：把 app 全部功能点逐条登记进 `.monkeycode/docs/IMPACT-MAP.md`，做到甲方问"有没有这功能"，图上秒答+file:line 实证。
背景（甲方 13:31 令）：监理两次漏判（智能分组组件、surveyActualReceive 写入点）根因=图上没登记。本单把图补到全。

## 二、修复件
### 件1【全功能盘点清单】
- 逐页扫描 src/（routes/5 Tab：首页/已预约/已完成/统计/我的 + 全部弹窗/工具页），每个功能点登记一行：
  **功能名 ｜ 入口（页面/按钮） ｜ 出口/计算链 ｜ file:line 实证 ｜ 业务口径（若有甲方裁定）**
- 必覆盖域（不得漏）：导入解析九要素、智能分组（含 extractAreaChain 四级链）、预约（单人/批量）、勘测弹窗（含实收框 SurveyModal）、完工结算全链、话术生成三场景、统计页、库存、设置（导出/导入/恢复出厂/价表）、回收站、复制链（OrderCard 各态）、启动维护 dataFix。
- 登记必须**读码实证 file:line**，禁凭功能名想象；读不懂的链标注"待监理复核"。

### 件2【合并进图】
- 与现有 IMPACT-MAP 188 行**去重合并**：已有行不重复登记，核对其实效（行号漂移就更新）；缺的补。
- 产出：IMPACT-MAP 增补版 + 单目录 audit.md（全清单，一行一功能，含覆盖域勾选表）。

## 三、红线
1. **只写文档禁动 src**：本单唯一可改文件=`.monkeycode/docs/IMPACT-MAP.md` + 单目录 audit.md；禁碰任何代码、禁碰 RULES/WINDOW-SYNC。
2. 登记用语照现有图格式（功能·入口·出口 表）；file:line 以 main 当前为准。
3. 真实订单数据禁入仓；示例一律脱敏。

## 四、交付三件套
1. 分支 `task/2026-12-26-P0-332-full-feature-census` push（禁直推 main）
2. 单目录 audit.md（全功能清单+覆盖域勾选）
3. IMPACT-MAP.md 增补（随分支交付，由监理复核后合并）
4. 面板行改「已交付@SHA 待验」

## 验收（核验窗对照+监理抽验）
- 覆盖域全勾选、无"待监理复核"残留（有=未完成）
- 监理随机抽 10 个功能点：图上直达 file:line 且读码属实
- 与既有 188 行零冲突（格式/内容矛盾=打回）
