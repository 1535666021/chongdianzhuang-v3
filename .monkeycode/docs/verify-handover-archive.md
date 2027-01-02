## 〇、本窗任期（2026-11-27 起，三通道扫描铁律上岗）

- 本窗扫描姿势：main 通道+task/* 分支逐个开 specs 查 delivery+看板通道，三者缺一不可（253-5/256/260/259 四连误判教训）
- 令牌故障记录：甲方投喂 ghp 首次 401（本窗 shell 单引号未展开变量，误报令牌失效，实为有效——已复盘）
- git 协议 HTTP/2 断流不通，合并/推送全程走 GitHub API（merges/git database/contents）；API 更新 ref 不触发 push 事件，Pages 部署须 workflow_dispatch

### 本窗经手销号
| 单 | 销号@SHA | 复验实证 |
|---|---|---|
| P0-261 已完成虚拟列表 | 82d40d0e（合并@main） | 三补丁逐字吻合（virtualEnabled 提前 L130/slice 条件化 L135/按钮条件 L288/单一事实源）+diff 面无混笔+build 全过 |
| P0-257-R1 增补（多工作表识月+默认上月+可视化报告） | dc3651cb（合并@main，解冲突三文件：reconcile/ReconcileTool 取分支版，releaseNotes 四条目并存） | 本窗自建 runner 20/20（prevMonth 跨年/识月三形态/当月过滤时间戳/空域双端/多表取行/对账往返 matched+acct-only+sys-only）+UI 四声明审计+合并版全量 build 全过 |
| P0-270 0米套餐 | 1bd2f90（合并@main） | diff面恰5文件与delivery清单逐字吻合零混笔+A出口五例静态逐字核验（'0'→0/''→30/'abc'→30/'-1'→30/30→30）+B(useCompletion L168/L347)/D(types L62)点位实证+policy TIERS 0:80（甲方12-04口径本会话确认）+useOrderForm validate放行0保存原样写库+releaseNotes头插+幽灵半成品申报证伪（orderCalc/useCompletion/types三文件main最近笔=26db418/26db418/24424094全正常流程笔）+部署 run 47223654100 success+version.json 对拍 1bd2f90 |
| P0-270-R1 卡片就地编辑放行0 | dbc17d5（直推main，载荷@10a3eda） | diff恰3文件（OrderCardTags+1/-1判定行/releaseNotes/delivery）+n<=0→n<0逐字吻合+文案未动+未碰样式分支；C2缺口系监理文书责任已勘误8e501c9e；合并版build三连过+部署run 47226457004 success+version.json对拍dbc17d5 |
| P0-271 0米胶囊醒目化 | dbc17d5（直推main，载荷@d0850f3） | diff恰3文件（OrderCardTags+4/-1样式分支/releaseNotes/delivery）+isZero三分支逐字吻合（''/非finite/≠0走原分支；'0'/'0.0'→#dc2626红底白字）+未碰commit判定未碰其它槽位；合并版build三连过+部署run 47226457004 success+version.json对拍dbc17d5 |
| P0-272 勘测实收全链生效 | 89b46e2（直推main，载荷@f0f7d49） | A出口resolveFinalCustomerReceive三分支逐字吻合（勘测>0终值/override含0优先/政策兜底）+B useCompletion L311三包调用写回链零改动+C实收框disabled+title锁定；写回链逐环实证（输入框L220←profit L377←保存L359 customerPrice=终值→话术OrderComplete L78→对账吃customerPrice）；runner 8断言全过（勘测200/留空override0/脏数据-5/abc/NaN保守回退）；边界useScript/reconcile/parser零改动；build三连过+部署run 47897701554 success+version.json对拍89b46e2 |
| P0-273 完工/导入日期两行双色放大 | 89b46e2（直推main，载荷@80d8ea3） | 两行双色结构与任务书A逐字吻合（外层fontSize13/lineHeight1.5去统一灰/完工#16a34a+600条件渲染/导入#6b7280恒渲染/日期slice+toLocaleDateString口径零改动）；恰1文件+6/-4零越界；TASK.md被80d8ea3事故笔误删已恢复@2bf9fef1（看板日期行被回退12-04已修正）；build三连过+部署run 47897701554 success+version.json对拍89b46e2 |

### 本窗经手打回
| 单 | 判定 | 备注 |
|---|---|---|
| P0-259 | ~~打回 R1~~→**撤销** | 基于旧分支头 68b60fc0 判孤儿文件未删；查 main 提交史实证 11-26 23:04 已由前窗合并销号 4199e4cd（五删 2 改版含孤儿文件全删），打回前提不成立，return-R1 未落库作废 |
| P0-275 | 打回 R1 @21d5999 | nameText三调用点吻合任务书A，但载荷5b76df5把P0-274的copyToClipboard三层兜底整体回滚为旧双通道版（compare c165996...5b76df5 patch实证，违红线「274兜底零触碰」+验收标准4）；后果=274修复在main HEAD名存实亡，部署已拦停；返工=以c165996为基线恢复三层兜底+保留275三调用点 |
| P0-279 | 打回 R1 @69c4e1c | 交付面4笔（89d3f2d engines守卫+55/-1 / 8b1c4dd brands「广丰→丰田」+2/-1 / 23cbd45 releaseNotes / b4da8d4 delivery+16）任务书A守卫列校验严格+B关键词扫描五组全对+C②brands键逐字吻合；runner实证：两tab样本字段全中（陈尚节10字段含17位VIN带边界/潘昭姓名奇瑞QQ苏宁）+无tab KV样本零误杀；**C① parser-core.ts L63 VIN_SEARCH_RE仍无边界**（四笔均未碰该文件），runner S4实证非tab单行含工单号被L257-261兜底链误收vin——任务书根因2要根治的识别层场景未根治，打回补C①+回归自证；build三连过；部署已拦停 |
| P0-279-R1 识别层VIN边界 | f86ccff（直推main，载荷@89da28f） | 打回返工逐字落实任务书C①：VIN_SEARCH_RE加(?<![A-HJ-NPR-Z0-9])前缀+(?![A-HJ-NPR-Z0-9])后缀保留/g；runner六场景全过：S5纯17位真VIN仍命中（边界不误杀）/S6同框20位工单号+真VIN→vin=真VIN工单号零误收（缺口关闭实证）/S1陈尚节10字段/S2潘昭姓名奇瑞QQ苏宁守卫样本零漂移/S3无tab零误杀；diff恰parser-core.ts一行；build三连过+部署run 48502559361 success+version.json对拍f86ccff（notes头条=导入识别修复） |
| P0-279-R1-增强 功率抓取+全品牌词扫描 | 575a775（直推main，载荷@0c694f0） | 销号后施工队追加（流程瑕疵应开新单，内容属实补验放行）：守卫item初始化补powerKw=POWER_RE.exec(remark)（S7五菱7KW→power=7/S8挚达20KW→20实证）+品牌判定改for BRAND_MAP键序首个命中（S7五菱/S9双品牌五菱+奇瑞→五菱裁决实证）；S1/S2/S3/S5五回归零漂移；build三连过+部署run 48508305480 success+version.json对拍575a775 |
| P0-279-R2 挚达=平台口径订正 | f44acbe（直推main，载荷@5be530d） | 甲方裁定实证（17:10部署口令=口径确认）：platformName='挚达'替挚达[D款]入桩型号位+if(/D款/)pileName='D款'+平台白名单扫描改platformName===pw直接命中；runner七场景：S1陈尚节plat=挚达/pile=D款（R1口径翻正）/S10李友来「五菱挚达7KW壁挂」→brand=五菱/power=7/plat=挚达/vin=真VIN逐字段吻合/S11挚达无D款pile空边界/S2苏宁白名单兜底未误伤/S3/S5/S7零漂移；diff+4/-3；build三连过+部署run 48511839661 success+version.json对拍f44acbe；存量单手动补平台提醒 |
| P0-281 虚拟滚动锚定 | 3d01807（直推main，载荷@77f6ec56+delivery@c4d500b） | diff恰useVirtualRows.ts+23/-1：measure变化前捕获视口第一可视行（scrollY-listTop同口径）+rowsRef同步快照+useLayoutEffect delta>0.5才scrollTo防微抖+锚点行消失合理降级；触发器/滑动窗口/合成flat/渲染循环/调用方全零触碰；build三连过+部署run 48665527093 success+version.json对拍3d01807 |
| P0-283 复制原文成功即关弹窗 | ab8d85e（直推main，载荷@d536793） | diff恰3文件：RawTextModal.tsx+1/-0恰try块内toast.success后追加onClose()；失败路径catch/toast.error不关窗；onClick冒泡/遮罩/其它弹窗零触碰；build三连过+部署run 48680339090 success+version.json对拍ab8d85e（构建12/11 00:19） |
| P0-284 | 打回 R1 @9fa17a1 | 载荷df8ecf6表价优先结构正确（runner实证：表价=快照无diff/无匹配保留快照/首次完工[]免疫/build三连过）；致命点=addonMaterialsData双表键名差异漏兼容——batch7_比亚迪等14表settlementPrice真值（addon_294=80/addon_295=60）生效✓，addonPrice_zhida_wuling25项仅customerPrice有真值（zw-05=350）无settlementPrice→`??`回退快照→挚达/五菱订单findAddonMaterial品牌定向命中zw项后表价优先不生效=甲方核心场景「五菱60→100」修不了；甲方边界裁定A（勘测单首次完工亦表价预填）已生效随R1落实；返工=sp加`?? addon?.customerPrice`兼容链+六条回归自证；部署已拦停 |
| P0-285 已完成页恢复品牌胶囊 | 4958a6b（直推main，载荷@9e69380） | **监理兼施工**（甲方12-12 00:33报障品牌胶囊缺失/00:34点头口径）：删OrderCard调用点hideBrand={isCompleted}传参（P0-276隐藏设计按新口径恢复），hideBrand prop接口保留OrderCardTags零改动；diff恰+1/-1；build三连过+部署run 48826953636 success+version.json对拍4958a6b（构建12/11 16:38） |
| P0-275-R1 双修复并立 | ec5c31b（直推main，载荷@4d90b8d） | 打回返工全落实：copyToClipboard三层兜底恢复逐字吻合P0-274@c165996（write/legacy含focus+setSelectionRange/400ms重试一次/toast.error/hapticVibrate）+nameText三调用点L183点按/L185/L191长按+空姓名退化identityText守P0-101；diff面6文件零混笔（OrderCard+24/-14/OrderCardTags+4/-3/releaseNotes+1/文书3）；P0-269长按定时器与P0-274 sw/main边界全守住；build三连过+部署run 48175752306 success+version.json对拍ec5c31b（notes三头条齐） |
| P0-276 已完成页隐藏品牌胶囊 | ec5c31b（直推main，载荷@f9114db） | hideBrand?:boolean入接口L26+品牌槽位整段（BrandTag与「缺 品牌」提示）!hideBrand条件渲染L41+OrderCard调用点hideBrand={isCompleted} L216注释齐，两文件三行逐字吻合任务书A/B；功率/米数/平台/补桩槽位与品牌编辑入口零改动；diff恰OrderCardTags+4/-3；build三连过+部署run 48175752306 success |
| P0-277 预约页按确认时间升序 | fef300a（直推main，载荷@e7e5533+R1@2f15a4e） | A分支全return结构逐字吻合任务书（SLOT_ORDER四档/未识别=9/过去异侧return1沉底/to升序/同时段升序/区间单在后保P0-157-158）；R1空串沉底key护栏（''<today恒真+key('9999-12-31')组内最尾）守P0-106；边界：appointmentSortTs/getSortValue其它分支/useAppointment displayText/卡片零触碰（两笔合计恰useOrderList.ts+17/-13）；交付缺delivery.md监理代记；build三连过+部署run 48392763521 success+version.json对拍fef300a（notes头条=预约排序改版） |
| P0-278 预约日期行周几+农历 | 31eeae7（直推main，载荷@a2d1b62六笔） | diff面9文件与清单逐字吻合（package.json+lock lunar-javascript/lunarDate.ts新建27行/d.ts9行声明/OrderCard+2/-1/releaseNotes+1+文书3）；weekdayCn本地时区T00:00:00+NaN/空串护栏；lunarCn Lunar.fromDate+闰月getMonth<0前缀+try/catch全护栏；渲染=displayText后追加同span「周X · 农历X月X」countdown原位；日期待补/未预约/已完成页CardDoneDateRow零改动；useAppointment displayText（P0-160唯一出口）零触碰；runner 10断言全过（delivery三组样例2026-12-10→冬月初二等精确对拍+空串/非法/除夕/闰月护栏）；build三连过；部署run 48395280548 success+version.json对拍31eeae7 |

### 待办
- P0-247 v4/249 甲方裁暂停不提示不重提；P0-248 待施工；V4 优化单挂起等甲方补图

# 核验窗交接书（2026-11-27 06:57，HEAD 1a193417）

## 一、窗口身份
- 角色：充电桩 v3 项目核验窗（GitHub 1535666021/chongdianzhuang-v3）
- 本窗任期：2026-11-08 至 11-25，经手 P0-238→250 十三单全销（打回整改闭环 4 单）
- 11-25 晚新窗接班：探测令 HTTP 200 实证上岗，上岗双读完成（VERIFY-ONBOARDING+SUPERVISOR-HANDOVER）
- 下一窗口令"核验"=按 verify-task/任务书口径过秤；文书落库即视为送达
- **双窗同步走仓库看板** .monkeycode/WINDOW-SYNC.md（甲方 11-26 07:00 令：状态牌+读写约定+253-5 教训固化，禁口头同步禁单方定论）
- **部署归本窗**（RULES L70-72，2026-11-25 甲方裁定）：上线/部署/回滚统一由核验窗执行；施工队只编码/验证/Build/交付 delivery.md，不得自行 Pages/生产部署、线上配置变更、Workflow 密钥调整；本窗按任务书+build 产物+回拉核验+甲方口令操作，部署结果写回 delivery.md/状态快照；Pages 500 判别定式见 ENV-PITFALLS（@d470e3eb）

## 二、在途（按优先级）
| 单 | 状态 | 要点 |
|---|---|---|
| P0-247 v4 | **甲方裁暂停**（11-25 18:18，不提示不重提） | d51eb4d+370a7a3（11-22）：勘测填入即同步+isCableMat 正则字面 bug+件4 形态B；v3 已销 @955d0f6 |
| P0-249 | **甲方裁暂停**（11-25 18:18） | 数据清洗单（11-22 凌晨）；状态矛盾（档案记已销号 vs 交接书待验）随暂停挂起 |
| P0-248 | 待施工（10 天无动静） | 漏保矩阵废除 v2 钉版 @083c9f8；漏保器每单必含必计，漏保盒 L235 禁动，三层账不动 |

238-250 销号行全在交接书二节；各单 return-R*/delivery 含本窗裁定与边界待裁项。

**P0-257 已销号 @8bca8068**（11-26 15:2x 复验全过，甲方直连口令=追认，无 verify-task.md 破链记账）：基线 main 73cdd65e...branch task/P0-257-reconcile 8491cbc0 合并=8bca8068；diff 恰 8 文件零超范围（reconcile.ts 新立 313 行纯函数核/ReconcileTool.tsx 138 行/SettingsPage 五 spot/releaseNotes 头插/package+lock xlsx0.18.5/delivery.md）；本窗自跑 runner 26 断言 FAILS=0（标准化 6+五档匹配+八差因闭合+补贴管理费内部键+CSV BOM+汇总计数闭合）——施工队 9 断言声明不采信，以本窗实证为准；tsc0+build 前后 [BUILD CHECK] 全过；红线三 grep 零命中（fetch/console/store）；回归 20/20 零交集沿用；非 FAIL 观察项 2：①normalizePhone 不剥 0086/双 86 前缀（TASK 字面「去重复+86」未列 0086，回落 3/4 档兜住，上报监理待甲方圈是否补）②一键清除不复位文件选择框（无数据残留，纯 UX）。

**P0-252 已销号 @1307eb65**（11-25 晚复验全过）：基线 dad9b17d→1307eb65 diff 恰 3 src 文件零超范围（Statistics.tsx ALL_MONTHS 哨兵+首项「全部」+selectedOrders 三元短路零拷贝+exportMonth 统一变量联动导出钮/ProfitDetailModal+rangeLabel 传参/MonthDetailSections 两组件 rangeLabel 默认'该月'空态文案/releaseNotes 头插 1 条）；runner 9/9 FAILS=0（ALL 5=5 含 createdAt 兜底单/原引用返回/2026-11 过滤 3 单/10 月 1/9 月 1/哨兵不在真实月份集/空集合 ALL=0）；parser 回归 20/20；build 三连全过；任务书 F 条"另发现不改"已证保持原样（exportReconciliationCsv 函数体零改动，文件名 对账单_${month}.xlsx 原样，ALL 传'全部'由传参侧成立）。

**P0-269 已销号 @6763597**（11-29 05:45 复验全过+部署成功）：task/P0-269-longpress-copy 复验（行级五补丁全吻合：pendingCopyTextRef 置位/copy 唯一调用点挪 end 处理/C 双败 toast/四热点 longPressFiredRef 守卫+grep 实证 3 调用点=定义+双分支写；回归 20/20+build 三连×2）→合并（OrderCard.tsx+releaseNotes 恰 2 文件）；部署 run 46192416040；线上 version.json=6763597 对拍全同。

**P0-268 已销号 @ae045cb**（11-28 07:40 复验全过+部署成功）：task/P0-268-home-total-region 复验（runner 9/9：去省一级=市→区县→乡镇三级树/怀宁黄墩镇+石镜乡分组/街道入乡镇层/baseCount 一单两标签只计 1——useTagCounts 为 React hook 顶层调用违规=我方构造错删除该断言；回归 20/20+build 三连）→合并（5 src：OrderFilterBar 3 文件+RegionTree 2 文件 97 插 59 删恰声明+releaseNotes）；部署 run 46083447285；线上 version.json=ae045cb 对拍全同。

**P0-265 已销号 @bc49b28**（11-28 06:20 复验全过+部署成功）：task/P0-265-list-filter-region（262/263/264 合并单）复验（runner 15/15：省市区三级树聚合/乡镇需街道后缀/路径导航/匹配七例——初报 4 FAIL 均我方构造错：树为虚拟根 4 层模型误设、皖苏同省误数、乡镇格式误用；回归 20/20+build 三连）→合并（5 src：RegionTree.tsx/regionTreeModel.ts 新增+OrderList/App/releaseNotes）；部署 run 46075628980；线上 version.json=bc49b28 对拍全同。

**P0-259 已销号 @4199e4c**（11-27 07:12 复验全过+部署成功）：task/P0-259-remove-oneoff-tools 复验（grep 五组件名+五菜单 id 全仓零命中 ZERO-DANGLING/SubBrandFix 独立 case/reconcile 保留/haptics 保留+分支 build 三连+合并态 build 三连）。**两处合并纠正（如实标注）**：①分支 orderStore 删 256-R2 registerFrequencyOrdersProvider=会致 256-R1 懒重算回退→合并时保留 main 版 provider（256R1-regress 3/3 无回退实证）；②分支基于老 main 缺 260 resolveCustomerReceivable→orderCalc/orderStore 保 main 版只删四组件文件+SettingsPage 菜单合并；③交付声明「orderCalc 死函数删」实 diff 无此项=未执行待裁。部署 run 45909209001；线上 version.json=4199e4c 对拍全同。

**P0-257-R1 已销号 @956448e**（11-27 02:00 复验全过+部署成功）：task/P0-257-R1-direct-system 分支复验（runner 12/12：单号映射/客户名标准化/品牌透传/收费/日期三源/安装费近似/无字段置 0/月份过滤/空范围不造假/时间戳转 ISO——初报 3 FAIL 均我方构造错：name 字段名/月份显式传参/恒 0 设计语义误读为直读；回归 20/20+build 三连）→合并（reconcile.ts +50/ReconcileTool 20 改恰声明增量）；部署 run 45871594298；线上 version.json=956448e 对拍全同。

**P0-256-R1 已销号 @65d77d33**（11-27 01:40 复验全过）：证据型返工单零代码改动（256 合并 16da254 已覆盖 R1 全部要求）——grep 三证（isFreeQuotaMaterial=0 命中/isCable36=0/三入口 sortMaterialsByFrequency 在）+runner 10/10（YJV/PVC/3×6/30m 计频/低频不删不藏/最高频第一/同频 tie-break 稳定/单订单增量+1/三入口同序——初报 3 FAIL 均我方构造错：tie-break 语义期望矛盾、传数组而非单订单、进行中过滤层位置误设）+build 三连全过；无代码可合无需部署（main 已 256 版）。

**P0-260 已销号 @26db418**（11-26 23:45 复验全过+部署成功）：task/P0-260-customer-accept 分支复验（runner 10/10：override650 优先/含 0 优先/留空走政策/round2dp/扣点随实收+回归 20/20+build 三连）→文件级合并（恰 5 文件 29 插 2 删：orderCalc 纯函数 resolveCustomerReceivable/useCompletion memo 一行/OrderComplete 实收输入/completion.ts 字段/releaseNotes 头插）；部署 run 45851872266；线上 version.json=26db418 对拍全同。

**P0-256 已销号 @16da254**（11-26 17:45 复验全过+部署成功）：task/P0-256-frequency-sort 分支复验（runner 7/7：3*6 免配额入频/仅已完成统计/provider 懒重算/不重复计数+回归 20/20+build 三连）→文件级合并 main（useMaterialFrequency +18-8/orderStore +3-2/releaseNotes 头插保 257 条目）；部署 run 45794870567；线上 version.json=16da254 对拍全同。

**P0-253-6 已销号 @9e5988b5**（11-26 07:30 复验全过+部署成功）：diff 恰 4 src+本书零超范围（importRestore.ts 新增 verifyAndParsePackage 三层校验 sha256/JSON/schema+mergePackages today 覆盖 base+computeImportPlan 四分类（非 order=noop/delete→墓碑/upsert 无→adds/深等→noop/不同→conflicts）+applyImportPlan 默认冲突 skip 不静默+backupBeforeImport {at,orders} 备份键可回滚/ImportRestoreTool.tsx 选文件+sha+密钥→还原报告/SettingsPage 接线/releaseNotes 行）；runner 15/15（四分类计数/默认跳过 A 保本地/墓碑 T 删/新增写入/take-remote 生效/备份包装回环/merge 同键覆盖/三层校验过/坏 sha 拦/坏 JSON 拦——初报 B2 FAIL 系我方构造错：备份={at,orders} 包装我误比裸数组）；回归 20/20；build 三连全过；部署 run 回拉另报。

**P0-253-5 已销号 @6570523**（11-26 06:58 整改复验全过）：打回点「owner/repo 白名单校验」整改落地=repoUpload.ts +14（validateRepoConfig：owner 字母数字连字符≤39 首尾禁连字符/repo 字母数字._-≤100）+uploadSyncPackage 入口拦截（非法配置零 fetch 不外发）+RepoUploadTool.tsx +3 保存红条；整改增量 diff 恰 5 文件零超范围（含 return-R2535 送达实证节）；runner 11/11（合法零错/首连字符/40 超限/39 合法/空格/101 超限/100 合法/入口拦截零外发/放行无配置错）；回归 20/20 沿用（零交集）+build 三连全过；部署 run 回拉另报。**误判更正**：核验窗 06:30「整改笔不可达」结论系 fetch 短 SHA 方法错+per_page=2 核查不严所致（6570523 一直在 main 祖先链），误发重新推送令（f957b5a）与 delivery 误令节已标注作废，向施工队致歉；教训录 ENV-PITFALLS：判存否必用 compare API 或全 SHA fetch，禁短 SHA+禁小样本定论。

**P0-253-4 已销号 @e9cc9e39**（11-26 00:45 复验全过+部署成功）：diff 恰 7 文件零超范围（changeQueue.ts 新增 QUEUE_DAY_KEY/SEQ_KEY/TODAY_AGE_KEY/TODAY_SHA_KEY 四键分离（253-2 契约键不变）+computeOrderDiff 四态（未变不入队/修改 upsert/新增 upsert/真删 tombstone）+getQueueStatus+flushQueue 失败保留暂存+scheduleFlush 30s 防抖幂等守卫/ChangeQueueTool.tsx 状态展示/SettingsPage 接线/App.tsx 挂启动链/releaseNotes 头插）；runner 14/14（四态 diff 全对/无公钥 flush 失败暂存保留/有公钥密文双键+队列清空+无明文 today-new.json+私钥解密回环 counts 吻合/契约键数组格式/防抖 30s）；回归 20/20；build 三连全过；部署 run 回拉另报。

**P0-253-3 已销号 @269dcf0**（11-26 00:40 复验全过+部署成功）：diff 恰 7 文件零超范围（localAge.ts 新增 age v1 全套：parsePublicKey bech32/parseSecretKey bech32m/secretKeyToPublicKey X25519/canonical b64/encryptWithPublicKey 临时密钥+HKDF(ephShare‖recipient, INFO_WRAP)+ChaCha20Poly1305 包 fileKey/decryptWithSecretKey/sha256Hex/build+parseSha256File/LocalAgeTool.tsx 选 JSON→.age+.sha256 双下载/选 .age+私钥→还原（可选 sha256 校验）/SettingsPage 接线/releaseNotes 头插/package+lock @noble/ciphers+@noble/hashes）；runner 10/10（公钥加密私钥解密回环/错私钥解不开/篡改被拦/空载荷/70KB 跨块/sha256 回环/公私钥推导一致）；回归 20/20；build 三连全过；部署 run 回拉另报。

**P0-253-2 已销号 @a7f1f36**（11-26 00:30 复验全过+部署成功）：diff 恰 4 src 文件+本书零超范围（exportSync.ts 新增 schema v1 五要素+dedupeChanges 去重保留后条+countChanges+buildExportPackage+validateExportPackage 错误收集+readPendingChanges 队列契约 cdz_v3_change_queue/ExportSyncTool.tsx 组包→离线自校验→失败红条→cdz-sync-<baseDate>.json 下载/SettingsPage.tsx FileDown+类型联合+菜单项+case 渲染 5 处接线/releaseNotes 头插与 255/253-1 并存）；runner 13/13（组包五要素/离线校验过/baseDate 透传/同键去重保留后条/counts 语义 total=3 upserts=2 deletes=1/反向五证全拦/队列空包合法+回环）；三不做零出现实证（crypto/encrypt/监听/fetch 全 0）；回归 20/20；build 三连全过；部署 run 回拉另报。

**P0-253-1 已销号 @3c3136ff**（11-26 00:18 复验全过+部署成功）：diff 恰 6 文件零超范围（ageKey.ts 新增 generateAgeKeyPair X25519+bech32/bech32m 公钥 age1.../私钥 AGE-SECRET-KEY-1...+persistPublicKey 只存公钥+buildSecretKeyFileContent 私钥下载文件含保管提示/BackupKeyManager.tsx 私钥 Blob 一次性下载，内存即焚绝不写 localStorage/SettingsPage.tsx KeyRound 图标+backupkey 菜单节+render 接线/package.json+lock @noble/curves+@scure/base/releaseNotes 行与 255 并存）；runner 10/10（age1 前缀/密钥对不同/公钥持久化往返/私钥文件三要素/私钥零持久化全键扫描/公钥长度）；回归 20/20；build 三连全过；部署随销号笔 push 触发，回拉对拍另报。

**P0-248 已销号 @132a990**（11-26 06:20 复验全过+部署成功）：diff 恰 4 文件零超范围（orderCalc 矩阵废 needBreakerCost 豁免移除→漏保器每单必计/漏保盒行未动/breakerRowSelfCheckFix 自检冻结 return {items:[]} 幂等零写入/useCompletion 恒 false+手加漏保行 skip 禁双计/releaseNotes 头插）；红线实证：**漏保盒 L235 在 diff 中 0 出现=零改动**；runner 9/9（吉利/领克/五菱 3.5kW 漏保器 C40 必计金额>0+漏保盒=5+单一行不双计+C40=26.8+老单冻结 items=[]——初报 5 FAIL 均我方构造错：input 缺 extraItems 必填字段+漏保器行名='C40'）；回归 20/20；build 三连全过；部署 run 回拉另报。

**P0-255 已销号 @15228a1**（11-26 00:10 复验全过+部署成功）：diff 恰 5 src 文件零超范围（AddMaterialsSheet 价表数据源+品牌过滤+频率排序+客户价载荷+删弹窗点价改/MaterialPicker 频率排序 slice 前+搜索后+brandName prop+模板布尔预映射/useCompletion.addMaterials 客户价进 settlementPrice+customerSubtotal round 同口径+findCostPrice 成本绑定/OrderComplete brandName 一行/releaseNotes 头插）；runner 13/13 双版本同绿（四品牌候选纯净/空品牌空候选/fakeFreq 降序/进单映射 80×10=800/findCostPrice 独立/251 链路零触碰 isFreeQuotaMaterial+30m total 572 基线对拍一致）；回归 20/20；build 三连全过；部署 run 45651413963 @dd7068f success，线上 version.json=dd7068f 对拍全同，delivery 已写回部署结果。

**P0-251 已销号 @c9f6f82**（11-25 晚复验全过）：diff 面恰 4 src 文件零超范围（orderCalc 唯一出口 isCableLikeSurveyCharge 五分支/useSurvey quota=freeQuota>0?fq:套餐米数+toggleAddon 改接/SurveyModal 删旧字面空格正则+报告 quota 同口径+单位按 mat.unit/releaseNotes 头插 1 条）；runner 28 断言 FAILS=0（判定矩阵 8+A/B/C 组 0/0/225+报告行「35米（超5米）× ¥45 = 225.00」+D 组+回退组+E 组成本侧零扰动无双计+回归组 310/311 全量计费/253 套包 1350）；parser 回归 20/20；build 三连全过。

## 三、环境坑位（实测定式，11-25 晚增补版）
1. /tmp 内核级重置（本晚 4 次，最短 8 分钟间隔）：重建=git clone --depth 1 裸仓循环 3-4 次（本仓 public 未认证可读；-c http.version=1.1 写法本内核 git 不兼容，裸 clone 反而通；报错形态多样：TLS 断连/expected flush after ref listing/codeload 404）+ npm install --ignore-scripts（esbuild 0.21.5 免 postinstall 可用）
2. 文书落库走 contents API PUT 带 sha 防覆盖；短 SHA（7 位）作 trees/contents 的 ref 会 404，必须完整 SHA
3. zustand SSR 组件实证：getInitialState create 时固化——种子预写 mock localStorage（复合键 cdz_v3_*_list/data）
4. mock localStorage 枚举不可达（闭包 mem）：备份/日志键用 getItem 直查或 RUN_AT 拼键
5. runner 断言纪律：初报 FAIL 先疑构造错（字段名/返回结构/键名/期望值），双版本对拍定无回归再判真 FAIL——本窗 20+ 起初报 FAIL 全是我方构造错，无一误伤交付（251 复验再证：J8b/E2 两起初报 FAIL 均构造越界，修正后全绿）
6. esbuild：react-dom/server 需 format=cjs；import.meta.env 需 define 注入；ESM 提升→mock 独立文件首位 import
7. 11-25 晚新增：git/codeload 通道 TLS 断连频发（gnutls_handshake -110），Contents API raw 带令牌直连最稳；API 对拍单文件 sha256 可替代"基线补装依赖对拍"（diff 面已证零改动=行为必然一致）；/tmp 连会话内都被卷——所有文书/脚本一 cell 内生成即用，禁依赖 /tmp 留存

## 四、资产
/mnt/agents/output/v3work/：nm241.tgz（依赖，跨沙箱 /mnt 不延续已实效，以 npm install --ignore-scripts 重建为准）+ 各单快照 tar

## 五、令牌纪律
ghp 甲方投喂，禁明文/禁落文件/用完即弃；跨窗必须重新投喂，本窗未留存。

## 五点五、部署流（甲方裁定 11-25）
核验通过→本窗执行 Pages/生产部署→回拉核验（线上 version.json 对拍 HEAD）→结果写回该单 delivery.md/状态快照→销号行注明部署笔。

## 六、待办
1. **P0-247 v4 / P0-249 甲方裁暂停（11-25 18:18）——不提示不重提**，恢复以甲方口令为准
2. 248 动漏保盒 L235 或三层账=直接打回（红线）
3. P0-253-5 打回整改**已闭环**（6570523 复验销号+部署）——旧返工令节作废保留作教训
4. 同步机制三件套在跑：WINDOW-SYNC 看板+交付三件套（分支+delivery+翻牌）+核验窗双通道扫描（看板待验行+task 分支头快照）
5. 当前无在验单，核验窗待命（零动作，不轮询）

—— 核验窗（2026-11-25 晚班）

<!-- 2027-01-02 监理归档：VERIFY-HANDOVER 打回区老行下移（304/305/307 销号凭证链完整保留于此） -->
| P0-304 期望时间+rawRemark+地址隔离 | b1fdba7（合并分支@2c3c923ec1，解releaseNotes双头插并集=304+303两行同留） | 复验全过：①期望时间extractExpectTime（M.D区间原样/权益到期YYYY-MM-DD/约N周，一单取第一）+fillExpectTime双前置（tab守卫截胡路径同标+legacy sane早退+三级兜底三路由全覆盖——勘正②）②rawRemark丢弃行四分支留痕（服务时间噪声/400热线/三联行/电话守卫/VIN守卫）+compact removed[]+tab路径=一字不丢③地址隔离markAddressIsolate（orderNo空/GEO_NAME_RE区县后缀——勘正①REGIONS不含区县/isWholeParagraphAddress锚点镇乡村路街巷楼栋楼避单号元室撞字——修真③）④地址污染isPollutionToken（CGN/ORA/BYDAH/HW/≥12位+渠道词）⑤欧拉ORA单号+修真①电话边界（?<![A-Z0-9]）⑥回填backfillExpectTime plan/apply幂等+App挂载时序在purge后⑦**purge豁免一行**（appointmentDateSource==='expect'不清——技术性必要，不豁免则回填次日被P0-229-R2清掉=功能自废；最小改+施工队已呈报，核验裁通过，甲方终裁）；build三连过+合并后build复跑0错；部署run 51035634132 success；version.json对拍b1fdba7（构建10:36:38） |
| P0-305 双轨对拍闸 | 77606da（合并分支@671847b7ab，API直过——同文件并集如任务书预判零冲突） | 复验全过：①规范文档落仓（specs/2026-12-22-feature-field-spec.md 八组字段契约：身份/地址/商品/车辆/时间/状态/备注/质量，每组规则+输出格式+空值约定）②新轨parserNormalize.ts纯增量119行——normalizeTrack2每字段独立从block计算不读老轨（红线：对拍意义）+单号五前缀（ORA…INS/BYDAH/CGN/HW/纯数字10-20位带边界）+VIN17位边界+电话左边界+双联系人pair+电表三态+期望时间四模式（与304同口径）+rawRemark剔除规则③闸=parser.ts出口if(isDualTrackCompareOn())开关内才跑=关闭零开销；parsedItemsToOrders映射parseDiff/track2（与304三字段映射同文件并集）④对拍差异页ParseDiffPage（字段名/老值/新值/原因+总开关滑块）+Settings菜单条目带角标+/settings/parse-diff静态路由（301同口径）⑤红线三查：引擎函数体零动（diff无parser-engines）/业务永用老轨（只挂_diff/_track2）/对拍只读不回写；build三连过；部署run 51044209449 success；version.json对拍77606da（构建11:20:27，notes头条=设置-对拍差异） |
| P0-307 SW缓存原子换版 | 9f9e4fc（合并分支@d0e062e325） | 复验全过（根治12-22 19:18真机卡启动页：19:19部署305→SW后台换HTML但新bundle未下载→刷新504死页）：①diff恰3文件且**sw.js纯增量+36/-0**（install/activate/PRECACHE_NOW/SWR逐字零改动，src/空diff）②extractPrecacheUrls从新HTML正则提取/assets/*+manifest+icon→Set去重绝对URL（新bundle自动匹配）③downloadAssetsAtomically串行下载+单资源10s放宽+整体60s上限+全成才resolve（原子性=失败已put资源无害幂等，HTML绝不半换）④newTag块内插入=res.clone().text()读HTML（不消费res）→原子下载→全成才put HTML+NEW_VERSION（L90语义不变）→失败throw被外层catch静默=旧版原样⑤stub测试复核8PASS/0FAIL（全成换版4断言/任一504不换3断言/命中即返1断言）⑥build三连过+dist常量实证（10s/60s/install兜底addAll在，函数名minify抹除属正常）；合并9f9e4fc636 API直过；部署run 51048749715 success；version.json对拍9f9e4fc（构建11:44:24） |
| P0-306 家庭网刷新自动查更+静默下载流 | c113f22（合并分支@1684562aa2，基底c4f932aa含307原子换版） | 复验全过（甲方19:16令「连上xiaoli1/xiaoli刷新有更新就提示，后台静默更新，完成提示，我点立即更新；提示都在顶部，立即更新最好中间偏下手指好点」）：①useVersionCheck重写+95/-79=UpdatePhase状态机（idle/downloading/ready/failed，phaseRef+state双轨防重入）+runSilentDownloadBody模块级纯函数（backup→update()5s超时→等installed→PRECACHE_NOW→DONE/FAIL返bool；注释铁律绝不SKIP_WAITING/reload）+startSilentDownload（isAllowedNetwork门最前非家庭网toast零下载+downloading重入守卫+失败toast下次重试）+activateNewVersion（仅ready点按触发双通道SKIP_WAITING+controllerchange+2s兜底=补3b语义）②App.tsx删居中弹窗整块（dismiss残留=0）+mount自动checkNow（checkingRef防重入）+顶部44px横幅（pointer-events-none不拦截+可×不影响后台下载）+ready中间偏下58%操作卡h-12大按钮（拇指位）+关闭降级绿色横幅保入口③红线三查：非家庭网零请求（stub样例1 fetchCount=0）/下载完成前零SKIP_WAITING（样例2/3 posts序列）/失败旧版完整可用幂等续传；diff恰4文件未点名零改动；build三连过；合并c113f22e71 API直过；部署run 51050258200 success；version.json对拍c113f22（构建11:52:26，notes头条=家庭网刷新自动查更） |
