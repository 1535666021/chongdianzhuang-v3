# 《施工队 · 任务书》P0-312：订单搜索全方位化（全字段匹配+单字符即搜）

首句：施工队接单后第一步：依次读取 .monkeycode/MEMORY.md、.monkeycode/RULES.md、.monkeycode/PLAYBOOK.md（三读，缺一不动手），并读本窗口交接纪律记忆（施工窗读'施工队固定动作清单'节），确认 .monkeycode/WINDOW-SYNC.md 顶部当前任务面板自己名下行后再动手。

## 背景（2026-12-24 19:39/19:42 甲方令）
甲方令：**随便怎么搜索都必须跳出对应单子——数字哪怕一位、汉字姓名也要能搜出，全方面**。

现状实证（监理已核，开工前再复核）：唯一搜索出口=src/features/order/hooks/useOrderList.ts L37-41 filterOrders 关键词分支，现只匹配 `[order.customerName, order.phone, order.address]` 三字段 includes 子串（大小写不敏感）；**单字符/单数字 includes 本就支持，缺的是字段不全**——单号/VIN/品牌/平台/师傅/各类备注/联系人/rawText 全都不在匹配范围，手机后四位只在 phone 字段非空时才命中（解析漏单 phone 空即搜不到，rawText 兜底可解）。

## 干什么
1. **匹配字段全集**（filterOrders 唯一出口扩展，逐字段给齐）：
   customerName / phone / address / orderNo / vin / brandName / subBrand / platformName / installer / notes / remark / cardNote / rawRemark / surveyNote / completionNotes / vehicleModel / pileName / installMode / meterNumber / powerKw / packageMeters / serviceType / nature / completeDate / actualInstallDate
   + **contacts 联系人数组展开**（每个 contact 的 name/phone 均参与匹配——外联单搜联系人手机号后四位必须命中）
   + **rawText 原始粘贴文本兜底**（解析任何漏网字段，原文必含）。
2. 逻辑保持 `includes` 子串 + toLowerCase 不敏感；**禁加最小长度门槛**（甲方令=一位也搜）；数字/汉字同等对待。
3. 禁改搜索框 UI、禁动排序、禁碰其他页面；施工前 grep 复核全仓无第二个关键词过滤出口（如发现第二个，一并改走同一出口并书中注明）。
4. 计算无涉（纯过滤），不碰 orderCalc.ts；脱敏假数据驱动。

## 验收
- 单字"王"命中所有姓名含"王"的单；手机号后四位（含联系人手机号后四位）命中；单号任意连续片段命中；只出现在 rawRemark/备注里的词命中。
- 现有三字段搜索零退化（姓名/电话/地址旧用例全过）。
- build 三连过（node build-check.cjs && tsc --noEmit && vite build && node build-check.cjs --check-dist）。
- grep 实证：关键词过滤唯一出口=filterOrders；无第二出口残留。

## 红线
禁超范围开发；真实订单数据禁入；src 目录锁定；交付后不动 main、不合并、禁部署（部署归核验窗销号后+甲方口令）。

## 交付
分支 task/2026-12-24-P0-312-universal-search + specs/2026-12-24-P0-312-universal-search/delivery.md（附 grep 实证+验收逐项对拍）+ 面板行改「已交付待验」（直达 main 翻牌，仅此文件豁免 task 分支规则）。

## 基线
main @c028c0933b（开工前再拉最新确认）

监理窗口 · 签发完毕
## 增补二（2026-12-24 19:45 甲方令，监理当场并书）——搜索范围锁当前页

**甲方令**：在哪个页面搜索就只在哪个页面的订单里找——首页搜不许串到已完成/已预约；已预约页只搜已预约；已完成页以全部已完成单为对象。

**实证（监理已核）**：routes/index.tsx 三路由各自独立 OrderList（fixedStatus=待办/已预约/已完成，key 各自独立）→ filter.status 恒有值；useOrderList.ts L16-18 状态闸先于关键词应用——**范围隔离现状已成立，本增补=保隔离+加回归断言，防施工改全字段时误伤状态闸**。

**干什么**：
1. filterOrders 关键词全字段扩展（干什么第1条）必须在现有 status 闸之内生效，**禁改动/禁绕过 L16-18 状态分支**；关键词匹配只作用于通过状态闸的订单。
2. 禁任何形式的跨页搜索（全局搜索/其他状态穿透）——书外需求，出现即打回。

**增补验收（并入总验收）**：
- 待办页搜一个仅存在于已完成单的关键词 → 结果必为空；已预约页同理零穿透。
- 已完成页搜 → 结果仅已完成单，且全部已完成单均在搜索对象内。
- 三页旧搜索用例零退化。

