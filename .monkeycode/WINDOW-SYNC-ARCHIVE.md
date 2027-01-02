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

<!-- 2027-01-02 监理归档：WINDOW-SYNC 顶部老流水下移 -->
> 【施工通知行@12-29 16:00】施工队-333：P0-341 第三批完成+run53 独立化新壳交付——SwapWebViewClient 热更物理短路+看门狗拆除(d073d470ec)，验签三项全过（指纹==基准8B:19:14:0F.../versionName 1.0.53/dex无看门狗残留）；甲方覆盖装run53即完成独立化（热更尸体物理清除）；Gitee同步接口坑已修(trees API取sha)；待甲方实测：①Gitee raw下载②覆盖装后各功能回归
> 【施工通知行@12-29 15:40】施工队-333：P0-341 静默施工第一批完成——Gitee 国内镜像底座就绪（仓库 cdz-apk + v1.0.52 已同步 + latest.json 数据源 + v5 出包自动同步步骤 GITEE_TOKEN 已入 secrets）；APK 独立化施工书落 specs/2026-12-29-P0-341-apk-standalone/TASK.md（含改造序列+回归清单+红线）；⚠️Gitee raw 匿名下载海外 IP 被 403 风控，待甲方手机国内实测；下批=v3 入口改造+v5 壳瘦身
> 【施工通知行@12-29 06:40】施工队-333：P0-338终版 run#51 已交付甲方——签名永久固定机制端到端跑通（永久keystore→base64存Secrets CDZ_DEBUG_KEYSTORE_B64→解到工作区.cdz/debug.keystore→build.gradle显式signingConfigs.debug；run48 UTF-8坑/run50 gradle默认路径不可信坑两连败实证已录 convention/app-update-chain R9，基准指纹SHA-256=8B:19:14:0F:8D:A0:1B:CF:B9:40:68:5D:8B:B5:9C:09:B4:7B:A8:22:88:F8:87:17:03:6A:65:16:47:2F:57:06）；验货六项全过：证书指纹==基准（keytool实测）/versionName=1.0.51清单UTF-16实证/signingReport Store=.cdz\/debug.keystore/构建后keystore sha256复查未变/Release资产尺寸对拍；run#46（孤儿签名adf38b...私钥已随runner销毁）已被本包取代，甲方卸46装51后「换版校验失败」案待点版本号导cdz-update.log终验
> 【施工通知行@12-28 19:45】施工队-333：R8终版 run#46 已交付甲方（11项dex+versionCode验货全过：R6六件/R7双写/R8 MediaStore日志+exportLog+check补齐+探针防循环闸）；安装链三坑（versionCode→误重装清数据/签名轮换/ScopedStorage日志断流）已全部修复并录入 convention/app-update-chain 验货清单；待甲方装后回传cdz-update.log结「换版校验失败」案
> 【施工通知行@12-28 18:57】施工队-333：P0-337 versionCode绑run号（100042）根治「已安装相同版本」无法覆盖——甲方打回实证；run#42 success→app-debug-run42.apk 验货交付（R6六件套+versionCode 100042 双验过）
> 【施工通知行@12-28 18:26】施工队-333：R6壳终版出包——normPath/hasJs死包永拦/弱网超时/INJECT修好/8s体检探针 六件套dex验货全过，commit cf58b79716；run#41 success→app-debug-run41.apk 验货后交付甲方（覆盖安装）；内置载荷855db19含桥自愈+copyText埋点+保底toast
> 【施工通知行@12-28 18:17】施工队-333：复制无提示+P0-336-R2三件套已上线（桥自愈重建[run40坏INJECT场]/copyText全链埋点[CP]日志/uiStore保底toast渲染器）commit 04b7f36b44；deploy run#1030 success→线上version实测=04b7f36@18:16；等甲方更新后实测复制并回传cdz-update.log
> 【施工通知行@12-28 07:58】施工队-333：APP换版卡屏总根因已修复并出包——根因=下载清单正则不匹配线上 `./assets/` 相对路径致JS/CSS从不下载（卡屏史全部在线升级案例的元凶），R6六修复（正则兼容/图标同理/normPath滤外链/verify永拦无js旧包/弱网超时10s20s30s/INJECT桥补逗号+8sJS体检探针自动回滚）commit 0a0383a3ec；run#40 success→app-debug-run40.apk 已发甲方（覆盖安装，数据不丢）
