# P0-298 补桩：自备桩排除 + D款发货行 · 任务书
# 监理签发 2026-12-20 ｜ 基线 main 当前 HEAD

施工队接单后第一步：依次读取 .monkeycode/MEMORY.md、.monkeycode/RULES.md、.monkeycode/PLAYBOOK.md（三读，缺一不动手），并读本窗口交接纪律（施工窗读「施工队固定动作清单」节），确认面板自己名下面板行后再编码。环境上下文以 .monkeycode/CONTEXT.md 为准。

一、问题（甲方 12-20 09:04 真机实证，两单）
1. VWPS20261217017 叶先生（挚达上汽大众 40米套包）：备注"40米自备桩""桩在客户家"——桩已在客户家，不需要补桩发货，但被一键补桩卷入，发货明细多了不该存在的"挚达 大众 7kW 1台"。
2. 2133517508601131010 龙小平（挚达广汽丰田）：备注"带D款桩"——发货明细应为"挚达 广汽丰田 D款装"且不标功率；现行为"挚达 广汽丰田 7kW 1台"（D款丢、功率错）。

二、根因（监理逐行实证）
A. src/features/order/restock.ts：needsRestock() 为 P0-134 甲方拍板的恒真（所有待办一律需补桩），无自备桩排除通道；restockTargets 照单全收。
B. src/lib/parser-engines.ts：subBrand 抽取（L521-524/L559-562）只在"品牌词后紧跟文字"时触发，"带D款桩"为独立备注行→subBrand 空；restock.ts 发货行 key 含 subBrand 但拿不到，且行格式恒带功率（buildRestockShipmentText L82-88）。

三、实现要求
1. 自备桩排除（restock.ts）：needsRestock 不再裸恒真——order.remark/order.rawText 命中以下任一则返回 false（不进补桩清单，手动标「已补桩」退出通道不变）：自备桩 / 桩在客户家 / 客户自备。信号词做成模块顶常量数组，便于追加。恒真口径其余适用面不变。
2. D款抽取（parser-engines.ts，只增不改既有抽法）：extractSubBrand 兜底链新增——remark 行命中 /带?([A-Za-z0-9]款)桩/（如"带D款桩"）→ item.subBrand = 该词（如"D款"）；已有 subBrand 不覆盖。
3. D款发货行（restock.ts buildRestockShipmentText）：分组 key 不变；渲染行时若 subBrand 含"款"→ 行=「platform brand subBrand装 N台」，**不输出功率段**（不标kW、不标"功率未填"）；其余行格式逐字不变。
4. 红线：不动 powerOf/五菱漏保/辅材区/落款；不动解析既有品牌/平台抽取；不动 P0-134 注释与回滚指针（git 历史保留）；用脱敏假数据验证。

四、验收标准
1. 样例一（叶先生）：备注含"40米自备桩"→ restockTargets 不命中；一键补桩弹窗不含该单。
2. 样例二（龙小平）：备注"带D款桩"→ 发货行输出"挚达 广汽丰田 D款装 1台"，无功率段。
3. 回归：普通带桩订单（无自备桩备注、无D款）发货行与现状逐字一致；P0-134 恒真其他适用面不回归。
4. build 三连过。

五、交付要求
1. 分支：task/2026-12-20-P0-298-restock-rules。
2. 单轮交付：编码→build 三连→推送→回拉→面板行改「已交付待验」+东西在哪（翻牌直达 main）。
3. 文书：specs/2026-12-20-P0-298/delivery.md（含两样例对拍）。
4. 施工队只交付，部署归核验窗：待甲方口令「启动核验/合并/部署 P0-298」。

监理窗口 · 签发完毕
