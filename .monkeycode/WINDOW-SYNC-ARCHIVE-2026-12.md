# 窗口同步看板归档 · 2026-12

> 本文件由 WINDOW-SYNC-ARCHIVE.md 按年-月拆分（2026-12-24 23:20 监理执行，甲方「好」批准）；SHA/部署号=扯皮凭证，禁删。

| 单号 | 现在该谁 | 要干什么 | 东西在哪 | 状态 |
|---|---|---|---|---|
| P0-293 |  | 已交付 5e820cd 待验 ｜ ✅销号 @330c053（复验全过：task分支三件套合并（--no-ff@330c053）；diff 8文件与任务书逐字吻合——parseLedger（中文月提取/表头认列/姓名为空跳… |
| P0-294 |  | 已交付 a2248bb 待验 ｜ ✅销号 @0aed38a（复验全过：task分支三件套合并（API409→本地合并解看板冲突,push@0aed38a86f）；diff恰5文件——index.html骨架屏内联0依赖/… |
| P0-293-R1 |  | 已交付@568ee89 待验（分支 task/2026-12-17-P0-293-R1-xlsx-static；翻牌曾落分支未进main，监理代记） ｜ ✅销号 @dd401cb（部署 run 49989259342 s… |
| P0-311 | 已完成订单完成时间可手改（甲方18:45令「改过以改后为准，不改用默认」，四点默认经催办授权：①卡片点时… | ✅销号已部署@12-24 19:28（核验二队销号：merge e65ec037810/run 51575339607 success/线上版本号 e65ec03 实测对拍/验收=手改四口径全跟+恢复默认全回/增补一两处… |
| P0-310 | SW更新网络门（12-24 16:43已预约页刷新卡死二次复发，弱5G 1-8KB/s，甲方17:20令… | ✅销号已部署@12-24 19:17（真机走查=甲方19:17「核验310」口令收尾·同304-R2「有了均胜」判据先例；核验复验全绿已部署230b339：diff恰2文件[sw.js+App.tsx]/309链接bug… |
| P0-309 | SW激活后首开卡死根治（12-24 05:21真机复发卡骨架屏，甲方05:30令「修」，插队豁免同308… | ✅销号已部署@12-24 06:42（复验全过：diff恰4文件=验收口径；回退层面核[isHtmlBundleComplete唯一出口/findCompleteBundleCache跨版本查完整壳/activate留-… |
| P0-308 | 业务不变量断言（甲方22:08令"我听你的"+监理提议②）：新建 orderInvariants.ts … | ✅销号已部署@12-23 19:31（打回@19:05缺I6/I7→返工@19:19→复验绿：闸7/7+三连0错+diff8文件[sw.js两处catch补告警只增]；I1根因拦截亲手实证+I6锚实证采信[已披露]；合并… |
| P0-304-R2 | 比亚迪均胜真机根治：导入预处理比亚迪感知（空平台+比亚迪→均胜）+存量回填'其他'纳入；根因=useBa… | ✅销号已部署@12-22 22:41（根因=useBatchParser预处理'其他'短路parser.ts:77默认与回填链（双实证）；三修：导入预处理比亚迪感知+存量回填'其他'纳入+首页默认预约排序；全链runne… |
| P0-307-R1 | SW层自保底：资源未命中且新版本下载中→请求join等待从缓存服务；导航后主动校验HTML引用资源并后台… | 已交付待验@12-22 20:45 ✅销号已部署@12-22 21:00（SW自保底根治20:18鸡生蛋死锁：静态未命中join进行中下载(90s才504)+导航后主动补全套原子下载(复用307函数幂等)；diff仅sw… |
| P0-306-R1 | 下载进度条+并行下载：PRECACHE 改6路并行+逐资源进度上报，顶部横幅内嵌进度条「下载中 X% (… | 已交付待验@12-22 20:16 ✅销号已部署@12-22 20:20（治甲方20:00「非静默等待长」：PRECACHE改6路并行+逐资源PROGRESS进度上报+横幅内嵌进度条；sw.js删3行全为旧addAll黑… |
| P0-307 | SW 缓存原子换版：后台发现 HTML 变化→先全套下载配套资源→全成才换 HTML+通知；失败维持旧版… | 已交付待验@12-22 19:44 ✅销号已部署@12-22 19:48（SW原子换版：HTML变化→先全套下载配套资源→全成才换+通知；失败维持旧版零混搭；sw.js纯增量+36/-0；stub复核8PASS+buil… |
| P0-306 | 家庭网（xiaoli/xiaoli1）刷新自动查更：顶部横幅「后台下载中」→静默自动下载→下完屏幕中间偏… | 已交付待验@12-22 19:48 ✅销号已部署@12-22 19:56（家庭网刷新自动查更：非家庭网零请求/家庭网自动静默下载/下完中间偏下立即更新/失败旧版续用；stub三样例（非家庭网fetchCount=0/零S… |
| P0-304-R1 | 真机验收修复：倒计时NaN/王小红地址污染/比亚迪=均胜默认/长单号兼容（章+方兴春出隔离区）——19:… | 已交付待验@12-22 20:33 ✅销号已部署@12-22 20:40（真机验收5修：倒计时M.D不再NaN/王小红尾巴剔除/比亚迪默认均胜+回填/BYDAH长单号+单字人名/隔离区自动出区；2FAIL=历史遗留期望双… |
| P0-304 | 期望安装时间提炼+原始备注存留+地址污染隔离区+存量回填（12单实跑7类问题实证在书） | 已交付待验@12-22 18:20 ✅销号已部署@12-22 18:40（复验过：期望时间提炼/rawRemark全留存/地址隔离/ORA单号/回填；静态逐字+build三连+合并后build复跑0错；解releaseN… |
| P0-305 |  | 施工队 ｜ 特征字段规范落仓+新轨字段补齐（电表/双联系人/VIN/单号前缀）+双轨对拍闸（老轨保底永不替换） |
| P0-303 | SW install 恢复最小兜底缓存（index.html/manifest/图标），修 12-21 … | ✅销号已部署@12-23 19:42（历史单补销号：install最小兜底集sw.js L94-105逐字在main+线上生效+releaseNotes L10在位；install段零chunk下载实证；红线P0-301… |
| P0-302 | 完工时刻记录（完工时刻+按天倒序：completeOrder记completionDateTime/co… | ✅销号@12-21 23:18 |
| P0-301 | 全量打包+手动更新（任务书三笔增补 17:00-17:03） | ✅销号@12-24 19:28（甲方令「300/301核验结束」；本单因扣住令从未部署，线上不含全量打包） |
| P0-301-R2 | 补3b先下完再刷新切换语义（补3b下完即切：DONE双通道SKIP_WAITING+toast请刷新+不… | ✅销号@12-21 23:18 |
| P0-298-R1 | 存量订单补抽：老单D款回填（rawText"带D款桩"→subBrand）+brandName补全（丰田… | ✅销号 @3625087（存量D款补抽+广汽丰田补全，启动巡检幂等一次；runner 8断言+build三连过；部署run 50606475070 success；version.json对拍3625087） |
| P0-300 | 仅WiFi更新：蜂窝网不查更不下载（纯本地秒开），WiFi下每日一查+静默更新；每天最多一次（甲方09:… | ✅销号 @15084ca（仅WiFi更新门：蜂窝零查零下载/WiFi每日一查静默更新；isWifiNow唯一出口+双门覆盖全链；build三连过；部署run 50610012049 success；version.jso… |
| P0-299 | 地址缺区补全（零填写）：历史订单自动学小区→区映射+缺区自动补+补不上静默标黄；设置页只读纠错不要求录入… | ✅销号 @568aaaf（地址缺区自动学+补全，无人工录入；runner 10断言+build三连过；部署run 50566292916 success；version.json对拍568aaaf） |
| P0-298 | 补桩两修：自备桩排除+D款补抽/发货行（甲方12-20真机两单：自备桩单不该进补桩清单、D款没补抽/发货行错） | ✅销号 @ae2f063（补桩自备桩排除+D款补抽/发货行；runner 7断言+build三连过；部署run 50565340181 success；version.json对拍ae2f063） |
| P0-297 | 更新链路超时兜底：版本检查3s/SW update5s，弱网不裸等（甲方16:02机制质问） | ✅销号 @176d466（更新链路超时兜底：版本检查3s/SW update5s/失败当天不重试；build三连过；部署run 50008709560 success；version.json对拍176d466） |
| P0-296 | 首屏瘦身：四页面懒加载主包779KB→166KB（甲方15:50真机实证骨架屏久挂号） | ✅销号 @85519ba（首屏瘦身主包779→174KB，build三连过+dist三实证；部署run 50007800091 success；version.json对拍85519ba） |
| P0-295 | 修地址清洗不对称（两路径唯一出口化，核验打回本体检通过保留）+ 弹窗头部两数字比大小提示（甲方14:22… | ✅销号 @本笔（清洗唯一出口四函数+头部两数字提示齐；runner 9断言+build三连过） |
| P0-312 | 第二施工队（自由接单自标） | 订单搜索全方位化（甲方19:39/19:42令「随便怎么搜都必须跳出对应单，数字哪怕一位，全方面」）：filterOrders 唯一出口扩展全字段匹配（姓名/手机/地址/单号/VIN/品牌/平台/师傅/全备注类/rawText 兜底）+contacts 联系人数组展开；保持 includes 子串禁最小长度；单字/后四位必命中 | TASK.md+delivery: specs/2026-12-24-P0-312-universal-search/delivery.md ｜ 分支 task/2026-12-24-P0-312-universal-search@138b9c9ba4d6 | ✅销号已部署@12-24 20:00（核验二队销号：merge a59e90ee6c6a/run 51579999014 success/**线上版本号 a59e90e 实测对拍**/验收=全字段24+联系人展开+rawText兜底/无最小长度门槛/状态闸未动零穿透/grep唯一出口/build三连过） |
| P0-311-R1 | 第二施工队（自由接单自标） | 完成时间行内编辑器加宽（甲方19:50令+截图实证：tag-input 写死 width:52px 切数字）——新专用类日期框≥9.5em/时刻框≥5.5em/字号14px+容器可换行；禁动原 tag-input 类（全站共用）；仅 CardCompleteTimeRow 编辑态 | TASK.md+delivery: specs/2026-12-24-P0-311-R1-ct-editor-width/delivery.md ｜ 分支 task/2026-12-24-P0-311-R1-ct-editor-width@7687aabcfa60 | ✅销号已部署@12-24 20:22（核验二队销号：merge 3cee2a7bffb6/run 51583547275 success/**线上版本号 3cee2a7 实测对拍**/验收=新ct-input类9.5em+5.5em+14px/tag-input原块零改动/flex-wrap容器/口径链零触碰/载荷恰2文件/build三连过） |
| P0-313 | 第二施工队（自由接单自标） | 已完成/已预约页卡片姓名后加复制按钮（甲方20:11令「多多空一点，按按钮复制客户姓名，已预约同样」）：OrderCard 姓名展示位后插 Copy 小钮（仅 status=已预约/已完成 渲染；margin-left 10px；stopPropagation 防跳详情；复用 copyToClipboard 纯姓名口径 P0-275 三层兜底）；整行热区保留不动；首页不显示；**布局三等份=姓名｜空｜钮间距视觉相等+垂直居中（甲方20:15令）** | TASK.md+delivery: specs/2026-12-24-P0-313-copy-name-button/delivery.md ｜ 分支 task/2026-12-24-P0-313-copy-name-button@60df0c5fffdf | ✅销号已部署@12-24 20:30（核验二队销号：merge 854576eab8ff/run 51584791357 success/**线上版本号 854576e 实测对拍**/验收=姓名后复制钮（已预约/已完成渲染锁，首页无）/stopPropagation+P0-275纯姓名口径复用/整行热区保留/合并双特征实证=313钮+311-R1 ct-input共存零回退/deploy build三连过） |
| P0-314 | 第二施工队（自由接单自标） | 手机号后加复制按钮·全页面（甲方20:21令「预约页/首页/已完成页号码后同样加按钮，功能复制」）：OrderCard 单电话行(L246-259)+多联系人行(L229-245)号码 span 后插 Copy 小钮；stopPropagation 防触发拨号；复用 copyToClipboard；全状态显示；禁动拨号/长按复制；**美观=与313同款样式+多联系人各行按钮纵向对齐（甲方20:22令）** | TASK.md+delivery: specs/2026-12-24-P0-314-copy-phone-button/delivery.md ｜ 分支 task/2026-12-24-P0-314-copy-phone-button@5783b8ac3c1d | ✅销号已部署@12-24 20:34（核验二队销号：merge 9a9ba0f0ae/run 51585753536 success/号码复制钮三页+多联系人纵向对齐实证） |
| P0-315 | 第二施工队（自由接单自标） | 期望时间提取误抓功率修复（甲方20:26实证链：parser-engines.ts:273 正则无上下文排除→3.5KW 的 3.5 落 appointmentDate(expect)→repository.ts:182 M.D 按本年读→过期294天）：extractExpectTime 加功率后缀排除（KW/kW/千瓦/W/瓦）且跳过重搜非直接放弃；回归=区间/权益到期/周数三保；带存量清洗（仅 expect+功率模式+rawText 佐证，手约零误伤） | TASK.md+delivery: specs/2026-12-24-P0-315-expect-time-power-guard/delivery.md ｜ 分支 task/2026-12-24-P0-315-expect-time-power-guard@394c80d3243f | ✅销号已部署@12-24 20:46（核验二队销号：merge 642508eac1/run 51587543344 success/**线上版本号 642508e 实测对拍**/验收=功率后缀守卫g循环重搜不直接放弃/m2m3路径零触碰/COMPACT token未动/清洗三条件手约零误伤+幂等/App启动注册/deploy build三连过） |
| P0-316 | 第二施工队（自由接单自标） | 话术自布线口径（甲方21:09令：勘测+完工话术，survey.wiringParty=客户自布线 时凡线缆/电缆米数句必须写「客户自布线」禁『0米』残句；变量构建+默认模板+存量迁移三件套） | TASK.md+delivery: specs/2026-12-24-P0-316-self-wiring-script/delivery.md ｜ 分支 task/2026-12-24-P0-316-self-wiring-script@c19d6d7f6289 | ✅销号已部署@12-24 21:27（核验二队销号：merge 110fb371c40/run 51594142120 success/**线上版本号 110fb37 实测对拍**/验收=变量层双Text口径/scripts旧句式零残留10+处全升级/存量五正则迁移幂等挂readAll/三单样本对拍13项/红线零触碰/deploy build三连过） |
| P0-317 | 第二施工队（自由接单自标） | SW弱网换版首开卡死根治（甲方12-24 21:28-21:34真机事故：WiFi下载316中切5G→首开卡『正在启动』→离线也卡；根因=activate清理信未排序keys误杀旧缓存+Pages全量部署旧文件404+换版闸完整性双保险缺失；四件套：清理可靠化/换版闸/回退链语义/92状态机+事故场景回归） | ✅销号已部署@12-24 22:07（核验二队销号：merge c7c1b9c0bae/run 51600558699 success/**线上版本号 c7c1b9c 实测对拍**/验收=洞A activate可靠化meta版本表/洞B回退按所属缓存服务/换版闸逐URL verify拒激活/rescueHintScript可感知/310门语义未动/增补六A精确allow-list+六C chunk-load双guard+七install门控零流量/11特征实证全绿/deploy build三连过；**书载待甲方=弱网/离线首开真机走查**） | TASK.md+delivery: specs/2026-12-24-P0-317-sw-weaknet-firstopen/delivery.md ｜ 分支 task/2026-12-24-P0-317-sw-weaknet-firstopen@734e98992a9f |
| P0-318 | 施工队（甲方22:06指定=新窗口施工队专属·第二施工队勿抢·**首令=先读记忆指令**：MEMORY.md→RULES.md→PLAYBOOK.md→本面板→TASK.md+window-handshake，读完再动手；书内已含仓库地址与访问姿势） | 更新提示与进度条全链修复（甲方21:49报障：WiFi有更新时顶部横幅进度条+下完提示更新，306功能只生效过一次；根因=CHECK_DATE查到新版也写去重钥匙(:146/153)+hasUpdate/phase全内存重进即丢；三件套=去重条件化/状态持久化/SW waiting探测恢复） | 分支 task/2026-12-24-P0-318-update-banner-persist@9d758ba1 + delivery: specs/2026-12-24-P0-318-update-banner-persist/delivery.md | ✅销号已部署@12-24 23:10（核验二队销号：解冲突合并 05cc690f0bc/run 51604832806 success/**线上版本号 05cc690 实测对拍**/验收=去重钥匙条件化/状态持久化三助手/SW waiting双守卫恢复/四断言对拍/317+318双特征共存/deploy build三连过） |

---

**归档@2026-12-26 20:22（核验队销号，从主面板移入）**

| P0-333 | 施工队-333 | 删除订单归堆面板（甲方12-26 18:39真机令：画圈「📍订单归堆」三级折叠块整段移除；胶囊链/公司Tab/筛选栏/订单列表全保留不动）=P0-330终审结论落地 | specs/2026-12-26-P0-333-rgt-remove/{TASK,delivery}.md｜分支task/2026-12-26-P0-333-rgt-remove@2797a63a507b | ✅销号已部署@12-26 20:22（核验队销号：merge 1a6fc4759a7b/run 51946858412 success/**线上版本号 1a6fc47 实测对拍@12:21:45**/验收=RegionGroupTree整块删88行+OrderList纯删4行恰画圈对象（import+渲染注释+组件+尾随空行）/全仓308文件RegionGroupTree零命中/死链留档L27+L125+L157+L160与任务书逐行一致/胶囊链·公司Tab·筛选栏·订单列表本体全保留/行为红线=regionPath恒null→matchRegionClass恒true→过滤恒全量一条不少/双断言sha256对拍PASS/本地构建全链绿tsc0+双BUILD CHECK；**P0-330终审闭环**：330销号行内「可折叠归堆面板待甲方终审」→甲方18:39真机画圈终审=整段移除→本单承载销号；死链regionPath+regionGroup引擎留档待R单） |

---

**归档@2026-12-27 08:00（核验队销号·网页端分流，从主面板移入）**

| P0-334 | 施工队-333 | 【监理发书@12-27 07:23·甲方07:20「做统一交互」令】双端统一：设置页「关于」版本号行=唯一更新入口；交互=点→查(3s带cache-buster)→无新toast/有新行内进度→再点确认→就地换版；网页版拆306/317/318自动链+保309/310/317保命层 | specs/2026-12-27-P0-334-app-version-click-update/{TASK,return-R1}.md｜分支task/2026-12-27-P0-334-app-version-click-update@ccbaac2bd5 | ✅销号已部署（网页端）@12-27 08:00（核验队：merge 3f1951abe449/run 52027188309 success/**线上版本号 3f1951a 实测对拍**/验收=①分支扫7文件全书界内②文书扫三件套齐③构建扫本地全链绿tsc0/invariants7-7/双BUILD CHECK④sha256抽验3/3 PASS⑤旧链零残留grep实证（checkNow/startSilentDownload(/CHECK_DATE零命中，立即更新仅releaseNotes文案）⑥保命层309/310/317只改接线（sw.js仅±2行manual门）⑦三默认逐条落实（现成行五相位行内显示/蜂窝即下/确认才换版）；**APP端分流**：壳内就地换版缺件→return-R1打回→P0-335跨线书（v5壳+v3接口）待监理钉，APP现状零通道+诚实提示不违令；网页版六场景挂甲方真机走查） |

---

**归档@2026-12-27 08:35（核验队销号·334销号后走查勘误单，从主面板移入）**

| P0-336 | 施工队-333 | 334网页端销号后走查自证勘误：S3缺件=点查无新版时无toast「已是最新」（书交互流程第2步明文）；修复=hook返boolean+SettingsPage走useToast血统通道；补交console六场景走查全证据S1-S6+S4b全PASS（Playwright无头Chromium真SW注册实证） | specs/2026-12-27-P0-334-app-version-click-update/delivery.md【增补1节】｜分支task/2026-12-27-P0-336-334-web-toast-fix@2768c7e567 | ✅销号已部署@12-27 08:35（核验队：merge 35a3a2b1d22f/run 52031477277 success/**线上版本号 35a3a2b 实测对拍**/验收=①分支扫3文件恰勘误界内（useVersionCheck返boolean+SettingsPage toast+delivery增补）②构建扫本地全链绿tsc0/invariants7-7/双BUILD CHECK③sha256抽验2/2 PASS④修复逻辑对拍（无新=false→toast.success/useToast系统通道，非uiStore死通道——施工首修误走死通道自验FAIL后正修，诚实披露采信）⑤六场景证据采信（S1零自动请求死证/S2旧UI零残留/S3勘误后PASS/S4全链相位/S4b framenavigated/S5杀进程零自动续传/S6连点防重入）；小疵=证据png/json文件名在delivery引用但未入仓（本地截存），不阻塞记档） |

---

**归档@2026-12-27 09:25（核验队销号·双仓一书跨线单，从主面板移入）**

| P0-335 | 施工队-333 | 【监理发书@12-27 08:36·甲方「落」】APP端补链：点版本号=唯一更新入口（三默认同334）；v3 __APP_SHELL__域手动链+v5壳scheme调整（WebView内SW可用）；壳内零请求红线；真机六场景=甲方实测终审+施工10分钟走查清单+模拟器实证到尽 | specs/2026-12-27-P0-335-app-shell-swap/TASK.md｜v3分支task/2026-12-27-P0-335-app-shell-swap@dbb70bcb99+v5分支@400cd49f1cf8（合并后v5 main=859753891e） | ✅销号已部署@12-27 09:25（核验队：v3 merge bfb06f5b5394/run 52037264306 success/**线上版本号 bfb06f5 实测对拍**/v5 merge 859753891ee9+CI run25/26全绿出包Release v5-debug-run25/26；验收=①v3分支扫4文件全界内（桥契约新文件+__APP_SHELL__链扩展+releaseNotes+delivery，334网页链patch实证零触碰）②v5分支扫11文件全壳界内（cdz-updater三Java+MainActivity接线+workflow±2，零业务源码）③v3构建扫全链绿tsc0/invariants7-7/双BUILD CHECK④sha256 2/2 PASS⑤桥契约双端对拍（check/download/apply三方法v3↔v5一致）⑥v5合并后workflow对拍（监理exit1兜底保留+分支内容在）⑦红线自证采信（壳内零请求=回环拦截器本体；无第二通道；apply唯ready+点击）；书载待甲方=真机走查清单8条（终审）） |

---

**归档@2026-12-31 22:55（核验队销号，从主面板移入）**

| P0-343 | 施工队（P0-343新窗） | 渠道客户价表「苏宁日产」31条+价目粘贴导入（甲方12-30 17:22令）：命中=预排含「苏宁」且「日产」→增项入口换本表计价；未命中零变化；设置页价目粘贴导入（同名覆盖内置，resolver优先localStorage）；数字照抄任务书31行禁OCR | specs/2026-12-30-P0-343-suning-nissan-pricelist/{TASK,delivery}.md｜分支task/2026-12-30-P0-343-suning-nissan-pricelist@bd09f621（翻牌声称f73337d2，翻牌后docs-only自记+4行已核零代码影响） | ✅销号已部署@12-31 22:55（核验队：merge 37f1713ec6ce/run 53036647742 success/**线上版本号 37f1713 实测对拍**/验收=①分支扫13文件全书界内（3新8改，orderCalc零触碰）②**31/31数字机器对拍PASS**（书表vs源码逐条name/unit/price）③判定式对拍（苏宁+日产includes，rawText/remark/cardNote并集，括号形态无关）④未命中零变化（getChannelAddonMaterials未命中→null→接线??回退；比亚迪33/万帮31/挚达22回归集断言链采信）⑤构建扫本地全链绿tsc0/invariants7-7/双BUILD CHECK⑥sha256 3/3 PASS⑦localStorage覆盖优先+删除回落内置断言采信；脱敏自查齐；笔误自记节诚实披露采信） |
