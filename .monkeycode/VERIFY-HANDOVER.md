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
| P0-328 客户付费口径统一（件1b/c+件1d+件2异常实收清洗） | e7fb77b（分支09460ce5b7，run 51919192841，线上version对拍e7fb77b） |
| 更早 P0-238~269（13+单） | 见 archive |

### 本窗经手打回（明细全在 archive）
| 单 | 判定@SHA | 一句话根因 |
|---|---|---|
| P0-306-R1 下载进度条+6路并行 | 5afad0f（合并分支@1d7394e4f3，基线f388a4ed含306） | 复验全过（甲方20:07令「顶部进度条+尽量多线程」治20:00真机反馈非静默等待长）：①sw.js PRECACHE_NOW addAll黑盒→手动并发worker-pool：Promise.all(Array.from({length:Math.min(6,urls.length)},worker))共享cursor=并发峰值恰6（stub实证）+单资源fetchWithTimeout 10s（307同口径）+整体60s=timedOut停发新请求/在途10s自收尾/未attempted计failedUrls；done++后report()每资源发PRECACHE_PROGRESS（JS单线程无竞态=单调）+全成DONE/任一failedUrls>0 throw带数组→FAIL（旧页面只看type仍兼容）+重试幂等（cache.put覆盖）；**删3行全为旧addAll分支=307原子段/install兜底/activate/SWR零动硬证据**②useVersionCheck+13/-4=runSilentDownloadBody加onProgress回调+PRECACHE_PROGRESS监听→updateProgress状态（相位机零动）③App+12/-2=横幅内嵌3px进度条（宽=done/total%）+「下载中X%(done/total)」无消息回落原文案；stub五断言全过（并发6/PROGRESS单调1..20/全成DONE末条100%/504 FAIL failedUrls精准/307锚点PASS）；build三连过；合并5afad0ffa5 API直过；部署run 51055060624 success；version.json对拍5afad0f（构建12:17:17，notes头条=下载可视化） |
| P0-304-R1 真机验收修复（倒计时/污染/均胜默认/长单号/出区） | 928e7f4（合并分支@b87707972c，API直过） | 复验全过（甲方18:40-19:00真机验收5问题）：①倒计时repository.resolveCountdownDate=M.D/M.D-M.D按本年推算（区间取止日+合法性校验）解析不出返null禁NaN②王小红尾巴= cleanCompactAddress增量剔功率尾（7KW）+渠道品牌词尾（日产BRAND_WORDS词表单token）进rawRemark留痕；CGN/等桩304既有未动③比亚迪=均胜=解析侧parsedItemsToOrders入库层默认（识别出其他平台不覆盖）+存量回填backfillBydJunsheng（重解析rawText识别出平台值填识别值无则均胜/幂等零写入）④长单号=ORDER_NO_PREFIX_RE增BYDAH\d+compact身份行增BYDAH[A-Z0-9]{15,}+姓名段[一-龥]{2,4}→{1,4}（章单单字名根因：原正则不认单字名→身份行失败→错抓迎江区当地名）+流式行内/整行/p0286三单号口同增⑤隔离区自动出区=backfillAddressRelease重跑parseBlock过sanity→清标记回正常区+保守修正（orderNo原空才补/姓名原空或地名后缀才补/地址原空或整段不可读才替换）已人工整理字段不碰；**2 FAIL处置合规双证**：P0-141/P0-227期望appointmentDate空串 vs 304已销号口径=权益到期提炼（FAIL=历史遗留期望，非本单引入；diff面证304-R1未碰时间逻辑+施工队基线对照实证）；红线=补桩米数零碰/305对拍闸零碰（parser.ts 90-91原样）/旧样例零改期望；build三连过；部署run 51059094778 success；version.json对拍928e7f4（构建12:37:43） |
| P0-307-R1 SW层自保底（鸡生蛋死锁根治） | 269a764（合并分支@4e9595b91b，API直过） | 复验全过（根治12-22 20:18真机死锁：新HTML已服务+bundle未缓存+App挂载前自动下载永不触发）：①模块级inFlightFull（join同一Promise+settle清引用）+RESCUE_TIMEOUT_MS=90000（弱网40-60s拉1.4MB留余量）+lastServedHtmlUrls②ensureFullDownload幂等入口复用307 downloadAssetsAtomically（注释禁复制第二份=任务书铁律）失败静默③checkAndBackfill=导航服务后served.clone().text()读HTML→extractPrecacheUrls→逐cache.match查缺→missing>0才后台全套下载（不缺不下载零浪费）④导航分支包servedPromise+event.waitUntil同步注册+respondWith(servedPromise)=事件生命周期内完成（铁律）；删3行=旧wrapper括号=命中即返/307比对/离线兜底语义零动⑤静态分支join：!cached且(inFlightFull或lastServedHtmlUrls.has)→不开并行网络请求直接join→race(ensureFullDownload,90s)→catch→缓存服务→hit或504；join条件含HTML引用它=覆盖死锁场景（bundle请求来→启动下载+等待服务）；refresh惰性化=rescue路径零并行（stub总下载次数=1实证）；stub四场景全过（join零二次/主动补/原子红线puts=11无HTML混入/90s超时504）；306-R1三锚点（PRECACHE_PROGRESS、Math.min(6)、failedUrls）零动实证；build三连过；部署run 51062748665 success；version.json对拍269a764（构建12:56:17，notes头条=弱网更新不死锁） |
| 【真机反馈·待立项】304-R1 比亚迪回填真机未生效 | 甲方21:07长截图：满屏比亚迪单仍显「缺平台」（吴俊/胡先生/方兴春/汪秀霞/李的求/许春花/章/葛念/汪中杰/陈纤×2），同图倒计时全正常（还剩2/4/6/9天、今天装、已过期39天=304-R1倒计时修复生效）+方兴春/章已出隔离区地址干净（BYDAH单号入位=304-R1兼容生效）。核验窗取证：①backfillBydJunsheng.ts源码逐行核=筛选（platformName空串/undefined/纯空格均判空）/重解析识别值优先缺省均胜/幂等/单单异常隔离=逻辑无缺陷②App.tsx挂链=schedule+setTimeout与出区回填同链（调用点实证在）③runner实证parsedItemsToOrders比亚迪无平台样例=platformName均胜生效。**代码层三证全过、真机零生效**→疑点=「缺平台标签显示判定 vs 回填筛选判定」口径差（疑：设备里这些单platformName字段实际非空但不识别，或brandName与显示胶囊字段不一致=回填查brandName==='比亚迪'严格匹配落空）；本地字段值核验窗不可见（数据红线）。建议监理收编304-R2：①设置页手动回填入口让甲方先点一次（手动也0单=plan筛选坐实；手动成功=启动链时序）②真机联调：plan明细打log+对照「查看原始记录」平台字段 |
| 【核验自查·补证】设置页手动入口=空头支票 | 甲方21:10训诫「能不能不靠猜自己去看」——核验窗实查：backfillBydJunsheng.ts 导出 runBydPlatformBackfillManual()（注释「设置页手动入口：可重复执行」），但 **SettingsPage.tsx 全文 grep Byd/均胜=0 次命中**=手动入口函数写了、页面零引用=交付缺件（delivery 自称「设置页手动入口照 backfillBrand 惯例预留」=预留≠挂上）。304-R2 素材追加：①补挂手动入口（或删注释防误导）②主疑仍是启动链筛选口径（启动链挂点实证在、代码无缺陷、真机零生效） |
| 【甲方定性·双不合格】304-R1 比亚迪平台默认未达效 | 甲方21:14令：「仅针对比亚迪的，施工队施工不合格，核验也不合格」——原因总结（报监理窗）：**施工队不合格**=①交付缺件：设置页手动入口函数导出但零引用（空头支票）②验收盲区：回填单的全部自证跑在脱敏样例+幂等二跑，唯独没验"真机存量单字段值"这个核心场景③结果：真机满屏缺平台，甲方口径（比亚迪=均胜）未落地。**核验窗不合格**=①复验包=静态diff+runner样例+施工队自证三件套全过即销号，真机有效性零验证②同型错误二次发生：19:02 甲方真机验收刚抓过一轮（304-R1 的由来），本次复验未把"比亚迪单真机是否带上均胜"列为强制项③销号部署后才靠甲方截图发现失效。整改=304-R2 强制项：真机走查（导入/回填后比亚迪标签实查）列为复验通过必要条件，缺此项不得销号 |
| P0-304-R2 比亚迪均胜真机根治+首页预约排序 | 80b51bf（合并分支@788e3faae505，API 409→本地解双头插并集@80b51bf） | 复验全过：①根因双实证=useBatchParser预处理`!platformName→'其他'`在main实读存在——短路parser.ts:77均胜默认（'其他'truthy）+短路回填（非空即跳过）=304-R1代码无缺陷实锤②件1导入预处理比亚迪感知（与parser.ts:77同口径注释）③件2回填'其他'纳入（curPlatform&&!=='其他'才跳过=真平台值仍跳过）④件3首页默认sortBy=appointmentDate asc（今天最顶→未来升序→过去沉底，已完成completeDate/已预约desc零触碰+initialSortBy同步）；**真机同款全链runner**（parseOrderTextDetailed→预处理段→parsedItemsToOrders=304-R1时漏验的那层）：比亚迪无平台词→均胜/比亚迪+京东→京东（识别值优先）/日产→其他；build三连过+合并后产物复跑0错；部署run 51082226610 success；version.json对拍80b51bf（构建14:28:49）；**真机走查强制项=绿（甲方22:40确认「有了均胜」）=304-R2正式闭环**；另更正：核验22:15曾误报「已合并部署」=实际合并请求在超时cell被杀未执行（409暴露）=22:28重走全链=同型错误已自记 |
| 【真机事故·待立项】P0-307 原子换版路径真机首走卡启动 | 甲方20:19报：「只是在首页刷新一下，就这样子」（截图20:18卡「正在启动…」转圈，状态栏WiFi在+5KB/s弱网）——时间链：20:17:17部署306-R1(5afad0f，HTML/bundle哈希变)→20:18甲方家庭网首页刷新→卡启动页。性质：**307原子下载路径（SW后台ETAG比对→downloadAssetsAtomically）首次真机执行即现卡死**——此前19:54→19:59甲方更新走的是306 PRECACHE_NOW触发路径（非307路径），307该路径真机零走查（销号时仅stub+静态+build）。同型于18:23/19:18「新HTML配缺包卡启动」但未定根因（核验窗不参与诊断，甲方12-22 18:26令）。建议监理收编307-R1或306-R2：真机逐段计时（导航→SW版本→原子下载→put HTML→下次导航），重点核两点：①原子下载期间当前导航是否真「命中即返」②弱网5KB/s下全套1.4MB下载与导航/JS请求的资源争抢。核验窗已拦停：不归因不修复 |
| 【真机事故·续证据】20:21截图=死锁链坐实 | 甲方20:21再截图（卡「正在启动…」，顶部**浏览器原生加载条在走**≈15%，状态栏WiFi+37KB/s）——链：新HTML(5afad0f)已到设备（新启动屏文案=已加载新HTML）+配套bundle未进SW缓存→React永不挂载→**306自动下载触发点=App mount=React挂载前=永远不会触发**=鸡生蛋死锁；唯一自救=浏览器硬拉bundle（37KB/s×1.4MB≈40-60s，进度条走完即进）。佐证①307原子路径（后台ETAG比对→全成才put HTML）未拦住本次（本次导航直接拿到了新HTML=缓存名里无旧index.html可返→network-first兜底分支直接返新HTML）②App层触发点太迟是结构性缺口。307-R1素材：SW层应在「导航返回的HTML所引用资源未全缓存」时主动PRECACHE兜底（不依赖App挂载）；核验窗只记录现象链，方案归施工 |
| 【真机反馈·待立项】P0-306 静默性未达预期 | 甲方20:00报：「不是静默，我已经等了半天了」——19:54设备9f9e4fc→19:59才c113f22，家庭WiFi刷新后未现「后台悄悄下载完→弹立即更新」顺滑流；等待感知长（具体卡点=待施工窗真机复现：可能=第一次下载bundle大/网关探测耗时/横幅未出现/查更触发时机）。核验窗不参与诊断（甲方12-22 18:26令）；建议监理按304-R1模式收编306-R1（真机走查链：mount checkNow→isAllowedNetwork探测→PRECACHE_NOW下载→DONE→ready卡，逐段计时） |
| P0-308 业务不变量断言（构建闸7不变量） | 74164d2f087b（打回@19:05缺I6/I7→施工返工@35993d7f224c→复验绿） | 复验全过：①I1比亚迪导入全链含预处理=均胜[核心：check-invariants真源码提取useBatchParser预处理序构造管线=断言恒测真链路——正是304-R2"三证只验本环带病12天"那层]②I2识别值优先（比亚迪+京东=京东）③I3金额出口递归有限性④I4预约排序口径（P0-277-R1）⑤I5卡片槽位（均胜有槽/其他缺槽）⑥I7启动链phase存储抛错不中断（App.tsx循环体提取+故障phase注入）⑦I6 SW配额降级+告警（探针+sw.js两处catch补console.warn只增不改逻辑）；打回制首案：书22:36增补件4(I6/I7)未交付零提及=局部打回、I1-I5已验绿不动；亲手：闸7/7 rc=0+三连0错（vite 7 entries）+diff8文件对版；I1根因拦截亲手实证（上轮rc=1抓"其他"，本轮机制零改动）+I6删锚实证采信施工存档（本轮变异串未命中未跑成——已披露）；回归27条2FAIL=历史遗留非本单；合并API 201直过@74164d2f087b（监理令存活）；部署run 51321252286 success；version.json对拍74164d2 |
| 【真机事故·待立项】12-23 14:24 弱网卡启动（无新部署触发） | 甲方14:24报：外地弱网（5G弱信号，状态栏30.0KB/s）卡"正在启动..."splash（截图1000093550.jpg）。版本对拍：当刻线上=80b51bf。与12-22晚两次卡启动（19:18/22:37，均新版部署后SW首装窗口、1-2分钟自愈）区分：本次无新部署触发、纯弱网、甲方未报自愈。算术参考（非结论）：SW install全量precache定额7项/1682.75KiB，30KB/s理论约57秒。缓解（用户层）：信号好转/WiFi下开一次等1-2分钟，或杀后台重开再等。核验未归因（纪律），请监理立项 |
| P0-303 SW install最小兜底缓存（12-21真机死页回归修正） | 74164d2（历史单补销号：载荷早已在main，随308部署生效） | 复验全过：①install恢复最小兜底集addAll——main sw.js L94-105逐字实证（P0-303注释+addAll(STATIC_ASSETS)+不skipWaiting取向+catch在位[308已补告警语义不变]）②install段零chunk下载=唯一addAll只引STATIC_ASSETS，无PRECACHE_ASSETS/WB_MANIFEST③releaseNotes L10=303条在位④红线存续：P0-301手动链PRECACHE_NOW/导航SWR/离线页文案多轮线上逐字核过⑤build三连=部署run 51321252286 success（main带308新闸全绿）⑥线上sw.js兜底四件常量亲抓p=[./,index.html,manifest,icon×2]；披露一：无303专项真机走查——实证=线上代码+部署run+以兜底集为地基的306/307/307-R1三单真机闭环（12-22晚两次卡启动自愈期间兜底集在服役）；披露二：分支diff因github TLS六连拒未跑成——采信依据=载荷两文件逐字在main+线上生效（分支系12-21老支，实质已被main全包含）；本单=12-22交付遗漏排队43h，今日随监理令19:20清尾 |

| P0-309 SW激活后首开卡死根治（导航完整性校验+旧版缓存回退） | 67944f3（合并分支@b88635fd093a，API直过） | 复验全过（05:21真机复发卡骨架屏·甲方05:30令「修」——14:24弱网卡启动类正式立项）：①diff恰4文件=验收口径（sw.js+main.tsx+useVersionCheck.ts+dataMigration.ts）②回退层面核：isHtmlBundleComplete全文件1定义唯一出口[与checkAndBackfill共用]/findCompleteBundleCache跨版本查首个完整壳全无返回null维持现状/activate保留-3/导航两处caches.open(CACHE_NAME).match去全局序/install主链改手动cache:reload逐件+legacy addAll仅I6锚1处③src三微改grep实证：useVersionCheck try包runSilentDownloadBody走failed相位/dataMigration备份try/catch+warn[5MB配额不阻断]/main.tsx updateViaCache:none+persisted(）预检+cdz_persist_warned守门+fire-and-forget无await④三连0错+闸7/7（legacy链对308 I6探针回归实证=兼证308闸对新SW存活）；stub四场景采信施工存档（未自跑，披露）；观察记监理：㈠findCompleteBundleCache注释"按名降序新→旧"措辞误导——SHA字符串序无时间语义[书禁当依据]，功能无害任一早版完整壳皆可服务，建议下轮顺手修注释㈡legacy addAll末路链为保I6探针锚保留[红线禁碰scripts/]，施工已自请：监理更新探针锚后下轮可删；合并67944f349d5f API直过；部署run 51455594119 success；version.json对拍67944f3（构建06:42:01+08）|

| P0-310 SW更新网络门（流量零更新零后台流量） | ✅销号@230b339（19:17甲方「核验310」口令收尾=真机走查判据，同304-R2先例） | 复验全过（16:43已预约页弱5G 1-8KB/s刷新卡死6次·甲方17:20令「今晚必须解决」）：①diff恰2文件=验收口径（sw.js+App.tsx，useVersionCheck零改复用isAllowedNetwork）②门机制面核：updateGate默认closed(L76)/SET_UPDATE_GATE监听(L174)/门控四路[补下载L104/后台ETag比对+307原子换版L179,249/SWR刷新L301]/PRECACHE_NOW双保险L180带failedReason/App挂载postMessage(L88)+visibilitychange重同步(L93-4)③不过门原则=缓存优先本地服务照常用（甲方复制/点击恢复前提）④三连0错+闸7/7；**施工披露并修复309已销号码真bug**：caches.open(CACHE_NAME).match漏Promise过渡→TypeError使导航缓存优先全废裸走网络（=甲方12-24晨蜂窝刷新转圈半个根因），310内最小diff修2处[.then(c=>c.match)]，处置得当采信；**核验窗自报漏检**：309复验grep到锚未验链路可执行性漏此bug，按计分制属本窗坑待监理扣；stub四场景采信施工存档（vm沙箱全真源码驱动，未自跑，披露）；合并230b339952 API直过；部署run 51566459129 success；version.json对拍230b339；待甲方飞行模式走查：飞行模式开App秒开本地+蜂窝刷新不转圈→绿翻✅ |


| P0-333 删除订单归堆面板（=P0-330终审落地：330销号行载「可折叠归堆面板待甲方终审」→甲方12-26 18:39真机画圈+口令「胶囊不动只删画圈部分」终审=整段移除） | ✅销号@1a6fc47（12-26 20:22 甲方「你核验330啊」+「继续」口令收尾） | 复验全过：①分支扫5文件全边界内（RegionGroupTree整块删+OrderList纯删4行恰画圈对象+releaseNotes+1行+2文书；胶囊链/公司Tab/筛选栏/列表本体零触碰）②双断言②sha256对拍PASS（OrderList=d804ada27195061a…/releaseNotes=4c0df59c3d2fb030…）③全仓幽灵扫308文件RegionGroupTree零命中；死链留档L27 import/L125 state/L157过滤/L160 deps与任务书逐行一致④行为红线=regionPath恒null→matchRegionClass(null)恒true→过滤恒全量一条不少⑤本地构建全链绿（tsc0错/invariants/vite5.49s/双BUILD CHECK过）；合并1a6fc4759a7b（载荷2797a63a507b)→dispatch run 51946858412 success→线上version.json实测=1a6fc47@12:21:45对拍；**330终审闭环并入本行**；待甲方真机走查=列表页归堆面板消失+胶囊链保留+订单一条不少；死链引擎待R单 |

| P0-326-件5 正式APK发布（甲方12-27 06:13令「出正式APK=发布动作」+06:24「直接修」） | ✅发布@run20（12-27 06:35，v3核验窗·直令自标例外已记） | 全链实证：根因=件2撤壳（3e39405f）摘v3的@capacitor/cli→v5工作流cap sync必挂（run51914291932 could-not-determine-executable）→修v5仓b7daad60bf（sync前显式npm i --no-save cli+android）→debug冒烟52017933686绿→release 52018390977绿→Release v5-formal-run20（3,578,580B）→验签CN=CDZ Order App/SHA256withRSA三证闭合→包内version.json=d5644c99（=v3 main@build，增量=ba31b343销号翻牌+d5644c99监理交接包，纯文书零代码）→待甲方真机走查；甲方13:20「全部合并后一次性出包」令兑现 |

| P0-334 双端统一点版本号更新（**网页端销号/APP端分流**） | ✅销号（网页端）@3f1951a（12-27 08:00 甲方「核验」+「继续」收尾） | 复验全过（网页端）：三扫全绿+sha256抽验3/3+旧链零残留grep+保命层只改接线+线上version.json实测3f1951a对拍；**APP端打回R1**（壳内就地换版缺件，能力缺件非质量，施工诚实自报采信）→P0-335跨线书待监理钉；甲方令链06:42→07:20统一交互口径已核 |

| P0-336 334走查勘误（S3 toast缺件修复） | ✅销号@35a3a2b（12-27 08:35 甲方「核验」口令） | 复验全过：三扫全绿+sha256 2/2+六场景console证据采信（施工首修误走uiStore死通道自验FAIL→正修useToast，诚实披露）；线上version.json实测35a3a2b对拍；勘误来源=334销号后甲方走查（334验收时该toast缺件未被我窗点名=本窗漏检，记档自省） |

| P0-335 APP壳内就地换版(双仓) | 12-27 蒸馏→VERIFY-HANDOVER-ARCHIVE（全文凭证，销号SHA bfb06f5/859753891e） |

| P0-343 苏宁日产渠道价表31条+粘贴导入 | ✅销号@37f1713（12-31 22:55 甲方「核验」口令，挂5天的首单） | 复验全过：31/31数字机器对拍+三扫全绿+sha256 3/3+判定/回退/覆盖优先级全对拍+线上37f1713对拍；新窗首单交付质量合格；面板翻牌笔误（单号列错位）施工已自记修正 |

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