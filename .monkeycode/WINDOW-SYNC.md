# 窗口同步看板（WINDOW-SYNC）

> 双窗状态唯一真相源。改/并/撤任务前必先查本看板；未翻牌不得口头定论。核验窗=施工队；甲方零转述、双窗零会话，一切状态以本看板+单目录文书为准。
> 读写约定：交付即翻牌（施工队写「已交付@SHA 待验」）；结论即翻牌（核验窗写「销号@SHA」或「打回@SHA→return-R*」）；翻牌必带 commit 指针；禁口头猜状态（253-5 误判教训）。

## 当前任务面板（三窗必读 · 2026-12-17 甲方定版）
> 状态词只用 5 个：已发书 → 施工中 → 已交付待验 → 复验中 → ✅销号已部署（写别的词=没写）
> ① 一行生命周期：监理发书建行 → 施工交付改「已交付待验」+「东西在哪」必填（分支@SHA+delivery 路径）→ 核验销号改「✅销号已部署」→ 整行移底部「已归档」区（禁删，SHA/部署号是凭证）
> ② 说「没活/没要验的/都完成了」之前，面板上必须没有自己名下的行；漏接漏验=本窗全责
> ③ 板外交付=违规（12-17 R1 事故教训）；**翻牌必须直达 main**——WINDOW-SYNC 是流程设施非代码载荷，施工窗交付翻牌直接基于 main 提交本文件（禁随 task 分支等合并），核验窗销号同（12-17 已两次翻牌落分支致 main 面板滞后，监理代记补翻@59f8bf42/@b0425fed）
> ④ 窗口角色锁死：施工窗不核验、核验窗不施工不出书；兼单/代施工必须甲方当窗明确口令（12-17 核验窗自封施工被叫停事件）
> ⑧ 面板排序（监理自定）：当前任务面板各行按**最近状态变更时间戳倒序**——最新动态排最上面（状态列时间戳即排序键）。注：甲方 22:45 原令所指"完工页按天倒序"为**应用内已完成页**需求，已由 P0-302 任务书承载，勿混淆
> ⑦ 核验按序（12-21 甲方令）：核验窗一次只验一单，按「已交付待验」时间戳先后排队，销号/打回后才取下一单；状态≠「已交付待验」的行禁止启动核验（施工未交付=无货可验，预读代码可以，翻「复验中」/出结论=违规）。**交付=唯一法定起点**：三件套（推送分支+delivery+翻牌「已交付待验」）缺一=未交付——施工队"代码写完了但没交付"（在本地/未推/未翻牌）同属未交付，核验窗提前验=结论无效并按违规记（12-21 17:12 甲方补令）**自动循环至清空（12-21 23:08 甲方令）**：核验窗拿到启动口令后自动一单接一单验，销号/打回后自动取下一单，直到面板无任何「已交付待验」行才停止并向甲方报告——全程无需逐单口令
> ⑥ 时间戳铁律（12-21 甲方令，三方同规）：状态列=`状态词@MM-DD HH:MM`——监理发书带「已发书@时点」、施工接单/交付、核验启动/销号，每次翻牌即更新——监理 12-21 把老早完成的 P0-300 误报待验的教训
| 单号 | 现在该谁 | 要干什么 | 东西在哪 | 状态 |
| P0-307-R1 | 施工队 | SW层自保底：资源未命中且新版本下载中→请求join等待从缓存服务；导航后主动校验HTML引用资源并后台补下载（根治20:18鸡生蛋死锁，不依赖App挂载） | specs/2026-12-22-P0-307-R1/TASK.md，分支 task/2026-12-22-P0-307-R1-sw-selfrescue | 已发书@12-22 20:27 |
| P0-306-R1 | 施工队 | 下载进度条+并行下载：PRECACHE 改6路并行+逐资源进度上报，顶部横幅内嵌进度条「下载中 X% (done/total)」（治核验队真机反馈「非静默等待长」） | 分支 task/2026-12-22-P0-306-R1-progress-parallel@0a64b87｜delivery: specs/2026-12-22-P0-306-R1/delivery.md | 已交付待验@12-22 20:16 ✅销号已部署@12-22 20:20（治甲方20:00「非静默等待长」：PRECACHE改6路并行+逐资源PROGRESS进度上报+横幅内嵌进度条；sw.js删3行全为旧addAll黑盒=307段零动；stub五断言（并发峰值6/单调/DONE/FAIL带failedUrls）；build三连过；合并5afad0f；部署run 51055060624 success；version.json对拍5afad0f|
| P0-307 | 施工队 | SW 缓存原子换版：后台发现 HTML 变化→先全套下载配套资源→全成才换 HTML+通知；失败维持旧版（根治 19:18 真机卡启动页：新HTML配缺包） | 分支 task/2026-12-22-P0-307-atomic-swap@c2262e5 ｜ delivery:specs/2026-12-22-P0-307/delivery.md | 已交付待验@12-22 19:44 ✅销号已部署@12-22 19:48（SW原子换版：HTML变化→先全套下载配套资源→全成才换+通知；失败维持旧版零混搭；sw.js纯增量+36/-0；stub复核8PASS+build三连过；合并9f9e4fc；部署run 51048749715 success；version.json对拍9f9e4fc|
| P0-306 | 施工队 | 家庭网（xiaoli/xiaoli1）刷新自动查更：顶部横幅「后台下载中」→静默自动下载→下完屏幕中间偏下「立即更新」大按钮；失败横幅「下次刷新自动重试」；非家庭网零动作 | 分支 task/2026-12-22-P0-306-refresh-silent-update@7ecf436｜delivery: specs/2026-12-22-P0-306/delivery.md | 已交付待验@12-22 19:48 ✅销号已部署@12-22 19:56（家庭网刷新自动查更：非家庭网零请求/家庭网自动静默下载/下完中间偏下立即更新/失败旧版续用；stub三样例（非家庭网fetchCount=0/零SKIP_WAITING）；build三连过；合并c113f22；部署run 51050258200 success；version.json对拍c113f22|
| P0-304-R1 | 施工队 | 真机验收修复：倒计时NaN/王小红地址污染/比亚迪=均胜默认/长单号兼容（章+方兴春出隔离区）——19:45旧窗接单后零产出作废，20:11换窗重开 | specs/2026-12-22-P0-304-R1/TASK.md，分支 task/2026-12-22-P0-304-R1-fixes（重建） | 施工中@12-22 20:15 |
| P0-304 | 施工队 | 期望安装时间提炼+原始备注存留+地址污染隔离区+存量回填（12单实跑7类问题实证在书） | specs/2026-12-22-P0-304/TASK.md ｜ 分支 task/2026-12-22-P0-304-time-remark-isolate@2bf83fd ｜ delivery:specs/2026-12-22-P0-304/delivery.md | 已交付待验@12-22 18:20 ✅销号已部署@12-22 18:40（复验过：期望时间提炼/rawRemark全留存/地址隔离/ORA单号/回填；静态逐字+build三连+合并后build复跑0错；解releaseNotes双头插并集；部署run 51035634132 success；version.json对拍b1fdba7；**purge豁免一行=技术性必要最小改，甲方终裁**|
| P0-305 | 施工队 | 特征字段规范落仓+新轨字段补齐（电表/双联系人/VIN/单号前缀）+双轨对拍闸（老轨保底永不替换） | specs/2026-12-22-P0-305/TASK.md，分支 task/2026-12-22-P0-305-feature-spec-dualtrack | 已交付待验@12-22 19:15｜分支 task/2026-12-22-P0-305-feature-spec-dualtrack@76986e2｜delivery: specs/2026-12-22-P0-305/delivery.m✅销号已部署@12-22 19:24（双轨对拍闸：规范文档8组+新轨normalize纯增量（引擎零改动）+对拍差异页+总开关；业务永用老轨；build三连过；合并77606dae API直过（同文件并集如书预判）；部署run 51044209449 success；version.json对拍77606dad
| P0-303 | 施工队 | SW install 恢复最小兜底缓存（index.html/manifest/图标），修 12-21 真机死页回归（P0-301 过度禁预载） | specs/2026-12-21-P0-303/TASK.md ｜ 分支 task/2026-12-21-P0-303-sw-min-precache@2f9dce2 ｜ delivery:specs/2026-12-21-P0-303/delivery.md | 已交付待验@12-22 00:06 |
| P0-302 | 施工队 | 完工时刻记录（完工时刻+按天倒序：completeOrder记completionDateTime/completeDate分支天级+HH:mm倒序/卡片月-日时分优先回退MM-DD；静态逐字全过+修真bug①②已含；合并409解冲突取main版releaseNotes@51c85ec；部署run 50831631918 success；version.json对拍51c85ec）| specs/2026-12-21-P0-302/TASK.md ｜ 分支 task/2026-12-21-P0-302-completion-datetime@7f14c47 ｜ delivery:specs/2026-12-21-P0-302/delivery.md | ✅销号@12-21 23:18|
| P0-301 | 施工队 | 全量打包+手动更新（任务书三笔增补 17:00-17:03） | specs/2026-12-21-P0-301/TASK.md ｜ 分支 task/2026-12-21-P0-301-fullpack-manual-update@4890c3a ｜ delivery:specs/2026-12-21-P0-301/delivery.md | 已交付 4890c3a 待验（含17:00-17:04四笔增补） |
| P0-301-R2 | 施工队 | 补3b先下完再刷新切换语义（补3b下完即切：DONE双通道SKIP_WAITING+toast请刷新+不自动reload；build三连过；合并14d99ac；部署run 50830250084 success；version.json对拍14d99ac）| 分支 task/2026-12-21-P0-301-R2-resume-reload@d8140eb ｜ delivery:specs/2026-12-21-P0-301-R2/delivery.md | ✅销号@12-21 23:18|
| P0-298-R1 | 施工队 | 存量订单补抽：老单D款回填（rawText"带D款桩"→subBrand）+brandName补全（丰田→广汽丰田），治老单发货行仍旧格式（甲方09:55真机） | specs/2026-12-20-P0-298-R1/TASK.md ｜ 分支 task/2026-12-20-P0-298-R1-backfill@0c820c8 ｜ delivery:specs/2026-12-20-P0-298-R1/delivery.md | ✅销号 @3625087（存量D款补抽+广汽丰田补全，启动巡检幂等一次；runner 8断言+build三连过；部署run 50606475070 success；version.json对拍3625087） |
| P0-300 | 施工队 | 仅WiFi更新：蜂窝网不查更不下载（纯本地秒开），WiFi下每日一查+静默更新；每天最多一次（甲方09:47真机令） | specs/2026-12-20-P0-300/TASK.md ｜ 分支 task/2026-12-20-P0-300-wifi-only-update@70f3f17 ｜ delivery:specs/2026-12-20-P0-300/delivery.md | ✅销号 @15084ca（仅WiFi更新门：蜂窝零查零下载/WiFi每日一查静默更新；isWifiNow唯一出口+双门覆盖全链；build三连过；部署run 50610012049 success；version.json对拍15084ca） |
| P0-299 | 施工队 | 地址缺区补全（零填写）：历史订单自动学小区→区映射+缺区自动补+补不上静默标黄；设置页只读纠错不要求录入（甲方不懂区划，09:17令禁人工录） | specs/2026-12-20-P0-299/TASK.md ｜ 分支 task/2026-12-20-P0-299-address-area@0d5ba1d ｜ delivery:specs/2026-12-20-P0-299/delivery.md | ✅销号 @568aaaf（地址缺区自动学+补全，无人工录入；runner 10断言+build三连过；部署run 50566292916 success；version.json对拍568aaaf） |
| P0-298 | 施工队 | 补桩两修：自备桩排除+D款补抽/发货行（甲方12-20真机两单：自备桩单不该进补桩清单、D款没补抽/发货行错） | specs/2026-12-20-P0-298/TASK.md ｜ 分支 task/2026-12-20-P0-298-restock-rules@21df99e ｜ delivery:specs/2026-12-20-P0-298/delivery.md | ✅销号 @ae2f063（补桩自备桩排除+D款补抽/发货行；runner 7断言+build三连过；部署run 50565340181 success；version.json对拍ae2f063） |
| P0-297 | 施工队 | 更新链路超时兜底：版本检查3s/SW update5s，弱网不裸等（甲方16:02机制质问） | specs/2026-12-17-P0-297/TASK.md ｜ 分支 task/2026-12-17-P0-297-update-timeout@1ce0f67 ｜ delivery:specs/2026-12-17-P0-297/delivery.md | ✅销号 @176d466（更新链路超时兜底：版本检查3s/SW update5s/失败当天不重试；build三连过；部署run 50008709560 success；version.json对拍176d466） |
| P0-296 | 施工队 | 首屏瘦身：四页面懒加载主包779KB→166KB（甲方15:50真机实证骨架屏久挂号） | specs/2026-12-17-P0-296/TASK.md ｜ 分支 task/2026-12-17-P0-296-main-chunk-diet@2d53548 ｜ delivery:specs/2026-12-17-P0-296/delivery.md | ✅销号 @85519ba（首屏瘦身主包779→174KB，build三连过+dist三实证；部署run 50007800091 success；version.json对拍85519ba） |
| P0-295 | 施工队 | 修地址清洗不对称（两路径唯一出口化，核验打回本体检通过保留）+ 弹窗头部两数字比大小提示（甲方14:22令），均甲方令 | specs/2026-12-17-P0-295/TASK.md ｜ 分支 task/2026-12-17-P0-295-address-clean@82afcf7 ｜ delivery:specs/2026-12-17-P0-295/delivery.md | ✅销号 @本笔（清洗唯一出口四函数+头部两数字提示齐；runner 9断言+build三连过） |
|---|---|---|---|---|

## 历史流水（已销号归档区）

### 已销号任务流水
| 单 | 施工队状态 | 核验窗状态 | 下一步 |
|---|---|---|---|
| P0-270 | 已交付 fd4ad2d 待验 | ✅销号 @1bd2f90（复验通过：diff面恰5文件零混笔+A/C逐字吻合+B/D点位实证+甲方确认0米结算费80；部署 run 47223654100 success，version.json 对拍 1bd2f90） | 无（R1 已销号 @dbc17d5）口 4ea0ed52 |
| P0-270-R1 | 已交付 10a3eda 待验 | ✅销号 @dbc17d5（复验通过：diff恰3文件零混笔+commit判定n<=0→n<0逐字吻合+未碰样式分支+releaseNotes头插；合并版build三连过+部署run 47226457004 success+version.json对拍dbc17d5） | 无 |
| P0-271 | 已交付 d0850f3 待验 | ✅销号 @dbc17d5（复验通过：diff恰3文件零混笔+isZero三分支逐字吻合'0'/'0.0'红底白字其余值不变+未碰commit判定+releaseNotes头插；合并版build三连过+部署run 47226457004 success+version.json对拍dbc17d5） | 无 |
| P0-272 | 已交付 f0f7d49 待验 | ✅销号 @89b46e2（复验通过：A出口三分支逐字吻合+B三包调用+C锁定disabled/title；写回链逐环实证L220/L377/L359/OrderComplete L78；runner 8断言全过；build三连过；部署run 47897701554 success，version.json对拍89b46e2） | 无 |
| P0-273 | 已交付 80d8ea3 待验 | ✅销号 @89b46e2（复验通过：两行双色结构与任务书A逐字吻合fontSize13/完工#16a34a+600条件渲染/导入#6b7280恒渲染/日期口径零改动；恰1文件+6/-4零越界；TASK.md被80d8ea3事故笔误删已恢复@2bf9fef；build三连过；部署run 47897701554 success，version.json对拍89b46e2） | 无 |
| P0-274 | 已交付 c165996 待验 | ✅销号 @ec5c31b（三层兜底随 275-R1 @4d90b8d 恢复，HEAD 逐字核验 write/legacy含focus/400ms重试/toast.error/haptic 全在；build三连过；部署run 48175752306 success；version.json对拍ec5c31b） | 无 |
| P0-275 | 已交付 5b76df5 待验 | ❌打回 R1 @21d5999（越界回滚274兜底）→ R1 @4d90b8d ✅销号 @ec5c31b（三修复并立：三层兜底恢复逐字吻合 c165996 + nameText 三调用点 L183/L185/L191 + 空姓名退化 identityText 守 P0-101；部署run 48175752306 success；version.json对拍ec5c31b） | 无 |
| P0-275-R1 | 已交付 4d90b8d 待验 | ✅销号 @ec5c31b（复验通过：diff面6文件零混笔=OrderCard+24/-14/OrderCardTags+4/-3/releaseNotes+1+文书3；打回返工要求A/B/C全落实，双修复同文件并立实证；build三连过；部署run 48175752306 success） | 无 |
| P0-276 | 已交付 f9114db 待验 | ✅销号 @ec5c31b（复验通过：hideBrand prop L26+品牌槽位含缺品牌提示整段!hideBrand条件渲染L41+调用点hideBrand={isCompleted} L216逐字吻合任务书两文件三行；其它槽位/编辑入口零改动；build三连过；部署run 48175752306 success） | 无 |
| P0-277 | 已交付 e7e5533+2f15a4e(R1) 待验 | ✅销号 @fef300a（复验通过：载荷恰useOrderList.ts两笔+17/-13零混笔；A分支SLOT_ORDER上午0/中午1/下午2/晚上3+未识别=9+过去异侧沉底+to升序+区间单在后的全return结构逐字吻合任务书①②③④；R1空串归沉底组key护栏=无预约沉底守P0-106；appointmentSortTs/useAppointment/卡片/其它分支零触碰；build三连过；部署run 48392763521 success；version.json对拍fef300a。交付缺delivery监理代记） | 无 |
| P0-278 | 已交付 a2d1b62 待验 | ✅销号 @31eeae7（复验通过：diff面9文件（6载荷+3文书）与delivery清单逐字吻合；lunarDate.ts双函数全护栏try/catch+空串+闰月前缀+d.ts最小声明；OrderCard预约日期行displayText后追加同span+countdown原位+日期待补/未预约分支零动；useAppointment/displayText红线零触碰；runner 10断言全过含delivery三组样例精确对拍+除夕/闰月护栏；build三连过lunar-javascript进bundle；部署run 48395280548 success；version.json对拍31eeae7） | 无 |
| P0-277-R1 | 已交付 2f15a4e 待验 | ✅销号 @fef300a（复验通过：R1空串沉底key护栏=无预约沉底守P0-106+随P0-277同批销号；部署run 48392763521 success；version.json对拍fef300a） | 无 |
| P0-279 | 已交付 b4da8d4 待验 | ❌打回 R1 @69c4e1c（C①识别层VIN边界缺件）→ R1 @eb03347 ✅销号 @f86ccff（C①前后边界逐字落实+runner六场景全过含同框实证+部署run 48502559361 success+version.json对拍f86ccff） | 无 |
| P0-279-R1 | 已交付 eb03347 待验 | ✅销号 @f86ccff（打回返工全落实：C① VIN_SEARCH_RE前后边界逐字吻合任务书；runner六场景全过——S5纯17位真VIN仍命中/S6同框20位工单号+真VIN→vin=真VIN不再误收/S1-S2守卫样本零漂移；diff恰parser-core.ts一行；build三连过；部署run 48502559361 success；version.json对拍f86ccff）；**增强补验@0c694f0**（销号后施工队追加：守卫补功率抓取POWER_RE+BRAND_MAP全品牌词扫描替硬编码，runner八场景全过含五菱/7KW/20KW/双品牌键序裁决+五回归零漂移+build三连过；部署run 48508305480 success；version.json对拍575a775。**流程提醒：销号后增强应开新单，本次内容属实补验放行**） | 无 |
| P0-279-R2 | 已交付 5be530d 待验 | ✅销号 @f44acbe（甲方17:10口令部署=口径确认：挚达=平台+D款归桩型号；runner七场景全过——S1陈尚节新口径plat=挚达/pile=D款、S10李友来场景逐字段吻合delivery、S11挚达无D款边界合理、五回归零漂移含苏宁白名单兜底未误伤；build三连过；部署run 48511839661 success；version.json对拍f44acbe。存量李友来/陈尚节单需手动补平台=挚达） | 无 |
| P0-251/252/255/253-1/253-2/253-3/253-4/248 | 已交付 | ✅已销号+已部署 | 无 |
| P0-253-5 | 整改交付 6570523+送达实证 873273d | ✅复验全过销号 e66e729；部署 run 待确认回填 | 核验窗补部署写回即全闭环 |
| P0-253-6 | 已交付 9e5988b | ✅销号（复验 15/15+回归/build 三连），部署 run 另报 | 核验窗补部署写回 |
| P0-260 | 整改分支已交付 | ✅销号 @26db418（复验 10/10+部署对拍全同） | 无 |
| P0-256 | 整改分支已合并 | ✅销号 @16da254（复验 7/7+部署对拍全同） | 无 |
| P0-254 | 已由监理热修 workflow 并标记 | ✅无施工必要，关闭 | 无 |
| P0-257 | 已交付 8491cbc0（branch） | ✅已销号@8bca8068（合并部署待甲方口令） | 甲方口令部署 |
| P0-256-R1 | 实证交付 65d77d33 | ✅销号（复验 10/10 零代码） | 无 |
| P0-257-R1 | 已交付 c40d3bf2 | ✅销号 @956448e（复验 12/12+部署对拍） | 无 |
| P0-265 | 分支已交付 a99c3565 | ✅销号 @bc49b28（复验 15/15+部署对拍） | 无 |
| P0-268 | 分支已交付 316b5a1b | ✅销号 @ae045cb（复验 9/9+部署对拍） | 无 |
| P0-269 | 分支已交付 d5477ddb | ✅销号 @6763597（复验全过+部署对拍） | 无 |
| P0-247 v4/249 | 甲方裁暂停 | 暂停（不提示不重提） | 甲方口令恢复 |
| P0-257-R1 增补 | 已交付 31944187 | ✅销号 @dc3651cb（复验 runner 20/20+UI 四声明+build 全过；冲突三文件已解合并） | 部署 success（run 45995229427），version.json 对拍见交接书 |
| P0-261 | 已交付 ef618806 | ✅销号 @82d40d0e（复验三补丁逐字吻合+diff 面无混笔+build 全过，已合并 main） | 部署 success（run 45995229427） |
| P0-265 | 分支已交付 a99c3565 | ✅销号 @bc49b28（复验 15/15+部署对拍） | 无 |
| P0-281 | 已交付 c4d500b 待验 | ✅销号 @3d01807（复验通过：diff恰useVirtualRows.ts+23/-1零混笔；任务书A三步逐字吻合——measure变化前捕获视口第一可视行+rowsRef快照+useLayoutEffect delta>0.5才scrollTo防微抖；锚点行消失合理降级；触发器/滑动窗口/合成flat/渲染循环/调用方零触碰；build三连过；部署run 48665527093 success；version.json对拍3d01807） | 无 |
| P0-283 | 已交付 d536793 待验 | ✅销号 @ab8d85e（复验通过：diff恰3文件（RawTextModal.tsx+1/-0恰onClose()一行追加在toast.success后+delivery+8+看板翻牌）；任务书A逐字吻合——成功路径toast.success后追加onClose()、catch/toast.error失败路径不关窗、onClick冒泡与遮罩零触碰；build三连过；部署run 48680339090 success；version.json对拍ab8d85e） | 无 |
| P0-284 | 已交付 df8ecf6 待验 | ❌打回 R1 @9fa17a1（双表键名漏兼容，核心场景不修复）→ R1 @306f141 ✅销号 @4e375f7（sp加`?? addon?.customerPrice`兼容链与打回书逐字吻合；runner真实增项名六回归全过——比亚迪专业开孔60→80/五菱保护箱60→350核心场景修复/表价=快照无diff/首完[]/无匹配保留快照/勘测单表价预填（裁定A）×2→700；build三连过；部署run 48829803256 success；version.json对拍4e375f7） | 无 |
| P0-284-R1 | 已交付 306f141 待验 | ✅销号 @4e375f7（复验通过：diff恰useCompletion.ts+2/-1与return-R1要求A逐字吻合；runner真实增项名六回归全过——比亚迪专业开孔60→80/五菱保护箱60→350核心场景修复/表价=快照无diff/首完[]/无匹配保留快照/勘测单表价预填×2→700（裁定A）；build三连过；部署run 48829803256 success；version.json对拍4e375f7） | 无 |
| P0-285 | 已交付 9e69380 待验 | ✅销号 @4958a6b（复验通过：**监理兼施工单如实标注**——甲方00:34点头口径；diff恰OrderCard.tsx+1/-1删hideBrand传参prop接口保留；build三连过+线上build兜底；部署run 48826953636 success；version.json对拍4958a6b） | 无 |
| P0-286 | 已交付 388926b 待验 | ✅销号 @d709771（复验通过：diff恰3文件（engines+83/-25/delivery/看板）；双模入口tab走原逻辑无tab走特征切列；样本A金先生全字段对——6位短单号放宽/[8225]清洗/地址去重无尾缀/挚达/0米/壁挂/电表已安装；样本B范志浩全字段对——地址止于41-1不吃长城坦克/短键优先brand=长城/车型坦克/VIN带边界/苏宁/预排12-11→2026-12-11；S1/S2/S3/S10四旧样本零退化；build三连过；部署run 48952036505 success；version.json对拍d709771） | 无 |
| P0-287 | 已交付 12769e1 待验 | ✅销号 @66b45dd（复验通过：diff恰7文件（4载荷+delivery+看板+交接书蒸馏）；isChangchengOrder(欧拉/坦克/长城)四文件接线与P0-113挚达模式同构；runner实证——brand=长城候选23项settlementPrice全有值/欧拉单找防护箱→长城项sp350/坦克单找单相电表→sp100品牌定向链生效；build三连过；部署run 49087993612 success；version.json对拍66b45dd。**知会：候选实测23项≠任务书图一21项（brand=长城23+西安领充21=44总表），23项全展示，若甲方要精确21项说一声即裁**） | 无 |
| P0-288 | 已交付 a22c7ed8 待验 | ✅销号 @4ba3e22（复验通过：**监理兼施工单如实标注**（甲方16:46口径确认：价格表=宋连宇单）；diff恰useSurvey.ts+4/-1——import isChangchengOrder+定向分支加一档（ZHIDA后默认IIFE前，京东/万帮/挚达/默认零触碰）；build三连过+线上build兜底；部署run 49089158378 success；version.json对拍4ba3e22） | 无 |
| P0-289 | 已交付 64c5f49 待验 | ✅销号 @82ae8f5（原撞号P0-288改号289——本号已属监理兼施工勘测页单并销号@4ba3e22；复验通过：diff恰7文件（新表+69/四文件接线/delivery/看板）；isZhidaEcommerceOrder平台挚达+0米判定runner实证（+0米true/+30米false/比亚迪false）不误抢；电商表29项价同源freeQuota全0；金先生单线缆3*6→电商表sp30；五菱保护箱仍zw表350既有链零影响；**29项costPrice全null=成本待甲方补**；build三连过；部署run 49090168407 success；version.json对拍82ae8f5） | 无 |
| P0-290 | 已交付 f30f7f8b 待验 | ✅销号 @270f241（复验通过：**监理兼施工单如实标注**（甲方17:03提醒勘测页）；diff恰useSurvey.ts+5/-2——import+电商档置于ZW档前（顺序敏感：平台「挚达电商」先命中ZW则错出ZW表，实测档位第3优先京东/万帮之后）；金先生单勘测候选=29项电商表/普通挚达（非0米）仍ZW表/欧拉坦克仍长城表；build三连过+线上build兜底；部署run 49090725791 success；version.json对拍270f241） | 无 |
| P0-291 | 已交付 aeeac45f 待验 | ✅销号 @8027926（复验通过：**监理兼施工单如实标注**（甲方18:07令修）；diff恰useSurvey.ts+20/-12——addonSource定向选表唯一出口（京东/万帮/电商/ZW/长城五档一次算定），计费catalog与候选强制同源；runner三场景——金先生catalog线缆sp30→13×30=390（原520）/宋连宇欧拉=长城23项/比亚迪全集619项零变化；build三连过+线上build兜底；部署run 49100058580 success；version.json对拍8027926） | 无 |
| P0-292 | 监理已发书→甲方口令暂停→甲方确认施工窗未施工 | ⏸关闭（不再续作） | 无 |
| P0-293 | 已交付 5e820cd 待验 | ✅销号 @330c053（复验全过：task分支三件套合并（--no-ff@330c053）；diff 8文件与任务书逐字吻合——parseLedger（中文月提取/表头认列/姓名为空跳过=合计行剔除/销售明细表停止/全角转半角去*/电话去.0）+matchLedger（宽身份电话集合原文11位/姓名子串验证/地址剥行政区划/✔🟠🔴🟡四级/仅🔴触发回查/零金额）；runner 12断言独立复核全过+本地build三连过；部署run 49959417366 success；version.json对拍330c053） | 无 ｜ 增补@d1f7c8c5文书→增补载荷落码@本笔（L104加status==='已完成'过滤，甲方12-17令『别的不用管』） |
| P0-294 | 已交付 a2248bb 待验 | ✅销号 @0aed38a（复验全过：task分支三件套合并（API409→本地合并解看板冲突,push@0aed38a86f）；diff恰5文件——index.html骨架屏内联0依赖/App.tsx稳定id移除/sw.js五处手术逐字（fetchWithTimeout AbortController 3000ms/离线fallback/保留2版缓存/sw.js自身排除/导航+静态分支闭合不挂起）；零越界293载荷/version.json/NEW_VERSION未动；build三连过+dist三自查复核；部署run 49960028632 success） | 无 |
| P0-293-R1 | 已交付@568ee89 待验（分支 task/2026-12-17-P0-293-R1-xlsx-static；翻牌曾落分支未进main，监理代记） | ✅销号 @dd401cb（部署 run 49989259342 success；核验窗复验通过：diff 5文件与任务书逐字——A xlsx静态打包（顶部import+删动态import）/B alignPairedRows配对并排+双沉底原序+badFieldsOf精确短语修误标+AlignedRowView双栏grid-cols-2四态标红占位；比对引擎零触碰；build三连过+dist双实证（主chunk awaitimport残留0/sw precache含xlsx）；新发现引擎地址清洗不对称bug（293原版既有）已上报P0-295候选） | 无 |

## 双窗纪律（253-5 误会固化）
1. 判笔存否必用 compare API 或全 SHA fetch，禁短 SHA fetch、禁 per_page 小样本定论
2. 打回/返工令一律落单目录文书（return-R+delivery 节），对方读仓库即知
3. 交付必带 delivery+基线/载荷 SHA 指针；核验结论必落 VERIFY-HANDOVER 销号行/打回行
4. 状态疑问先查本看板+文书链，查不清在板上加「疑问行」等对方翻牌，禁单方定论

## 交付-发现闭环纪律（11-27 00:40 甲方令固化——杜绝「施工队已提交/核验窗说没有」模式）
- **施工队交付三件套**=task 分支 push+delivery.md（分支内）+**看板翻牌**（本表加行「已交付@分支SHA 待验」）。三者缺一=未交付；**只报甲方截图不翻牌=违规**（甲方截图通道正式关闭，一切走库）。
- **核验窗发现双通道**=每轮口令先扫 ①本看板待验行 ②task/P0-* 分支头快照对比找新增。main HEAD+specs 目录扫描只算辅证（分支交付 main 视角不可见）。
- 待验行认领后翻「复验中」，结论翻「销号@SHA」/「打回@SHA→return-R」。