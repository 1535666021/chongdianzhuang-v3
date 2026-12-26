《施工队 · 任务书 P0-322》

【首令】本窗上岗首单：①逐字读 MEMORY.md ②读 RULES.md ③读 PLAYBOOK.md ④读 .monkeycode/WINDOW-SYNC.md 顶部当前任务面板找到本行 ⑤读本 TASK.md。纪律：禁凭记忆施工；动仓前查实况（main HEAD+面板）；发书与图增补同仓一次提交；网络三级自证首单必做（无令牌 zen→带令牌 zen→带令牌读 WINDOW-SYNC，逐级贴原始输出存档）。

【仓库】github.com/1535666021/chongdianzhuang-v3（main）。访问姿势：GitHub Contents API + 令牌（env 注入，禁明文回显）；禁直连 raw（甲方网络 SSL EOF）。

一、需求（甲方 12-26 06:50 令，口径原文）
「0米」=客户网购套餐，套餐一米线不含；现场用多少米线甲方当场量、填「电缆距离」；超出套餐的线全部向客户付费。0 米套餐用 11 米线 = 11 米全超、全额计费。

二、根因（已实证，文件:行）
比亚迪价表「套包外线缆敷设 ZC-YJV-3*6mm²」行 freeQuota=30（src/constants/addonMaterialData_batch7_比亚迪_part2.ts:21-34）。useSurvey.ts calcCableCost（111-121 行）quota 计算：fq>0 时 freeQuota 优先于套餐米数 → 0 米套包单 11 米全免 → 预估费用 400（漏 495）。判例：方兴春单（比亚迪7kw-0米基础安装，电缆11米，3*6），弹窗预估 ¥400 应为 ¥895。

三、修复件（唯一计算入口 orderCalc 铁律不动结构）
件1：免费额度取小值——useSurvey.ts calcCableCost 中 quota 改为：fq>0 ? min(fq, resolveOrderPackageMeters(order)) : resolveOrderPackageMeters(order)。只此一行，禁扩散。
件2：回归样本固化（specs/2026-12-26-P0-322-survey-cable-quota-min/samples.md）：
  样本A：比亚迪 0 米套包+11 米+3*6 → 免费额度 0，超米费 495，预估=非电缆小计+495；
  样本B：比亚迪 30 米套包+11 米 → 免费额度 30，超米费 0，预估不变（现网行为）；
  样本C：packageMeters 空+freeQuota=30+40 米 → 免费额度 30，超米费 10×单价（现网行为不变）。

四、红线
①禁动 calcSurveyTotal/calcOverFee 结构；②禁动 isCableLikeSurveyCharge 判定；③免费额度取小值只此一处，禁第二出口；④PWA 与 APP 同源（orderCalc/useSurvey 共用），一处修两端愈；⑤施工期书有增补=同一动作刷新面板行内文本；⑥本单在「维修暂停」令下发书：只接单不动手，甲方复工令后施工。

五、交付三件套+验收
分支 task/2026-12-26-P0-322-survey-cable-quota-min；delivery.md（样本A/B/C 实测值逐项贴）；本地 npm run build 过。
验收：样本A 预估 895 / 样本B、C 与现网逐分一致；耿耿/朱斌/钱长常等既有回归零影响；npm run build 零报错。

监理窗口 · 签发完毕