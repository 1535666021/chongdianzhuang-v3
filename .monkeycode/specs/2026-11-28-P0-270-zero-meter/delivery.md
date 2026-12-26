P0-270 交付快照 · 0米套餐修复
书号：P0-270（任务书 .monkeycode/specs/2026-11-28-P0-270-zero-meter/TASK.md）
分支：task/P0-270-zero-meter（交核验窗合并 main；施工队不直推 main 已遵守）

改动清单（4 文件，最小改动）：
1. src/shared/utils/orderCalc.ts —— resolveOrderPackageMeters 按任务书 A 替换语义：'0'原样返回0；空串/NaN/负数回退 DEFAULT_PACKAGE_METERS=30；删死引用 import BRAND_DEFAULTS（改后全文件零引用；BRAND_DEFAULTS 全仓另有消费仅 useCompletion.ts L38 品牌遍历，不受影响）。
2. src/features/order/hooks/useOrderForm.ts —— validate 放行 0：!Number.isFinite(n) || n < 0 才阻断；文案改"套餐米数须为 0 或正数，或留空按默认 30 米"。
3. src/constants/policy.ts —— INSTALL_FEE_TIERS 增 0: 80（甲方 2026-12-04 口径：0 米结算费 80）；20/30 档与兜底 300 不变。
4. src/constants/releaseNotes.ts —— 头插一行更新说明。
任务书 B/D 已在 main 就位（useCompletion L168/L347 已调出口、types/order.ts L62 已有字段），未重复施工。

根因（怎么产生的）：useCompletion.ts:168 初始化 useState(() => resolveOrderPackageMeters(order ?? {}))；HEAD 旧实现 parseFloat 后 parsed>0 判定，'0' 落品牌默认分支，BRAND_DEFAULTS 主流品牌 packageMeters 全=30 → 完工页套餐显示 30；表单侧 useOrderForm validate n<=0 把 0 判非法，0 米存不进去。

自查实证清单：
- tsc --noEmit：0 错。
- vite build：通过（PWA injectManifest 27 precache，dist/sw.js 正常生成）。
- runner 生产函数直跑 11 断言全过：出口五例 '0'→0、''→30、'abc'→30、'-1'→30、30→30；calcInstallFee 0→80、20→200、30→300、25→300(兜底)；calcOverFee(25,0).overMeters=25、(25,30)=0、(20,0)=20。
- 表单保存链走查：pkg='0' trim 非空、Number('0')=0 合法，order.packageMeters='0' 原样写库（保存链未动）。

影响半径走查（resolveOrderPackageMeters 10 处消费点全列逐处走查）：
- 安装费链（orderCalc L135/L145、useCompletion L347、OrderDetail L283、profitAuditFix L57、policyFix L95、useSurvey L63）：'0' 单结算费 0→80（甲方口径），其余输入输出不变（TIERS={0:80,20:200,30:300}，兜底300）。
- 超米链（calcOverFee / useSurvey L99 quota / SurveyModal L121）：0 米套餐按 0 免费额度计费——0 米就是 0 米，电缆超出部分全额按超米单价，符合套餐本义。
- 留空单语义变化申报：旧 HEAD=品牌默认（表内品牌 30/表外品牌 0）；新=恒 30。表内品牌留空单无差；表外品牌留空单超米链由"全计费"变"免 30 米"——属任务书 A 验收（''→30）既定语义，请核验窗知悉。

现状申报（重要）：A/B/D 三文件改动已在 main 但无 task 分支、无 delivery、看板未翻牌（orderCalc.ts 自 26db418 后无新触及，引入笔来历未考据），疑似前窗半成品施工未走交付三件套。本单按 HEAD 现状收口：A 替换语义、C 放行 0，B/D 未重复施工。

合并与部署约束：核验窗合并 main → push 触发 Actions → 部署成功后甲方硬刷新即看；本地构建笔无需版本号对拍。

下窗口（核验窗）接手须知：
1. 0 米订单完工页套餐显示 0（非 30）。
2. 表单可保存 0 米（不被"须为正数"阻断）。
3. 0 米单结算费=80（calcInstallFee(0)）。
4. 0 米单超米按 0 套餐计费（20 米电缆=超 20 米）。
5. 回归：30 米/20 米/留空单完工页显示与结算费不变。