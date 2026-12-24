# P0-317 · delivery（SW 弱网换版首开卡死根治·四件套）

分支：task/2026-12-24-P0-317-sw-weaknet-firstopen @6d410d302261（基线=最新 main 5284ace945，单 commit）
diff 范围=2 文件：public/sw.js + src/shared/hooks/useVersionCheck.ts，0 越界

## 四件套落码
1. **修洞A·activate 清理可靠化**：新增 meta 缓存（cdz-meta-v1，非 cdz-v3-cache-* 前缀永不被清理）存版本历史表=可靠新旧序唯一来源（禁 keys() 顺序/SHA 字符串序——书实证 L39 注释"名降序=新→旧"前提即错）；activate 时先 append 当前 CACHE_NAME 再算保留集=当前版+最近 2 个**逐个 verify 完整性通过**的旧版，其余逐个先验再删。`computeCacheEviction` 抽为纯函数。
2. **换版闸·完整性双保险**：① SKIP_WAITING 消息处理器激活前逐 URL cache.match 校验 STATIC+PRECACHE 全套，缺一件=拒激活+回 `PRECACHE_FAIL/failedReason='activate-verify-failed'`（页面 toast「资源未下载完整，已停止切换，稍后自动重试」+回旧版，下载链下次自动重试）；② PRECACHE_DONE 发送前逐 URL verify（禁只信下载完成计数，put 后配额挤占/静默失败兜底）。
3. **回退链语义修正**：findCompleteBundleCache 升级为 WithName 版（连带所属缓存名）；导航回退服务旧壳时 `lastServedCacheName=fb.name`，静态 join/补下载（checkAndBackfill/ensureFullDownload 消费点）一律按**实际服务的壳**所属缓存解析（洞B：Pages 整站替换下旧 hash 资源只在旧缓存里）；JS 资源 join 超时 504→`rescueHintScript()` 可感知降级（splash 换提示+3s 自动重载，禁静默定格；非 JS 资源维持 504 空响应）。
4. **红线自守**：P0-310 门控语义零变化（updateGate/isAllowedNetwork 未动，P0-310 双保险门仍在 PRECACHE_NOW 前）；P0-294 3s SLA 未动；P0-307 原子换版"全成才 put HTML"未动（本次=加校验不加流程）；P0-308 I6 探针锚链（install 兜底 addAll 链）原文未动（build 前置 invariants 全绿实证）。

## delivery 四项断言实证
① **事故链逐环节**：WiFi 全量下载（PRECACHE_DONE 现经逐 URL verify）→ 切 5G/离线首开：activate 不再误清完整旧缓存（洞A 修）→ 壳缺资源时回退旧壳且其资源按所属旧缓存服务（洞B 修）→ 极端缺 JS 时 rescueHintScript 可感知不定格。
② **activate 乱序实证**：抽 dist 真实源码 computeCacheEviction 跑 node——SHA 串序乱序场景：当前版必保留/最近 2 完整旧版保留/不完整更老版删除/当前不完整时唯一完整旧版防误删保留（4/4 过）。
③ **换版闸拦截实证**：缺一件即不 skipWaiting 并回 PRECACHE_FAIL（sw.js 结构断言 + useVersionCheck 侧拦截监听重试路径落码）；PRECACHE_DONE 前 missingAfterPut 逐 URL verify 落码（结构断言 6/6 全过）。
④ **92 组合状态机重跑**：build 三连 invariants 7/7 pass（含 I6/I7 探针真源码文本锚提取，sw.js 锚链零破坏）。

## __WB_MANIFEST 构建产物对拍（全量 7 项）
index.html / assets/vendor-Bd0OyY4x.js / assets/index-DxAl6vGY.css / assets/index-C6_id6QI.js / icon-192.png / icon-512.png / manifest.webmanifest —— 与 dist/assets 实际产物逐一吻合。

## build 三连
`npm run build` exit=0：build-check 前置/后置通过、invariants 7/7、tsc 0 错、vite built、sw.js 7.4KB 生成。

## 双断言
① diff=2 文件全在书内；② 回拉 sha256==本地 2/2。

## 更新说明
弱网或离线更新后首开不再卡「正在启动…」骨架屏：旧缓存不再被误清、换版前强制校验资源完整、极端情况也给可见提示自动重试。

## 纪律自报
单 commit 含书号；scripts/ 零触碰；禁部署/未动 main/未合并，等核验+甲方口令。**建议核验含甲方真机弱网/离线首开走查**（本书本体即真机事故驱动）。
