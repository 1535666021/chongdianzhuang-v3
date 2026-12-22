# 核验窗交接书（蒸馏版 2026-12-12）

> 全文明细（含全部销号实证链/打回令原文/历史单逐单记录）已归档：`.monkeycode/docs/verify-handover-archive.md`。本文件只留骨架与指针。

## 〇、本窗任期与扫描铁律（2026-11-27 起）
- 扫描姿势：main 通道+task/* 分支逐个开 specs 查 delivery+看板通道，三通道缺一不可（253-5/256/260/259 四连误判教训）。
- 环境坑：git HTTP/2 断流→全程 GitHub API（merges/git database/contents）；API 更新 ref 不触发 push 事件，Pages 部署须 workflow_dispatch；令牌故障先查自身引号展开（曾误报令牌失效）。
- 详细环境坑另见 ENV-PITFALLS.md。

### 本窗经手销号（明细全在 archive）
| 单 | 销号@SHA |
|---|---|
| P0-261 虚拟列表 | 82d40d0e |
| P0-257-R1 对账增补 | dc3651cb |
| P0-270 0米套餐 | 1bd2f90 |
| P0-270-R1 就地编辑放行0 | dbc17d5 |
| P0-271 0米胶囊醒目 | dbc17d5 |
| P0-272 勘测实收全链 | 89b46e2 |
| P0-273 完工/导入两行双色 | 89b46e2 |
| P0-275-R1 274兜底+纯姓名 | ec5c31b |
| P0-276 已完成隐藏品牌(后按 P0-285 恢复) | ec5c31b |
| P0-277 预约升序 | fef300a |
| P0-278 周几+农历 | 31eeae7 |
| P0-279-R1 VIN边界 | f86ccff |
| P0-279-R1增强 功率+全品牌 | 575a775 |
| P0-279-R2 挚达=平台 | f44acbe |
| P0-281 虚拟滚动锚定 | 3d01807 |
| P0-283 复制关弹窗 | ab8d85e |
| 更早 P0-238~269（13+单） | 见 archive |

### 本窗经手打回（明细全在 archive）
| 单 | 判定@SHA | 一句话根因 |
|---|---|---|
| P0-259 | 撤销 | 旧分支头误判，main 已销 |
| P0-275 | R1 @21d5999 | 越界回滚274三层兜底 |
| P0-279 | R1 @69c4e1c | VIN_SEARCH_RE漏边界 |
| P0-284 | R1 @9fa17a1 | 双表键名漏customerPrice |
| P0-295 | 打回 R1 @54f9cd9 | 清洗修复本体复验全过（四函数唯一出口cleanMatchText/stripRegionChars/addressMatchCore/cleanedRawTextOf逐字落实+私洗清零+rawTextOf零污染；runner监理三写法样例两两命中+核验队复现样例A栋/a栋修后归✔+build三连过；diff恰matchLedger+34/-16零越界）；**唯任务书实现要求4（弹窗头部两数字提示：两数字块+差值提示+删「已配对N对同一横行」冗余）未落实**——Modal L239仍显示冗余文字，本载荷未碰Modal；返工=Modal头部一段+delivery-R1重新待验；**禁部署** |
| P0-301 | 打回 R1 @f53d1dc | 载荷d8f0516180（分支超前1笔，diff5文件）：**通过**——routes 15个lazy全转静态import（不止4页，全库扫全）/B.1自动检查全关（NEW_VERSION void+visibilitychange删除+启动checkVersion删除）/B.3 statechange等installed→confirm才SKIP_WAITING逐字；**不符**——①B-前置isAllowedNetwork零实现（无新文件无门控调用，无网关探测/指纹学习/拒绝文案）②B.2蜂窝绝对禁零实现（入口无门控）③B.4 SW install禁自动预下载零实现（sw.js完全未动，无空install无message触发，验收6刷新零下载结构性不可达）；部署已拦停（预授权以复验通过为前提）；返工=isAllowedNetwork三件套+sw.js手术；责任=监理增补在交付后，施工按交付时点任务书施工所致 |
| P0-295 地址清洗对称+头部两数字提示 | ✅销号 @e65cf9f（打回R1@54f9cd9→返工7分钟交付R1@82afcf7）：清洗唯一出口四函数（cleanMatchText=cleanAddressText+全角转半角U+FEE0+toLowerCase/stripRegionChars/addressMatchCore双方清洗剥离唯一地址判据/cleanedRawTextOf回查同链）+addressHit/nameHit/searchLedgerForOrder私洗清零+rawTextOf原文零污染；R1头部段逐字——「系统N单」蓝块+「台账M单」块相等蓝不等红+不等追加「台账少X单/系统少X单」orange-600条件渲染+删「已配对N对同一横行」冗余；runner监理三写法样例两两命中+核验队复现样例A栋/a栋修后✔+全角Ａ栋→a栋+防过配9断言全过；build三连过；合并API409→本地解冲突（面板行取main新版）push@e65cf9fd29；部署run 49997553890 success+version.json对拍e65cf9f（构建12/17 07:06） |
| P0-296 首屏瘦身·主包779→174KB | 85519ba（合并分支@2d53548，载荷@2d535488） | 复验全过：routes/index.tsx四静态import→lazy()+Suspense（LoadingFallback复用）/OrderList/OrderDetail/OrderForm/BatchParser四页，6处路由全包Suspense；MaterialList/Statistics原已lazy模式不变；vendor/xlsx/SW/骨架屏零触碰；diff恰2文件零混笔；build三连过+dist实测——主包174.43KB（施工队报166KB，差8KB为构建环境差异，同达标≤450目标）/sw precache含OrderList懒chunk+vendor/routes静态import残留0；合并API直过无冲突；部署run 50007800091 success+version.json对拍85519ba（构建12/17 08:13，notes头条=首屏瘦身） |
| P0-297 更新链路超时兜底 | 176d466（合并分支@1ce0f67，载荷@1ce0f678） | 复验全过：useVersionCheck——fetchWithTimeout(AbortController模式,参照P0-294先例)/版本检查套3s/cache no-store保留/catch补写CHECK_DATE_KEY=today=失败当天不重试且不弹错/update()包5s Promise.race(update无AbortController=race正解)/「!worker&&!updateOk」→uiStore.showToast error可见提示+return中止不裸reload/有worker仍走SKIP_WAITING+reload语义正确/正常链(NEW_VERSION→checkNow→checkVersion force→SKIP_WAITING→controllerchange reload)逐行零动/版本号notes对拍逻辑零触碰；diff恰2代码文件+delivery；SW/sw.js/P0-294/P0-296零触碰；build三连过；部署run 50008709560 success+version.json对拍176d466（构建12/17 08:19，notes头条=更新链路加超时） |
| P0-298 补桩自备桩排除+D款补抽 | ae2f063（合并分支@21df99e2，载荷@21df99e22） | 复验全过：①restock.ts信号词常量（自备桩/桩在客户家/客户自备）needsRestock不再裸恒真——remark+rawText拼接命中即false，P0-134注释与回滚指针保留/手动标已补桩通道未动；②parser-engines五挂点（KV/compactFlow/Flow/万帮/legacy）只加extractDuanKuanFromRemark调用——DUAN_KUAN_RE=/带？([A-Za-z0-9]款）桩/，subBrand已有不覆盖只增不改；③D款发货行=subBrand含款→「platform brand subBrand装 N台」+跳过功率段，其余行格式逐字不变；runner实证——叶先生单（40米自备桩+桩在客户家）needsRestock false+targets排除0/龙小平单（带D款桩）subBrand=D款+发货行「挚达 广汽丰田 D款装 1台」无功率/普通带桩行「挚达 五菱 7kW 1台」零变化/无备注裸待办仍恒真（P0-134其他适用面）/手动已补桩仍优先；边界注明：P0-279/286守卫路径（表格/特征分列）未挂D款抽取（五挂点不含守卫），龙小平类文本导入全命中、表格导入D款不抽=待后续单补挂；build三连过+部署run 50565340181 success+version.json对拍ae2f063（构建12/20 01:32，notes头条=补桩修正） |
| P0-299 地址缺区自动学+补全 | 568aaaf（合并分支@0d5ba1d3，载荷@0d5ba1d3a1） | 复验全过：addressArea.ts（CITY_RE/三元组提取含县/小区后缀表/缺区判定含「阳光小区」尾字区排除=修真bug②）+addressAreaStore.ts（localStorage cdz_address_area_v1/learnFromOrders冲突取最近createdAt/correct纠错覆盖/mergedHints合并视图）+双入口同一出口（parser.ts parsedItemsToOrders+useOrderForm新建+编辑三处都调completeAddressArea）+App.tsx启动学全量+OrderCard/OrderDetail标黄+SettingsPage只读纠错；修真bug①require→import（vite静态打包require未定义隐患）；runner实证——学习冲突取最近/缺区命中即补/缺区判定（含尾字区排除）/有区县不动/未命中原样静默/三元组/纠错权高于学习/localStorage持久化；build三连过；红线parser-engines L249未碰/无联网API/对账统计零动；部署run 50566292916 success+version.json对拍568aaaf（构建12/20 01:42，notes头条=地址自动补区） |
| P0-298-R1 存量D款补抽+广汽丰田补全 | 3625087（合并分支@0c820c81，载荷@0c820c813） | 复验全过：backfillDuanKuan.ts——plan/apply/runOnce三函数分离/DUAN_KUAN_RE与P0-298解析层同正则/幂等=MIGRATION_KEY每设备每版一次+plan已是目标值天然跳过/单单异常隔离try-catch/保守口径只修丰田→广汽丰田+subBrand空补抽禁泛化；App.tsx挂点同链schedule+setTimeout静默（仅成功toast）；runner实证——任务书样例（rawText含挚达广汽丰田+带D款桩/brandName=丰田/subBrand空）plan命中双字段→apply后发货行「挚达 广汽丰田 D款装 1台」=验收格式/plan再跑0/runOnce二次0/丰田无广汽不动/已有subBrand不覆盖/备注命中原文不命中只补subBrand；红线needsRestock/发货行格式/新单路径零动；build三连过；部署run 50606475070 success+version.json对拍3625087（构建12/20 09:17，notes头条=老单自动补资料） |
| P0-300 仅WiFi更新门 | 15084ca（合并分支@70f3f171，载荷@70f3f17132） | 复验全过：isWifiNow唯一出口（type可用=唯一准绳/type缺失→effectiveType 4g-3g-2g-slow-2g=蜂窝false/未知或无API默认true防误伤）+门a=checkVersion入口非WiFi直接return（蜂窝零fetch连CHECK_DATE_KEY都不读）+门b=handleUpdate顶部非WiFi→toast「请连接WiFi后更新」return（备份前拦截）；**任务书2c核验实证**：SW registration.update()调用点（L51）在checkVersion的hasNewVersion分支内=被门a间接全链覆盖（蜂窝下checkVersion拦截→L51不可达），delivery声明「天然在门后」成立；CHECK_DATE_KEY每日限频/P0-297超时链/294SW兜底零触碰；diff恰2文件；build三连过；部署run 50610012049 success+version.json对拍15084ca（构建12/20 09:54，notes头条=省流量模式） |
| P0-301-R2 补3b下完即切 | 14d99ac（合并分支@d8140eb4） | 静态逐字：DONE分支不再confirm→toast「更新完成，请刷新」+双通道SKIP_WAITING（worker+controller）+return不自动reload；FAIL路径不变（toast+return幂等续传）；diff恰2文件（useVersionCheck+5/-2+releaseNotes+2），isAllowedNetwork/SW install空/PRECACHE链零触碰；build三连过；合并14d99ac884；部署run 50830250084 success；version.json对拍14d99ac（构建15:09:57，notes头条=下完提示刷新即可切换） |
| P0-304 期望时间+rawRemark+地址隔离 | b1fdba7（合并分支@2c3c923ec1，解releaseNotes双头插并集=304+303两行同留） | 复验全过：①期望时间extractExpectTime（M.D区间原样/权益到期YYYY-MM-DD/约N周，一单取第一）+fillExpectTime双前置（tab守卫截胡路径同标+legacy sane早退+三级兜底三路由全覆盖——勘正②）②rawRemark丢弃行四分支留痕（服务时间噪声/400热线/三联行/电话守卫/VIN守卫）+compact removed[]+tab路径=一字不丢③地址隔离markAddressIsolate（orderNo空/GEO_NAME_RE区县后缀——勘正①REGIONS不含区县/isWholeParagraphAddress锚点镇乡村路街巷楼栋楼避单号元室撞字——修真③）④地址污染isPollutionToken（CGN/ORA/BYDAH/HW/≥12位+渠道词）⑤欧拉ORA单号+修真①电话边界（?<![A-Z0-9]）⑥回填backfillExpectTime plan/apply幂等+App挂载时序在purge后⑦**purge豁免一行**（appointmentDateSource==='expect'不清——技术性必要，不豁免则回填次日被P0-229-R2清掉=功能自废；最小改+施工队已呈报，核验裁通过，甲方终裁）；build三连过+合并后build复跑0错；部署run 51035634132 success；version.json对拍b1fdba7（构建10:36:38） |
| P0-305 双轨对拍闸 | 77606da（合并分支@671847b7ab，API直过——同文件并集如任务书预判零冲突） | 复验全过：①规范文档落仓（specs/2026-12-22-feature-field-spec.md 八组字段契约：身份/地址/商品/车辆/时间/状态/备注/质量，每组规则+输出格式+空值约定）②新轨parserNormalize.ts纯增量119行——normalizeTrack2每字段独立从block计算不读老轨（红线：对拍意义）+单号五前缀（ORA…INS/BYDAH/CGN/HW/纯数字10-20位带边界）+VIN17位边界+电话左边界+双联系人pair+电表三态+期望时间四模式（与304同口径）+rawRemark剔除规则③闸=parser.ts出口if(isDualTrackCompareOn())开关内才跑=关闭零开销；parsedItemsToOrders映射parseDiff/track2（与304三字段映射同文件并集）④对拍差异页ParseDiffPage（字段名/老值/新值/原因+总开关滑块）+Settings菜单条目带角标+/settings/parse-diff静态路由（301同口径）⑤红线三查：引擎函数体零动（diff无parser-engines）/业务永用老轨（只挂_diff/_track2）/对拍只读不回写；build三连过；部署run 51044209449 success；version.json对拍77606da（构建11:20:27，notes头条=设置-对拍差异） |
| P0-307 SW缓存原子换版 | 9f9e4fc（合并分支@d0e062e325） | 复验全过（根治12-22 19:18真机卡启动页：19:19部署305→SW后台换HTML但新bundle未下载→刷新504死页）：①diff恰3文件且**sw.js纯增量+36/-0**（install/activate/PRECACHE_NOW/SWR逐字零改动，src/空diff）②extractPrecacheUrls从新HTML正则提取/assets/*+manifest+icon→Set去重绝对URL（新bundle自动匹配）③downloadAssetsAtomically串行下载+单资源10s放宽+整体60s上限+全成才resolve（原子性=失败已put资源无害幂等，HTML绝不半换）④newTag块内插入=res.clone().text()读HTML（不消费res）→原子下载→全成才put HTML+NEW_VERSION（L90语义不变）→失败throw被外层catch静默=旧版原样⑤stub测试复核8PASS/0FAIL（全成换版4断言/任一504不换3断言/命中即返1断言）⑥build三连过+dist常量实证（10s/60s/install兜底addAll在，函数名minify抹除属正常）；合并9f9e4fc636 API直过；部署run 51048749715 success；version.json对拍9f9e4fc（构建11:44:24） |
| P0-306 家庭网刷新自动查更+静默下载流 | c113f22（合并分支@1684562aa2，基底c4f932aa含307原子换版） | 复验全过（甲方19:16令「连上xiaoli1/xiaoli刷新有更新就提示，后台静默更新，完成提示，我点立即更新；提示都在顶部，立即更新最好中间偏下手指好点」）：①useVersionCheck重写+95/-79=UpdatePhase状态机（idle/downloading/ready/failed，phaseRef+state双轨防重入）+runSilentDownloadBody模块级纯函数（backup→update()5s超时→等installed→PRECACHE_NOW→DONE/FAIL返bool；注释铁律绝不SKIP_WAITING/reload）+startSilentDownload（isAllowedNetwork门最前非家庭网toast零下载+downloading重入守卫+失败toast下次重试）+activateNewVersion（仅ready点按触发双通道SKIP_WAITING+controllerchange+2s兜底=补3b语义）②App.tsx删居中弹窗整块（dismiss残留=0）+mount自动checkNow（checkingRef防重入）+顶部44px横幅（pointer-events-none不拦截+可×不影响后台下载）+ready中间偏下58%操作卡h-12大按钮（拇指位）+关闭降级绿色横幅保入口③红线三查：非家庭网零请求（stub样例1 fetchCount=0）/下载完成前零SKIP_WAITING（样例2/3 posts序列）/失败旧版完整可用幂等续传；diff恰4文件未点名零改动；build三连过；合并c113f22e71 API直过；部署run 51050258200 success；version.json对拍c113f22（构建11:52:26，notes头条=家庭网刷新自动查更） |
| P0-306-R1 下载进度条+6路并行 | 5afad0f（合并分支@1d7394e4f3，基线f388a4ed含306） | 复验全过（甲方20:07令「顶部进度条+尽量多线程」治20:00真机反馈非静默等待长）：①sw.js PRECACHE_NOW addAll黑盒→手动并发worker-pool：Promise.all(Array.from({length:Math.min(6,urls.length)},worker))共享cursor=并发峰值恰6（stub实证）+单资源fetchWithTimeout 10s（307同口径）+整体60s=timedOut停发新请求/在途10s自收尾/未attempted计failedUrls；done++后report()每资源发PRECACHE_PROGRESS（JS单线程无竞态=单调）+全成DONE/任一failedUrls>0 throw带数组→FAIL（旧页面只看type仍兼容）+重试幂等（cache.put覆盖）；**删3行全为旧addAll分支=307原子段/install兜底/activate/SWR零动硬证据**②useVersionCheck+13/-4=runSilentDownloadBody加onProgress回调+PRECACHE_PROGRESS监听→updateProgress状态（相位机零动）③App+12/-2=横幅内嵌3px进度条（宽=done/total%）+「下载中X%(done/total)」无消息回落原文案；stub五断言全过（并发6/PROGRESS单调1..20/全成DONE末条100%/504 FAIL failedUrls精准/307锚点PASS）；build三连过；合并5afad0ffa5 API直过；部署run 51055060624 success；version.json对拍5afad0f（构建12:17:17，notes头条=下载可视化） |
| 【真机反馈·待立项】P0-306 静默性未达预期 | 甲方20:00报：「不是静默，我已经等了半天了」——19:54设备9f9e4fc→19:59才c113f22，家庭WiFi刷新后未现「后台悄悄下载完→弹立即更新」顺滑流；等待感知长（具体卡点=待施工窗真机复现：可能=第一次下载bundle大/网关探测耗时/横幅未出现/查更触发时机）。核验窗不参与诊断（甲方12-22 18:26令）；建议监理按304-R1模式收编306-R1（真机走查链：mount checkNow→isAllowedNetwork探测→PRECACHE_NOW下载→DONE→ready卡，逐段计时） |
| P0-302 完工时刻+按天倒序 | 51c85ec（合并分支@7f14c474a0，解releaseNotes冲突取main版——302行已由R2合并笔带入） | 静态逐字：types可选字段completionDateTime?:string（修真bug②问号）/orderStore completeOrder唯一出口记时刻（本地时区内联格式化，P0-228注释不动）/useOrderList completeDate分支=天级倒序+同天HH:mm倒序+无时刻返回0稳定排序（修真bug①desc方向已修）/OrderCard双分支（有时刻「月-日 时:分」优先，无字段回退原MM/DD原行保留）/releaseNotes；diff恰5文件零混笔；统计/对账/导出零触碰；合并409→本地git解冲突（仅releaseNotes）→push@51c85ec；部署run 50831631918 success；version.json对拍51c85ec（构建15:16:37，notes双条R2+302与功能一致） |
| P0-301 全量打包+手动更新+家庭网络门+SW install空载 | 092c0b7（合并分支@4890c3a0，载荷d8f0516180+4890c3a078） | 复验全过：①A全量打包routes 15个lazy全转静态（全库扫全，不止4页）②B.1自动检查全关（NEW_VERSION void/visibilitychange删/启动checkVersion删）③B.3 statechange等installed→confirm才SKIP_WAITING ④**打回R1返工三件套**——isAllowedNetwork（蜂窝绝对禁复用P0-300判定+网关指纹6候选含192.168.31.1小米/no-cors+1s AbortController探测/成功存指纹下次只探该IP<1s/连续失败清指纹重扫/拒绝文案「仅家庭网络（xiaoli/xiaoli1）可更新」逐字/checkVersion与handleUpdate全部门控）+sw.js手术（install改空Promise.resolve=脚本比对可过绝不拉资源/P0-099 skipWaiting取向废弃/新增PRECACHE_NOW消息addAll全套→PRECACHE_DONE/FAIL回传/失败toast+return重试幂等续传/手动链installed后发PRECACHE_NOW→DONE→confirm才切换）⑤验收6刷新零下载结构性达成（install空载+294保留2版旧缓存继续服务）；dist双实证（sw.js PRECACHE_NOW存在/install段无addAll）；build三连过；合并API直过；部署run 50767171010 success+version.json对拍092c0b7（构建12/21 09:12，notes头条=离线模式升级） |

### 待办
- P0-247 v4/249：甲方裁暂停（不提示不重提）；P0-248 待施工；V4 优化单挂起等甲方补图。

## 一、窗口身份与对接链
- 角色：v3 核验窗；上岗先读 VERIFY-ONBOARDING+SUPERVISOR-HANDOVER；下窗令"核验"=按任务书口径过秤，文书落库即送达。
- **双窗走仓库看板** WINDOW-SYNC.md（禁口头同步禁单方定论）。
- **部署归本窗**（RULES L70-72）：施工队只编码/Build/交付，部署/回滚统一本窗，结果写回 delivery/快照；Pages 500 判式见 ENV-PITFALLS。
- 复验纪律：施工队声明不采信，以本窗 runner 实证为准。

## 二、在途（按优先级）
| 单 | 状态 |
|---|---|
| P0-284-R1 双表键名兼容 | 待验（@306f141，本文件蒸馏时已交付） || P0-284-R1 双表键名兼容 | ✅销号 @4e375f7：sp=settlementPrice??customerPrice??m.unitPrice；runner真实增项名六回归全过——比亚迪专业开孔60→80/五菱保护箱60→350（核心场景）/无diff/首完[]/保留快照/勘测单表价预填×2=700（裁定A）；部署run 48829803256+version.json对拍4e375f7 |
| P0-286 分列守卫双模(空格样本) | ✅销号 @d709771：tryColumnParse双模——tab走原逻辑/无tab走p0286SplitByFeature（电话锚点+stops截断+VIN边界+地址去重[8225]清洗+6位短单号放宽+NAME_RE校验不过落旧引擎零误杀）；备注扫描短键优先（长城<长城坦克）+车型紧邻判定（坦克）+预排日期转ISO；runner六样本全过——A金先生（238589/挚达/0米/壁挂）B范志浩（9221463480/长城坦克/VIN/苏宁/12-11）四旧样本零退化；diff恰engines+83/-25；部署run 48952036505+version.json对拍d709771 |
| P0-287 欧拉/坦克候选=长城增项表 | ✅销号 @66b45dd：isChangchengOrder(欧拉/坦克/长城→true)——MaterialPicker showChangchengTemplate(filter brand==='长城')+useCompletion findAddonMaterial品牌定向target='长城'+OrderComplete传参，与P0-113挚达模式同构；batch13数据brand=长城23项(西安领充21项不动)settlementPrice全有值；runner：欧拉单「充电桩防护箱及安装」→长城项sp350/坦克单「单相电表」→sp100；build三连过+部署run 49087993612 success+version.json对拍66b45dd；**知会：候选实测23项vs任务书图一21项，全展示待甲方复核** |
| P0-288 勘测页辅材候选=长城表 | 4ba3e22（直推main，载荷@a22c7ed8） | **监理兼施工**（16:40宋连宇单报障勘测弹窗0候选/16:46甲方确认价格表即该单）：useSurvey.brandAddons定向链加isChangchengOrder档→addonMaterialsData.filter(brand='长城')23项，补齐P0-287勘测页链缺口；京东/万帮/挚达/默认/P0-240兜底零触碰；diff+4/-1恰useSurvey.ts；build三连过+部署run 49089158378 success+version.json对拍4ba3e22（构建12/13 08:50） |
| P0-289 挚达电商0米套包增项表 | ✅销号 @82ae8f5（原撞号P0-288改号）：29项照图誊录customerPrice=settlementPrice（线缆30/48/65、安装100/150、套包1390等）、costPrice全null待甲方补、brand='挚达电商'、freeQuota0；isZhidaEcommerceOrder（平台含挚达且packageMeters='0'，brand void）分流——MaterialPicker嵌套电商表/原zw表二选一、useCompletion表价匹配brandKey定向、OrderComplete传参；runner：+0米true/+30米false/比亚迪false/电商表29项价同源/金先生单线缆→sp30/五菱保护箱仍zw350零影响；build三连过+部署run 49090168407 success+version.json对拍82ae8f5 |
| P0-290 勘测页辅材候选=挚达电商表 | 270f241（直推main，载荷@f30f7f8b） | **监理兼施工**（甲方17:03「别忘了勘测页」——P0-289同款勘测页链缺口）：useSurvey定向链加电商档且**置于ZW档前**（金先生单平台挚达电商先命中ZW判定的顺序陷阱）；京东/万帮/长城288档/默认/兜底零触碰；diff+5/-2恰useSurvey.ts；语义链实证：金先生单→电商29项/普通挚达非0米→ZW表/欧拉坦克→长城表；build三连过+部署run 49090725791 success+version.json对拍270f241（构建12/13 09:07） |
| P0-291 勘测计费与候选同源 | 8027926（直推main，载荷@aeeac45f） | **监理兼施工**（甲方17:12报障勘测报告「线缆13米×¥30=¥520」——读码实证：计费catalog=mergedAddonCatalog（getBrandAddonsWithOverrides（品牌，全集））与候选brandAddons各选各表，全集find同名线缆命中ZW旧表sp40→13×40=520显示30；计算出口盘点：真正算钱6出口，病灶=勘测计费+勘测成本同查未定向catalog）；修复=useSurvey提取addonSource（五档定向一次算定），mergedAddonCatalog与brandAddons同源消费；runner：金先生390（原520）/宋连宇长城23项/比亚迪全集619项零变化；diff+20/-12恰useSurvey.ts；build三连过+部署run 49100058580 success+version.json对拍8027926（构建12/13 10:47） |
| P0-293 台账对账·合并全量版 | 330c053（task分支合并@722db5fb，载荷@5e820cd） | 复验全过：四新文件577行——parseLedger（sheet月提取阿拉伯+中文数字双正则/表头认列不认位/重复表头跳过/姓名为空跳过=合计行剔除/销售明细表break/cleanNameText全角转半角去*/cleanPhone去.0只留数字）+matchLedger（宽身份：电话集合=order.phone+原文全部11位/姓名集合+子串验证/地址剥省市区县/✔🟠🔴🟡四级/仅🔴触发searchLedgerForOrder回查/零金额）+Modal（月份自动=最后已核下一月/双栏/分组真table🔴默认展开/每组复制TSV/金额一律不出现）+store cdz_ledger_reconcile_v1只存计数；取数activeOrders排除回收站+getOrderBusinessDate唯一入口；Statistics入口绿钮旁；红线不核价格全落实；runner 12断言独立复核全过+build三连过；task分支三件套（载荷+delivery+分支内翻牌）通道最规范；部署run 49959417366 success+version.json对拍330c053（构建12/17 02:28） |
| P0-294 启动3秒SLA | 0aed38a（task分支合并@fd2123be，载荷@a2248bb） | 复验全过：index.html骨架屏（内联CSS0依赖#root内JS就绪前立即可见）/App.tsx（顶层useEffect稳定id移除插startChangeQueue后禁路由依赖）/sw.js五处手术逐字——fetchWithTimeout（AbortController+3000ms+finally清计时）/offlineFallback离线页兜底（替换Response.error）/activate保留2版缓存（sort+slice）/sw.js自身排除在version.json排除后导航分支前（SW更新必打网络）/导航未命中fetchWithTimeout→写缓存→catch→caches.match index→c||offlineFallback，静态refresh套超时catch→cached||refresh.then(res||504)分支闭合不挂起；diff恰5文件零越界（293载荷/version.json/NEW_VERSION消息链未动）；build三连过+dist三自查（骨架屏9处/AbortController/504）；合并API409（WINDOW-SYNC冲突）→本地合并解冲突（293增补行+294交付行双保留）push@0aed38a86f；部署run 49960028632 success+version.json对拍0aed38a |
| P0-293-R1 xlsx静态打包+双栏配对对齐 | dd401cb（合并分支@568ee89，载荷同前） | 复验通过：diff 5文件与任务书逐字——A静态打包（顶部import * as XLSX+删动态import）/B alignPairedRows（系统序并排+sysOnly/ledgerOnly双沉底原序）+badFieldsOf精确短语（修真bug：试配理由串含「姓名+地址」字样致全误标→精确匹配）+AlignedRowView（grid-cols-2双栏+KIND_STYLE四态+FieldLine bad标红font-semibold text-red-600+占位「— 系统无 —/— 台账无 —」）；比对引擎reconcilePeople零触碰；build三连过+dist双实证（主chunk awaitimport残留0/sw precache含xlsx）；新发现引擎bug=地址清洗不对称（buildSysPerson转小写vs台账侧不清洗→A栋/B路全误判🟠）已上报P0-295候选；扫描事故备忘：核验窗12:49/12:50两轮分支扫描用关键词过滤漏R1分支，纪律=分支头快照全量对拍已固化 |
| 扫描事故备忘(253-5教训) | 核验窗漏验P0-293-R1事故 | 根因：分支扫描按关键词(294)过滤而非全量分支头对拍，R1分支(task/…-P0-293-R1-…)漏网两轮到甲方13:55点名才验；处置：R1已复验合并部署销号@dd401cb；纪律固化=每轮口令分支快照全列+与已销号清单对拍，关键词过滤禁用于分支扫描 |
| P0-293-增补 仅已完成参与核对 | 83a6928（直推main，载荷@e33e97c8） | 甲方12-17令『系统侧截取已完成订单参与核对，别的不用管』：LedgerReconcileModal L104取数过滤加o.status==='已完成'（一行+注释，其余零动）；build三连过；部署run 49980573085 success+version.json对拍83a6928（构建12/17 05:04） |
| 撞号备忘 | P0-288双窗同号事故：本窗（监理兼施工，勘测页长城表）16:48销号@4ba3e22在先；施工队（挚达电商表）16:54交付不知撞号——处置：本窗销号行保留+施工队单改号P0-289；教训：双窗并行出书前先扫看板取号 |
| P0-247/249 | 甲方裁暂停 |
| P0-248 漏保矩阵 | 待施工（10 天无动静） |

更早 238-250 销号行、P0-252/257/265/268/269 逐单 runner 明细——archive。
