# 核验窗交接书（蒸馏版 2026-12-12）

> 全文明细（含全部销号实证链/打回令原文/历史单逐单记录）已归档：`.monkeycode/docs/verify-handover-archive.md`。本文件只留骨架与指针。

## 〇、计分淘汰制（2026-12-22 21:56 甲方令，交接必读）
本窗（核验队）起评 10 分，每坑扣 2 分，归零关闭。**核验队有权扣施工队分**（凭据=PITFALLS 档案/打回记录，禁拍脑袋）；**监理有权扣本窗与施工队分**。**开局三查（禁猜，12-22 22:14 首案教训：自猜分支名 404 被扣 2 分）**：分支名/SHA 只从 WINDOW-SYNC 面板"东西在哪"列原文或 TASK 书取，禁凭命名规律猜；本窗当前分与明细见 `.monkeycode/docs/PITFALLS.md` 第八节；交班必须在交接包写明"本窗计分剩 X/10"。**奖励（21:59 甲方令"互相监督"）：好单每单 +1 分，三方互判，满 20 分兑 2 次免做任务；本窗有权给施工队好单加分，监理有权给本窗加分，分歧甲方裁**。

## 〇、本窗任期与扫描铁律（2026-11-27 起）
- 扫描姿势：main 通道+task/* 分支逐个开 specs 查 delivery+看板通道，三通道缺一不可（253-5/256/260/259 四连误判教训）。
- 环境坑：git HTTP/2 断流→全程 GitHub API（merges/git database/contents）；API 更新 ref 不触发 push 事件，Pages 部署须 workflow_dispatch；令牌故障先查自身引号展开（曾误报令牌失效）。
- 详细环境坑另见 ENV-PITFALLS.md。

### 本窗经手销号（明细全在 archive）
| 单 | 销号@SHA |
|---|---|
| 更早 P0-238~269（13+单） | 见 archive |

### 本窗经手打回（明细全在 archive）
| 单 | 判定@SHA | 一句话根因 |
|---|---|---|
| P0-304 期望时间+rawRemark+地址隔离 | b1fdba7（合并分支@2c3c923ec1，解releaseNotes双头插并集=304+303两行同留） | 复验全过：①期望时间extractExpectTime（M.D区间原样/权益到期YYYY-MM-DD/约N周，一单取第一）+fillExpectTime双前置（tab守卫截胡路径同标+legacy sane早退+三级兜底三路由全覆盖——勘正②）②rawRemark丢弃行四分支留痕（服务时间噪声/400热线/三联行/电话守卫/VIN守卫）+compact removed[]+tab路径=一字不丢③地址隔离markAddressIsolate（orderNo空/GEO_NAME_RE区县后缀——勘正①REGIONS不含区县/isWholeParagraphAddress锚点镇乡村路街巷楼栋楼避单号元室撞字——修真③）④地址污染isPollutionToken（CGN/ORA/BYDAH/HW/≥12位+渠道词）⑤欧拉ORA单号+修真①电话边界（?<![A-Z0-9]）⑥回填backfillExpectTime plan/apply幂等+App挂载时序在purge后⑦**purge豁免一行**（appointmentDateSource==='expect'不清——技术性必要，不豁免则回填次日被P0-229-R2清掉=功能自废；最小改+施工队已呈报，核验裁通过，甲方终裁）；build三连过+合并后build复跑0错；部署run 51035634132 success；version.json对拍b1fdba7（构建10:36:38） |
| P0-305 双轨对拍闸 | 77606da（合并分支@671847b7ab，API直过——同文件并集如任务书预判零冲突） | 复验全过：①规范文档落仓（specs/2026-12-22-feature-field-spec.md 八组字段契约：身份/地址/商品/车辆/时间/状态/备注/质量，每组规则+输出格式+空值约定）②新轨parserNormalize.ts纯增量119行——normalizeTrack2每字段独立从block计算不读老轨（红线：对拍意义）+单号五前缀（ORA…INS/BYDAH/CGN/HW/纯数字10-20位带边界）+VIN17位边界+电话左边界+双联系人pair+电表三态+期望时间四模式（与304同口径）+rawRemark剔除规则③闸=parser.ts出口if(isDualTrackCompareOn())开关内才跑=关闭零开销；parsedItemsToOrders映射parseDiff/track2（与304三字段映射同文件并集）④对拍差异页ParseDiffPage（字段名/老值/新值/原因+总开关滑块）+Settings菜单条目带角标+/settings/parse-diff静态路由（301同口径）⑤红线三查：引擎函数体零动（diff无parser-engines）/业务永用老轨（只挂_diff/_track2）/对拍只读不回写；build三连过；部署run 51044209449 success；version.json对拍77606da（构建11:20:27，notes头条=设置-对拍差异） |
| P0-307 SW缓存原子换版 | 9f9e4fc（合并分支@d0e062e325） | 复验全过（根治12-22 19:18真机卡启动页：19:19部署305→SW后台换HTML但新bundle未下载→刷新504死页）：①diff恰3文件且**sw.js纯增量+36/-0**（install/activate/PRECACHE_NOW/SWR逐字零改动，src/空diff）②extractPrecacheUrls从新HTML正则提取/assets/*+manifest+icon→Set去重绝对URL（新bundle自动匹配）③downloadAssetsAtomically串行下载+单资源10s放宽+整体60s上限+全成才resolve（原子性=失败已put资源无害幂等，HTML绝不半换）④newTag块内插入=res.clone().text()读HTML（不消费res）→原子下载→全成才put HTML+NEW_VERSION（L90语义不变）→失败throw被外层catch静默=旧版原样⑤stub测试复核8PASS/0FAIL（全成换版4断言/任一504不换3断言/命中即返1断言）⑥build三连过+dist常量实证（10s/60s/install兜底addAll在，函数名minify抹除属正常）；合并9f9e4fc636 API直过；部署run 51048749715 success；version.json对拍9f9e4fc（构建11:44:24） |
| P0-306 家庭网刷新自动查更+静默下载流 | c113f22（合并分支@1684562aa2，基底c4f932aa含307原子换版） | 复验全过（甲方19:16令「连上xiaoli1/xiaoli刷新有更新就提示，后台静默更新，完成提示，我点立即更新；提示都在顶部，立即更新最好中间偏下手指好点」）：①useVersionCheck重写+95/-79=UpdatePhase状态机（idle/downloading/ready/failed，phaseRef+state双轨防重入）+runSilentDownloadBody模块级纯函数（backup→update()5s超时→等installed→PRECACHE_NOW→DONE/FAIL返bool；注释铁律绝不SKIP_WAITING/reload）+startSilentDownload（isAllowedNetwork门最前非家庭网toast零下载+downloading重入守卫+失败toast下次重试）+activateNewVersion（仅ready点按触发双通道SKIP_WAITING+controllerchange+2s兜底=补3b语义）②App.tsx删居中弹窗整块（dismiss残留=0）+mount自动checkNow（checkingRef防重入）+顶部44px横幅（pointer-events-none不拦截+可×不影响后台下载）+ready中间偏下58%操作卡h-12大按钮（拇指位）+关闭降级绿色横幅保入口③红线三查：非家庭网零请求（stub样例1 fetchCount=0）/下载完成前零SKIP_WAITING（样例2/3 posts序列）/失败旧版完整可用幂等续传；diff恰4文件未点名零改动；build三连过；合并c113f22e71 API直过；部署run 51050258200 success；version.json对拍c113f22（构建11:52:26，notes头条=家庭网刷新自动查更） |
| P0-306-R1 下载进度条+6路并行 | 5afad0f（合并分支@1d7394e4f3，基线f388a4ed含306） | 复验全过（甲方20:07令「顶部进度条+尽量多线程」治20:00真机反馈非静默等待长）：①sw.js PRECACHE_NOW addAll黑盒→手动并发worker-pool：Promise.all(Array.from({length:Math.min(6,urls.length)},worker))共享cursor=并发峰值恰6（stub实证）+单资源fetchWithTimeout 10s（307同口径）+整体60s=timedOut停发新请求/在途10s自收尾/未attempted计failedUrls；done++后report()每资源发PRECACHE_PROGRESS（JS单线程无竞态=单调）+全成DONE/任一failedUrls>0 throw带数组→FAIL（旧页面只看type仍兼容）+重试幂等（cache.put覆盖）；**删3行全为旧addAll分支=307原子段/install兜底/activate/SWR零动硬证据**②useVersionCheck+13/-4=runSilentDownloadBody加onProgress回调+PRECACHE_PROGRESS监听→updateProgress状态（相位机零动）③App+12/-2=横幅内嵌3px进度条（宽=done/total%）+「下载中X%(done/total)」无消息回落原文案；stub五断言全过（并发6/PROGRESS单调1..20/全成DONE末条100%/504 FAIL failedUrls精准/307锚点PASS）；build三连过；合并5afad0ffa5 API直过；部署run 51055060624 success；version.json对拍5afad0f（构建12:17:17，notes头条=下载可视化） |
| P0-304-R1 真机验收修复（倒计时/污染/均胜默认/长单号/出区） | 928e7f4（合并分支@b87707972c，API直过） | 复验全过（甲方18:40-19:00真机验收5问题）：①倒计时repository.resolveCountdownDate=M.D/M.D-M.D按本年推算（区间取止日+合法性校验）解析不出返null禁NaN②王小红尾巴= cleanCompactAddress增量剔功率尾（7KW）+渠道品牌词尾（日产BRAND_WORDS词表单token）进rawRemark留痕；CGN/等桩304既有未动③比亚迪=均胜=解析侧parsedItemsToOrders入库层默认（识别出其他平台不覆盖）+存量回填backfillBydJunsheng（重解析rawText识别出平台值填识别值无则均胜/幂等零写入）④长单号=ORDER_NO_PREFIX_RE增BYDAH\d+compact身份行增BYDAH[A-Z0-9]{15,}+姓名段[一-龥]{2,4}→{1,4}（章单单字名根因：原正则不认单字名→身份行失败→错抓迎江区当地名）+流式行内/整行/p0286三单号口同增⑤隔离区自动出区=backfillAddressRelease重跑parseBlock过sanity→清标记回正常区+保守修正（orderNo原空才补/姓名原空或地名后缀才补/地址原空或整段不可读才替换）已人工整理字段不碰；**2 FAIL处置合规双证**：P0-141/P0-227期望appointmentDate空串 vs 304已销号口径=权益到期提炼（FAIL=历史遗留期望，非本单引入；diff面证304-R1未碰时间逻辑+施工队基线对照实证）；红线=补桩米数零碰/305对拍闸零碰（parser.ts 90-91原样）/旧样例零改期望；build三连过；部署run 51059094778 success；version.json对拍928e7f4（构建12:37:43） |
| P0-307-R1 SW层自保底（鸡生蛋死锁根治） | 269a764（合并分支@4e9595b91b，API直过） | 复验全过（根治12-22 20:18真机死锁：新HTML已服务+bundle未缓存+App挂载前自动下载永不触发）：①模块级inFlightFull（join同一Promise+settle清引用）+RESCUE_TIMEOUT_MS=90000（弱网40-60s拉1.4MB留余量）+lastServedHtmlUrls②ensureFullDownload幂等入口复用307 downloadAssetsAtomically（注释禁复制第二份=任务书铁律）失败静默③checkAndBackfill=导航服务后served.clone().text()读HTML→extractPrecacheUrls→逐cache.match查缺→missing>0才后台全套下载（不缺不下载零浪费）④导航分支包servedPromise+event.waitUntil同步注册+respondWith(servedPromise)=事件生命周期内完成（铁律）；删3行=旧wrapper括号=命中即返/307比对/离线兜底语义零动⑤静态分支join：!cached且(inFlightFull或lastServedHtmlUrls.has)→不开并行网络请求直接join→race(ensureFullDownload,90s)→catch→缓存服务→hit或504；join条件含HTML引用它=覆盖死锁场景（bundle请求来→启动下载+等待服务）；refresh惰性化=rescue路径零并行（stub总下载次数=1实证）；stub四场景全过（join零二次/主动补/原子红线puts=11无HTML混入/90s超时504）；306-R1三锚点（PRECACHE_PROGRESS、Math.min(6)、failedUrls）零动实证；build三连过；部署run 51062748665 success；version.json对拍269a764（构建12:56:17，notes头条=弱网更新不死锁） |
| 【真机反馈·待立项】304-R1 比亚迪回填真机未生效 | 甲方21:07长截图：满屏比亚迪单仍显「缺平台」（吴俊/胡先生/方兴春/汪秀霞/李的求/许春花/章/葛念/汪中杰/陈纤×2），同图倒计时全正常（还剩2/4/6/9天、今天装、已过期39天=304-R1倒计时修复生效）+方兴春/章已出隔离区地址干净（BYDAH单号入位=304-R1兼容生效）。核验窗取证：①backfillBydJunsheng.ts源码逐行核=筛选（platformName空串/undefined/纯空格均判空）/重解析识别值优先缺省均胜/幂等/单单异常隔离=逻辑无缺陷②App.tsx挂链=schedule+setTimeout与出区回填同链（调用点实证在）③runner实证parsedItemsToOrders比亚迪无平台样例=platformName均胜生效。**代码层三证全过、真机零生效**→疑点=「缺平台标签显示判定 vs 回填筛选判定」口径差（疑：设备里这些单platformName字段实际非空但不识别，或brandName与显示胶囊字段不一致=回填查brandName==='比亚迪'严格匹配落空）；本地字段值核验窗不可见（数据红线）。建议监理收编304-R2：①设置页手动回填入口让甲方先点一次（手动也0单=plan筛选坐实；手动成功=启动链时序）②真机联调：plan明细打log+对照「查看原始记录」平台字段 |
| 【核验自查·补证】设置页手动入口=空头支票 | 甲方21:10训诫「能不能不靠猜自己去看」——核验窗实查：backfillBydJunsheng.ts 导出 runBydPlatformBackfillManual()（注释「设置页手动入口：可重复执行」），但 **SettingsPage.tsx 全文 grep Byd/均胜=0 次命中**=手动入口函数写了、页面零引用=交付缺件（delivery 自称「设置页手动入口照 backfillBrand 惯例预留」=预留≠挂上）。304-R2 素材追加：①补挂手动入口（或删注释防误导）②主疑仍是启动链筛选口径（启动链挂点实证在、代码无缺陷、真机零生效） |
| 【甲方定性·双不合格】304-R1 比亚迪平台默认未达效 | 甲方21:14令：「仅针对比亚迪的，施工队施工不合格，核验也不合格」——原因总结（报监理窗）：**施工队不合格**=①交付缺件：设置页手动入口函数导出但零引用（空头支票）②验收盲区：回填单的全部自证跑在脱敏样例+幂等二跑，唯独没验"真机存量单字段值"这个核心场景③结果：真机满屏缺平台，甲方口径（比亚迪=均胜）未落地。**核验窗不合格**=①复验包=静态diff+runner样例+施工队自证三件套全过即销号，真机有效性零验证②同型错误二次发生：19:02 甲方真机验收刚抓过一轮（304-R1 的由来），本次复验未把"比亚迪单真机是否带上均胜"列为强制项③销号部署后才靠甲方截图发现失效。整改=304-R2 强制项：真机走查（导入/回填后比亚迪标签实查）列为复验通过必要条件，缺此项不得销号 |
| 【真机事故·待立项】P0-307 原子换版路径真机首走卡启动 | 甲方20:19报：「只是在首页刷新一下，就这样子」（截图20:18卡「正在启动…」转圈，状态栏WiFi在+5KB/s弱网）——时间链：20:17:17部署306-R1(5afad0f，HTML/bundle哈希变)→20:18甲方家庭网首页刷新→卡启动页。性质：**307原子下载路径（SW后台ETAG比对→downloadAssetsAtomically）首次真机执行即现卡死**——此前19:54→19:59甲方更新走的是306 PRECACHE_NOW触发路径（非307路径），307该路径真机零走查（销号时仅stub+静态+build）。同型于18:23/19:18「新HTML配缺包卡启动」但未定根因（核验窗不参与诊断，甲方12-22 18:26令）。建议监理收编307-R1或306-R2：真机逐段计时（导航→SW版本→原子下载→put HTML→下次导航），重点核两点：①原子下载期间当前导航是否真「命中即返」②弱网5KB/s下全套1.4MB下载与导航/JS请求的资源争抢。核验窗已拦停：不归因不修复 |
| 【真机事故·续证据】20:21截图=死锁链坐实 | 甲方20:21再截图（卡「正在启动…」，顶部**浏览器原生加载条在走**≈15%，状态栏WiFi+37KB/s）——链：新HTML(5afad0f)已到设备（新启动屏文案=已加载新HTML）+配套bundle未进SW缓存→React永不挂载→**306自动下载触发点=App mount=React挂载前=永远不会触发**=鸡生蛋死锁；唯一自救=浏览器硬拉bundle（37KB/s×1.4MB≈40-60s，进度条走完即进）。佐证①307原子路径（后台ETAG比对→全成才put HTML）未拦住本次（本次导航直接拿到了新HTML=缓存名里无旧index.html可返→network-first兜底分支直接返新HTML）②App层触发点太迟是结构性缺口。307-R1素材：SW层应在「导航返回的HTML所引用资源未全缓存」时主动PRECACHE兜底（不依赖App挂载）；核验窗只记录现象链，方案归施工 |
| 【真机反馈·待立项】P0-306 静默性未达预期 | 甲方20:00报：「不是静默，我已经等了半天了」——19:54设备9f9e4fc→19:59才c113f22，家庭WiFi刷新后未现「后台悄悄下载完→弹立即更新」顺滑流；等待感知长（具体卡点=待施工窗真机复现：可能=第一次下载bundle大/网关探测耗时/横幅未出现/查更触发时机）。核验窗不参与诊断（甲方12-22 18:26令）；建议监理按304-R1模式收编306-R1（真机走查链：mount checkNow→isAllowedNetwork探测→PRECACHE_NOW下载→DONE→ready卡，逐段计时） |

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
| 扫描事故备忘(253-5教训) | 核验窗漏验P0-293-R1事故 | 根因：分支扫描按关键词(294)过滤而非全量分支头对拍，R1分支(task/…-P0-293-R1-…)漏网两轮到甲方13:55点名才验；处置：R1已复验合并部署销号@dd401cb；纪律固化=每轮口令分支快照全列+与已销号清单对拍，关键词过滤禁用于分支扫描 |
| 撞号备忘 | P0-288双窗同号事故：本窗（监理兼施工，勘测页长城表）16:48销号@4ba3e22在先；施工队（挚达电商表）16:54交付不知撞号——处置：本窗销号行保留+施工队单改号P0-289；教训：双窗并行出书前先扫看板取号 |

更早 238-250 销号行、P0-252/257/265/268/269 逐单 runner 明细——archive。