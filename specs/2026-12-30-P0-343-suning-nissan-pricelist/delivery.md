# P0-343 交付 delivery — 渠道客户价表「苏宁日产」31条 + 价目粘贴导入

- 分支：task/2026-12-30-P0-343-suning-nissan-pricelist @ f3901dd03f27（基于 main@6c66f5f20c）
- 施工窗：施工队（P0-343新窗）｜ 施工时间：12-31 21:45 ~ 22:00
- 任务书：specs/2026-12-30-P0-343-suning-nissan-pricelist/TASK.md（基线 main@251cdd7c，接单实况 HEAD=7413034bb9，基线后3笔全为监理落档零代码改动）

## 一、改动文件清单（11 件 = 3 新 + 8 改，载荷==任务书范围，零越界）

| # | 文件 | 动作 | 内容 |
|---|---|---|---|
| 1 | src/constants/addonPrice_suning_nissan.ts | 新增 | 内置价表 31 条（数字照抄任务书表，禁OCR已自查）+ CHANNEL_NAME_SUNING_NISSAN |
| 2 | src/shared/utils/channelPricelist.ts | 新增 | 唯一出口：判定 isSuningNissanOrder / getChannelAddonMaterials（localStorage 导入版优先）/ load/save/clear |
| 3 | src/features/settings/components/ChannelPricelistTool.tsx | 新增 | 设置页「价目表导入」：粘贴→parsePricelistText→可编辑预览→覆盖入库→删除回落 |
| 4 | src/constants/materialData.ts | 改2行 | 苏宁日产表并入增项总表（brand='苏宁日产'，与万帮/挚达同构） |
| 5 | src/features/order/components/AddMaterialsSheet.tsx | 改 | channelBrand 直通 targetBrand+标题「苏宁日产专用价表」；items 导入版优先 |
| 6 | src/features/order/components/MaterialPicker.tsx | 改 | channelItems 候选链最高优先；批量弹窗透传两 props |
| 7 | src/features/order/hooks/useCompletion.ts | 改 | channelItems memo（[order]）+ return 挂出 |
| 8 | src/features/order/pages/OrderComplete.tsx | 改 | 解构+透传 channelItems/channelBrand |
| 9 | src/features/order/hooks/useSurvey.ts | 改 | addonSource 渠道分支最高优先；mergedAddonCatalog 命中时绕开品牌覆盖层 |
| 10 | src/features/settings/pages/SettingsPage.tsx | 改4处 | import/联合类型/菜单项/renderSection 注册 |
| 11 | src/constants/releaseNotes.ts | 改1行 | 头部+1 条（P0-343） |

## 二、判定式实证（任务书施工前必读第3条）

- 全仓 grep「预排」仅命中 src/lib/parser-core.ts:120（姓名排除词表）/parser-engines.ts:775（停靠词）/parserRegressionSamples.ts:37——**应用层无独立「预排安装」展示位/字段**；回归样例 37 行实证「预排安装测试（某线缆）」存于订单**导入原文**。
- Order 类型（src/types/order.ts）候选字段逐一排除：installType 枚举（types/common.ts:14：带桩上门/仅安装/维修/勘察/检测/拆桩/移机/其他）不含渠道词；installer=安装工人名（scripts.ts:20 默认谢责强）。
- **判定式（落码 channelPricelist.ts isSuningNissanOrder）**：`(rawText + '\n' + remark + '\n' + cardNote)` 同时含「苏宁」且「日产」→ 命中；大小写不敏感需求经实证中文无大小写，全角/半角括号不影响（子串匹配）。假单B（挚达自营）/假单C（空）→ null，未命中单代码路径一字不变（所有接线处均为 `channelItems ?? 原逻辑`）。

## 三、31 行 diff 自查表（代码内置 vs 任务书表，逐行核 名/单位/价）

| # | 项目 | 单位 | 价 | 代码 | 结果 |
|---|---|---|---|---|---|
| 1 | 含管材线缆 | 米 | 40 | sn-01 | ✅ |
| 2 | 立柱 | 个 | 200 | sn-02 | ✅ |
| 3 | 立柱安装服务 | 项 | 50 | sn-03 | ✅ |
| 4 | 桥架 50*50mm 1mm厚 | 米 | 40 | sn-04 | ✅ |
| 5 | 桥架 100*50mm 1mm厚 | 米 | 45 | sn-05 | ✅ |
| 6 | 空气开关 40A单相（施耐德/西门子/ABB） | 个 | 100 | sn-06 | ✅ |
| 7 | 空气开关 40A单相（正泰/德力西） | 个 | 50 | sn-07 | ✅ |
| 8 | 漏保 40A（施耐德/西门子/ABB） | 个 | 200 | sn-08 | ✅ |
| 9 | 漏保 40A（德力西/正泰） | 个 | 60 | sn-09 | ✅ |
| 10 | 路面开槽 普通土（宽200×深500） | 米 | 40 | sn-10 | ✅ |
| 11 | 路面开槽 绿化（宽200×深500） | 米 | 40 | sn-11 | ✅ |
| 12 | 路面开槽 水泥/沥青（宽100×深200） | 米 | 100 | sn-12 | ✅ |
| 13 | 穿墙打孔 水钻 | 个 | 100 | sn-13 | ✅ |
| 14 | 穿墙打孔 普通 | 个 | 80 | sn-14 | ✅ |
| 15 | 二次勘测费 | 项 | 150 | sn-15 | ✅ |
| 16 | 混凝土基础 | 个 | 210 | sn-16 | ✅ |
| 17 | 配电箱混凝土基础 | 个 | 280 | sn-17 | ✅ |
| 18 | 浪涌保护器及安装（2P 20KA） | 个 | 70 | sn-18 | ✅ |
| 19 | 高空作业（＞5米，**1000元封顶** remark） | 米 | 35 | sn-19 | ✅ |
| 20 | 保护箱 | 个 | 250 | sn-20 | ✅ |
| 21 | 保护箱安装服务 | 项 | 50 | sn-21 | ✅ |
| 22 | 电表安装 | 项 | 50 | sn-22 | ✅ |
| 23 | 充电桩拆除（移桩） | 项 | 150 | sn-23 | ✅ |
| 24 | 电缆管道拆除（移桩） | 米 | 10 | sn-24 | ✅ |
| 25 | 充电桩挂桩（移桩） | 项 | 200 | sn-25 | ✅ |
| 26 | 电缆管道敷设（移桩） | 米 | 20 | sn-26 | ✅ |
| 27 | 防护箱安装 | 项 | 50 | sn-27 | ✅ |
| 28 | 套包内线缆升级 | 项 | 300 | sn-28 | ✅ |
| 29 | 套包外线缆升级（100-140米） | 米 | 50 | sn-29 | ✅ |
| 30 | 上门维修人工费 | 次 | 150 | sn-30 | ✅ |
| 31 | 4G通讯服务 | 年 | 20 | sn-31 | ✅ |

规格说明列并入 AddonPriceItem.spec（照抄任务书第三列）。**#19 封顶本期不做自动计算**（任务书E条：展示 remark 提示，人工按量控制）。

## 四、构建证据（本地 build 三连，绿）

- `npm install`（npmmirror）绿 → `npm run build` = build-check（前置✓）→ `tsc --noEmit` **0 错** → `check-invariants.mjs` ✓ → `vite build` ✓ built in 5.68s → build-check --check-dist 后置✓。
- 中途修 2 个施工笔误已记录在案：①ChannelPricelistTool placeholder 串内真实换行（Python re.sub 替换模板转义坑）②MaterialPicker 缺 Material 类型 import + 工具页 CHANNEL_NAME 误从 resolver import（实从 constants 导出）。

## 五、回归结果（node+esbuild 直跑真实模块，49 断言全过 0 挂）

- 假单A（rawText 含「预排安装苏宁日产（万马线缆）」脱敏单）：候选恰 31 条、标题/占位注明专用价表（channelBrand 链路）、开槽水泥/沥青 settlementPrice=100（×2=200 计价口径）、costPrice=null 走 findCostPrice 独立通道。
- 假单B（挚达自营）/假单C（空）：getChannelAddonMaterials → null，接线处 ?? 回退原链。
- 形态变体：半角括号（预排安装苏宁日产(万马线缆)）/remark 承载/cardNote 承载 全命中。
- 粘贴导入：附录样例文本（含表头+合并单元格空首列+双规格行+尾行）→ parsePricelistText **恰好 31 条**；项目列空=继承上一行（立柱及安装→立柱安装服务）✓；规格跨行照保留（桥架两行）✓；改水泥/沥青行价 120→入库→假单A生效（sn-import-12=120）✓；删除导入表→回落内置 31 条 ✓。
- 比亚迪33条/万帮吉利31条/挚达五菱22条回归集：未命中单路径一字不变（接线全部 ?? 回退），且本表 brand='苏宁日产' 与既有品牌键零重叠，品牌过滤互不串味。

## 六、脱敏自查清单

- 任务书/代码/本 delivery 全程零真实姓名/电话/地址/单号；假单A/B/C 全为编造（王某某/李某/1380000xxxx/安徽省某市某镇某路某号）。
- 价目表 31 条为公开收费标准数据（任务书本体），非客户数据。

## 七、举证清单（核验窗按此抽查）

1. 载荷清单==任务书范围：11 文件 diff 已对拍（3 新 8 改，双断言 sha256 回拉 11/11 一致）。
2. 判定式：`channelPricelist.ts isSuningNissanOrder` 单测实证=本文件五节（半角/remark/cardNote 变体 3 断言）。
3. 31 行 diff：本文件第三节逐行表 + 代码 `SUNING_NISSAN_BASE`（constants/addonPrice_suning_nissan.ts）对照任务书表。
4. build 绿：本文件四节命令链 + 分支 HEAD f3901dd03f27。
5. 粘贴导入全链：本文件五节（解析 31/改价生效/删除回落 3 断言）。
6. #19 封顶不自动算：remark 展示口径在 sn-19（constants/addonPrice_suning_nissan.ts）。

## 八、避坑记录（同步 PLAYBOOK 口径）

- Python `re.sub` 替换串会处理反斜杠转义（`\n`→真换行）——写 JSX 含转义序列的字符串时用函数替换 `lambda m: new_str`，禁模板替换。
- Contents API 推**已存在**文件必须带 `sha`（GET ?ref=分支 先取），新文件可裸 PUT；422=缺 sha。
- 交付后不动 main、不合并、禁部署，等核验口令。

—— 施工队（P0-343新窗）· 交付完毕@12-31 22:00

## 九、施工自记笔误（诚实落档）

- 21:45 接单翻牌（6c66f5f20c）误用 cells[1] 写队名，单号列被占（行格式五段变五段但首格错位）；22:00 交付翻牌已修正单号列=P0-343 并补全东西在哪列（分支@f73337d2fd62+delivery 路径）。教训：面板行改格必须按「单号|现在该谁|要干什么|东西在哪|状态」五段定位，改前先打印 cells 校验。
