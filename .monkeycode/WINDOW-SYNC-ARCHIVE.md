# 窗口同步看板归档（索引）

> 2026-12-24 起按年-月拆分（原 77 行 23.3KB 超软限）：
> - 2026-12 单（P0-293 及以后）→ `.monkeycode/WINDOW-SYNC-ARCHIVE-2026-12.md`（34 行）
> - 2026-11 及更早老单（P0-292 及以前）→ `.monkeycode/WINDOW-SYNC-ARCHIVE-2026-11.md`（43 行）

> 纪律不变：SHA/部署号=扯皮凭证，禁删；新销号行先进 2026-12 文件，满 20 行或超 16KB 再按年-月滚新档。

---

**归档@2026-12-25 08:07（核验二队销号，从主面板移入）**

| P0-319 | 施工队（自由接单自标） | APK打包·Capacitor本地壳（甲方12-25 05:02问+05:05拍板方案A：dist全内置离线可用/更新链门控环境条件化/数据迁移说明书/keystore交付甲方保管禁入仓） | 分支 task/2026-12-25-P0-319-apk-packaging@f69656e5 + delivery: specs/2026-12-25-P0-319-apk-packaging/delivery.md（APK/keystore 经附件直发甲方） | ✅销号已部署@12-25 08:07（核验二队销号：载荷移植合并 ac1e1b9/run 51690953946 success/**线上版本号 ac1e1b9 实测对拍**/验收=__APP_SHELL__门控3+1处/keystore零入仓/壳工程+文档2件/分支含318全特征/317 guard共存实证/**合并姿势坑=分支孤儿历史(merge-base无共同祖先)改载荷移植**/deploy build三连过；**书载待甲方=APK真机走查(飞行模式冷开)） |

---

**归档@2026-12-26 07:28（核验二队销号，从主面板移入）**

| P0-322 | 核验窗（待甲方启动口令） | 比亚迪0米套包勘测漏算电缆费：免费额度=min(freeQuota,套餐米数)。原施工窗勿接 | 分支 task/2026-12-26-P0-322-survey-cable-quota-min@42e99617f45c+delivery: specs/2026-12-26-P0-322-survey-cable-quota-min/delivery.md | ✅销号已部署@12-26 07:28（核验二队销号：merge 27fd01c0672/run 51863905043 success/**线上版本号 27fd01c 实测对拍**/验收=quota取小值恰1行/Math.min全仓唯一/样本A 895+B C现网逐分一致/deploy build三连过） |

---

**归档@2026-12-26 07:56（核验二队销号，从主面板移入）**

| P0-324 | 核验窗（待甲方启动口令） | 删区域树整组件+地址隔离规则5收窄（省市区结构/小区锚点豁免，误伤三单出区） | 分支 task/2026-12-26-P0-324-remove-regiontree-addr-fix@92110769718e+delivery: specs/2026-12-26-P0-324-remove-regiontree-addr-fix/delivery.md | ✅销号已部署@12-26 07:56（核验二队销号：merge a9666722447/run 51866872705 success/**线上版本号 a966672 实测对拍**/验收=RegionTree整删引用零/OrderList三处摘除/地址豁免只加不误伤出区/deploy build三连过） |


---

**归档@2026-12-26 09:05（V5核验窗一销号，从主面板移入）**

| P0-325 | V5施工队一（08:49 自标接单） | 【甲方07:37简化令·v3两件】数据导出(云协议)+导入：网页版导出→卸debug APK→装正式版→导入；正式签名已划归P0-326 | TASK.md: specs/2026-12-26-P0-325-export-resign/TASK.md【增补】v4全书刷新，必读最新 | ✅销号已部署@12-26 09:05（V5核验窗一·甲方08:59口令改派核验：merge 7a77c5f8ebc0/run 51874736947(run#1006) success/线上版本号 7a77c5f 实测对拍（version.json原文"version":"7a77c5f","buildTime":"2026/12/26 01:04:02"）/验收=三扫全绿[分支扫11文件恰5载荷零越界orderCalc零触碰/文书扫三件齐/build扫rc=0 tsc0错invariants过]+独立演练复跑绿[导出counts 2/1/1→清库导入逐条字节一致→二次导入幂等逐字一致→改值覆盖conflict留痕]/红线全过[store唯一写出口/载荷无真实数据])|


---

**归档@2026-12-26 11:58（V5核验窗一销号，从主面板移入）**

| P0-327 | 施工队（自由接单自标） | 【甲方10:17真机报障】症状修正10:24:复制功能通但成功无提示(toast链断)——排查序:①Toast组件被326-A样式层覆盖/z-index②成功回调→toast链③clipboard兼容已排除 | TASK.md: specs/2026-12-26-P0-327-app-copy-fix/TASK.md | ✅销号已部署@12-26 11:58（V5核验窗一·甲方11:48口令改派核验：merge d0df96f4242c/run 51892850480(run#1007) success/线上版本号 d0df96f 实测对拍（version.json"version":"d0df96f","buildTime":"2026/12/26 03:52:22"）/验收=三扫全绿[分支扫5文件恰3代码件+lock(四层写链writeText→Clipboard原生→execCommand→400ms重试/usePullToRefresh豁免补button,a/其余9复制点零diff零回退)/文书扫三件齐(根因链三层排除实证:手势→CSS→WebView假成功实锤)/构建扫rc=0 tsc0错bundle含Clipboard×5]/红线全过[324/325/322零触碰/网页端writeText首层不变]【待甲方真机复测：APP端卡片复制姓名/电话粘贴实证=验收终裁以甲方为准，网页端已在线可验】|

**归档@2026-12-26 16:04（V5核验三窗销号，从主面板移入）**

| P0-328 | 核验窗 | 客户付费口径统一：件1b/c✅（原队一）+件1d+件2✅（续做窗交付）——件1d 客户付费展示位全仓统一公式口径；件2 异常实收清洗修正器（plan/run+本机确认门+备份+幂等）。验收条款：件2 实际清洗=甲方设置页「客户付费异常清洗」本机确认执行（清单本机过目，单号不出仓） | 分支task/2026-12-26-P0-328-customer-fee-unify@09460ce5b7｜delivery=specs/2026-12-26-P0-328-customer-fee-unify/delivery.md | ✅销号已部署@12-26 16:04（V5核验三窗：复验全过——diff面10文件与delivery声明逐字吻合（329文书2笔=监理签书笔且与main同文非越界）/件1b/c useScript.ts:29-33公式实时重算+三处快照读全废、:148-157删兜底修0值暗坑/件1d orderCalc:73-88双函数+OrderDetail:231+OrderCard:57,460,471全改公式口径/件1a P0-272裁决链保留/calcOverFee零触碰322口径不回退/件2修正器plan/run分离+confirmed门+备份键+版本号幂等+单号不出仓红线遵守/本地build全链绿tsc0+后置检查过；merge e7fb77b43a→deploy run 51919192841 success→线上version.json实测e7fb77b@16:04:41对拍）【待甲方：部署后设置页本机执行「客户付费异常清洗」=验收动作，清单本机过目】|
