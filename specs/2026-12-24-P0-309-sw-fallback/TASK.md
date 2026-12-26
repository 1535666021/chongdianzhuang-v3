# 《施工队 · 任务书》P0-309：SW 激活后首开卡死根治——导航完整性校验+旧版缓存回退

首句：施工前先读 MEMORY.md / RULES.md / PLAYBOOK.md 三件套与 WINDOW-SYNC 当前任务面板整行。

## 背景（2026-12-24 05:21 甲方真机复发 + 05:30 甲方令「修」）
12-24 05:21 甲方真机卡「正在启动」骨架屏（12-22 P0-307-R1 后第二次复发）。监理全链对拍+线上 sw.js 逐字实证根因：新 SW 激活后新缓存只有 install 最小兜底集（壳 HTML/图标，public/sw.js:91-107，不含 JS）；首开导航缓存优先服务新 HTML（sw.js:162-172）；浏览器请求 /assets/*.js 未命中→307-R1 join 等待（sw.js:213-221）→弱网/假 WiFi 90s 失败→504（sw.js:125）→骨架屏永驻，每次刷新重复循环。activate 保留最近 2 版缓存（sw.js:110-118），旧版完整缓存仍在手机里，但全链无任何「回退旧版」分支——这就是洞。

## 约束与插队依据
- 插队依据：甲方 12-24 05:30 令「修」，真机事故直接背景（同 P0-308 插队豁免先例）。
- 纯增量只改 public/sw.js；禁碰 304-R2 载荷两文件（useBatchParser.ts/backfillBydJunsheng.ts）；禁碰 src/ 任何文件；真实数据禁入。

## 干什么
1. **导航层前置完整性校验**：fetch handler navigate 分支服务缓存 HTML 前，对该 HTML extractPrecacheUrls→逐个 cache.match 自检；缺失→不服务新 HTML，改从 cdz-v3-cache-* 各版本缓存找第一个「HTML+其引用资源全齐」的版本服务（旧版回退）**——校验顺序：当前 CACHE_NAME 优先，其余任意顺序；版本名=git SHA，字符串序无时间语义，禁当新旧依据**；一个完整版都没有→维持现状（join 等待/网络兜底），不崩即可。**导航未命中兜底（sw.js:205 caches.match('./index.html')）同样必须过本完整性校验——凡服务给页面的 HTML（命中服务+兜底两条路径）必须是完整版**。
2. 后台补下载照旧：回退服务旧版的同时，checkAndBackfill/ensureFullDownload 照跑（语义不动）。
3. 静态资源分支 join 失败 504 前的 caches.match(event.request) 本就全局跨缓存搜——保持现状，代码注释写明即可，无需新改。
4. 完整性判定抽小函数与 checkAndBackfill 复用（禁复制第二份判定逻辑）；版本缓存遍历 caches.keys() 过滤 cdz-v3-cache- 前缀。
5. **activate 旧缓存保留数 ours.length-2→-3**（监理复核增补：缓存名=SHA 字符串序≠时间序，多留一个回退源，防误删较新可用版）。
6. **下载链兜底 catch（src 微改许可以下三文件为限）**：①useVersionCheck.ts startSilentDownload 的 `await runSilentDownloadBody(...)` 包 try/catch——catch 走 phase='failed'+toast 既有失败路径（依据：dataMigration.ts backupLocalData 全量备份进 sessionStorage 有 5MB 上限，订单量大时 QuotaExceededError→下载 UI 永久卡 downloading 相位死锁）；②dataMigration.ts backupLocalData 的 sessionStorage.setItem 包 try/catch（备份失败不阻断下载，console.warn 留痕）。
7. **持久存储申请**：main.tsx SW 注册后 fire-and-forget 调 navigator.storage?.persist()?.catch(()=>{})——防 Android 磁盘压力 LRU 驱逐 localStorage 订单数据；禁 await 阻塞启动。
8. **updateViaCache:'none'**：main.tsx register('./sw.js', { updateViaCache: 'none' })——GitHub Pages 无法配 no-cache 头的平台限制对策，SW 字节比对绕过 HTTP 缓存，新版发现不再延迟约 10 分钟。
9. **install 兜底集 addAll→手动下载（cache:'reload'）**
10. **导航缓存匹配去全局序依赖（跨浏览器隐蔽 bug，sw.js:162/205）**：`caches.match('./index.html')` 改 `caches.open(CACHE_NAME).match('./index.html')`（未命中兜底同步改：先查当前 CACHE_NAME，再全局兜底）——依据：CacheStorage.keys() 顺序规范未定义，Chrome 实现=MRU（当前版恰排最前所以没炸），Firefox/Safari 若按创建序=导航永远服务最老版本 HTML（用户困在旧版）。静态资源分支的全局 match 保留（跨版本同 URL 资源兜底需要）。
11. **persist() 加 persisted() 预检（细化增补二第7条）**：先 navigator.storage.persisted() 为 false 才 persist()，每会话至多一次显式申请（web_search:62#8 验收标准同款姿势）。
12. **persist() 拒绝时降级提示（甲方 05:55 规范对照表行5吸收）**：persist() resolve false 时 toast 提示「存储未持久化，手机空间不足时数据可能被清理」（每会话至多一次，sessionStorage 标记防重）；persisted() 已为 true 则跳过不提示。：sw.js install 段把 caches.addAll(STATIC_ASSETS) 改手动逐条 fetch(url,{cache:'reload',signal})+cache.put（与 P0-306-R1 手动并发同精神，可抽共用下载器；单资源超时 10s、失败静默不阻塞 install 语义不变）。依据：progressivewebapps.com 官方级对照「use cache:'reload' for unhashed URLs so a stale HTTP-cache copy never gets precached」——无 hash 文件（index.html/图标）被 GitHub Pages ~10min HTTP 缓存污染 precache 的隐患（web_search:58#1）。

## 红线
src/ 仅许 useVersionCheck.ts/main.tsx/dataMigration.ts 三文件防御性微改（限第6/7/8条范围），其余照旧禁碰；不碰 304-R2 载荷两文件；不改 307-R1 join/307 原子换版/306 下载链语义（只加回退层）；install 兜底集语义不动（install addAll 失败静默不阻塞照旧）；单轮交付三件套缺一=未交付。

## 验收（逐条+举证清单）
- stub 四场景全过：①新缓存壳齐JS缺+旧版完整→服务旧版HTML；②新缓存全套齐→服务新版HTML；③仅旧版完整（新缓存近乎空）→旧版；④无任何完整版（首装弱网）→维持现状不崩、不挂死。
- 回退服务旧版时 ensureFullDownload 仍被调（后台补下载留痕）。
- 导航自检耗时毫秒级（引用资源数≤10）。
- build 三连过；tsc 0 错；diff=public/sw.js 单文件（releaseNotes 1 行可选）。
- 静态自查：grep 全文件无第二份完整性判定副本。
- 下载链 catch：静态对拍 backupLocalData 两处 try/catch 齐+startSilentDownload catch 走 failed 路径；
- persist()：fire-and-forget（无 await）+catch 静默；
- updateViaCache：register 第二参数静态对拍；
- diff 范围扩为 public/sw.js + src/main.tsx + src/shared/hooks/useVersionCheck.ts + src/shared/storage/dataMigration.ts 四文件（releaseNotes 1 行可选）。
- install 手动下载：静态对拍无 addAll 残留+cache:'reload' 逐条+失败静默语义保持+build 三连过。

## 交付
分支 task/2026-12-24-P0-309-sw-fallback（基于 main 最新建）+ specs/2026-12-24-P0-309-sw-fallback/delivery.md（附举证清单）+ 面板翻牌「已交付待验」。

## 基线
main @8c1a3bfab7（发书 12-24 05:31 对拍 HEAD 无推进）

## 记录
2026-12-24 监理签发（甲方 05:30「修」令；根因实证=线上 sw.js 注入清单 7 项即单包全资产不缺件，洞=激活后首开无旧版回退）。
增补（12-24 05:35 监理全网对照+全量复核后）：遍历顺序以当前版本优先（SHA 序无时间语义）；兜底路径同过完整性校验；activate 保留 -2→-3。依据：社区独立项目同款「不完整新缓存永不激活」模式与 vite-PWA 生态文章对拍。
增补二（12-24 05:45 甲方令「必须抓出所有问题，重复抓」全量+全网穷尽复核后）：并入下载链 catch 死锁（sessionStorage 5MB 实锤）/navigator.storage.persist()（Android 磁盘压力 LRU 实证 web_search:54#6）/updateViaCache:'none'（GitHub Pages 无头可配的平台对策 web_search:54#17 旁证）。
增补三（12-24 05:52 甲方令「国外也需对比」后）：install 兜底集改手动 cache:'reload' 下载（国外官方级对照新差距 1 项）。国外对照其余结论=架构决策全部对齐（不skipWaiting/SWR+ETag/版本化缓存名/activate清理），workbox navigateFallback 与无revision-precache 两个著名坑我们路线天然规避；增量precache(revision diff)为优化项不并入本单。
增补四（12-24 05:58 甲方令「重复10遍」后）：全局 match 顺序依赖（规范未定义序，跨浏览器隐蔽 bug，改显式 CACHE_NAME）+persist() persisted() 预检。十遍扫描其余结论=已有防御全部正确或平台限制，见监理报告。
增补五（12-24 05:58 甲方规范对照表核对后）：6 行规范对照全部一致；吸收 persist-false 降级提示为第12条（每会话一次 toast+sessionStorage 防重）。
