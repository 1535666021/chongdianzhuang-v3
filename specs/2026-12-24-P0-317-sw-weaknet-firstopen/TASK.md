# 施工队 · 任务书 P0-317 SW 弱网换版首开卡死根治

> 开工先读 `.monkeycode/MEMORY.md`，再读本 TASK.md 全文。基线 main@d363eb290。

## 一、事故（甲方 12-24 21:28-21:34 真机实证）
甲方手机 642508e → WiFi（家庭网，门合法开）下静默下载 316 全套（状态栏 43KB/s 实证）→ 切 5G 弱网（4KB/s）→ **多次首开卡「正在启动…」骨架屏**（splash=index.html:27 静态占位，JS bundle 没到即定格）→ **纯离线（流量WiFi全关）也卡**（实锤缓存缺资源）→ 最终 WiFi+代理补齐资源才进入，手机已升 110fb37。
**定性：P0-309 审计档 §6 残余组合实际命中（S_new+C_shell+N_cell），且暴露了 309 修复未覆盖的两个结构洞。**

## 二、根因（已实证的两个结构洞，施工队须先逐行复核再动手）
- **洞A=activate 清理误杀旧缓存**：`public/sw.js:158-164` activate 清理 `ours.filter(name => name !== CACHE_NAME).slice(0, max(0, len - 3))`——**直接信任 caches.keys() 顺序（规范未定义）**。309 修复9 只给 findCompleteBundleCache（:39-50）加了排序，**漏了 activate 这处姊妹坑**。顺序一乱→642508e 完整旧缓存可能被误清→回退链失去资产。
- **洞B=Pages 全量部署下旧文件 404**：Pages 部署=整站替换，**旧版 hash 资源（JS/CSS）部署后即物理删除**。旧壳引用的旧文件名：缓存里有→活；缓存被误清→线上 404+静态 join 下载清单（:289-297 ensureFullDownload 只下**当前版本** PRECACHE_ASSETS）永远等不来旧文件→504→splash 定格。**回退旧壳=依赖旧缓存完整性，旧缓存必须保。**
- **换版闸疑点（施工队必查）**：现行换版前提是 phase=ready（PRECACHE_DONE=全套下完，useVersionCheck.ts:82-95），ready 才弹「立即更新」。但本次事故中"缺资源却已完成换版"——存在某路径使**未完整的新缓存被激活**（用户点按之外的可能：SKIP_WAITING 多处 postMessage useVersionCheck.ts:106-107 / 或 PRECACHE 成功判定未逐 URL verify cache.match 就发 PRECACHE_DONE）。**查清甲方换版路径是本案第一勘察项。**

## 三、修复口径（四件套，缺一不可）
1. **修洞A·activate 清理可靠化**：清理前**显式按可靠版本序排序**（禁靠 keys() 顺序、禁靠 SHA 字符串序——CACHE_NAME=cdz-v3-cache-<SHA>，字符串序≠时间序，sw.js:39 注释"名降序=新→旧"本身即错）；可靠序可选：维护 SW 内版本历史表（activate 时 append 当前 CACHE_NAME）或比对 SW 注册顺序。保留策略=当前版+最近 2 个**完整性校验通过**的旧版缓存，被删缓存逐个先 verify 完整性（防止删错删到唯一完整版）。
2. **堵换版闸·完整性双保险**：SKIP_WAITING/原子换版（含 downloadAssetsAtomically 后 put 新 HTML 的 :257-264 路径）**之前**强制逐 URL cache.match 校验新缓存全套 PRECACHE_ASSETS，缺一件=中止换版、旧版继续、落 PRECACHE_FAIL 语义重试；PRECACHE_DONE 判定同步改为逐 URL verify（禁只信下载循环完成计数）。
3. **首开保障·回退链语义修正**：完整性自检（:237-245）回退的壳，**必须连同其所属缓存的引用资源一起可服务**（serving 壳与 lastServedHtmlUrls :289 记录按**实际服务的壳**解析，禁按当前 CACHE_NAME 的新壳解析）；504 兜底给可感知提示（splash 层无法改则由 SW respondWith 降级页/或通知页面 toast——具体姿势施工队定，禁静默定格）。
4. **回归**：309 的 92 组合状态机重跑全绿 + 新增甲方事故场景模拟（WiFi 下载中断切弱网/离线首开）断言不卡死。

## 四、红线
- 禁动 P0-310 更新门门控语义（isAllowedNetwork/useVersionCheck 门逻辑零变化）
- 禁动 P0-294 网络等待 3s SLA 与 P0-307 原子换版"全成才 put HTML"总语义（本次=加校验不加流程）
- 禁清站点数据类任何逻辑；本地数据安全零风险
- 单分支交付；sw.js 改动须附构建产物清单对拍（__WB_MANIFEST 全量）

## 五、交付三件套 + 验收
- task 分支 push + 分支内 delivery.md + 看板翻牌「已交付待验」
- delivery 必附：①甲方事故链逐环节断言（下载中断→换版→首开）②activate 清理排序实证（构造乱序 keys 场景）③换版闸拦截实证（故意缺一件资源→换版被中止）④92 组合状态机重跑结果
- 本地 build 通过

—— 监理窗口 · 签发完毕

## 六、全网取证与根治方案（2026-12-24 21:45 甲方令·监理增补，施工必读）
**本现象=PWA 社区已知经典"更新陷阱"组合，非孤例。** 国内外权威定案交叉验证：
1. skipWaiting 天然缺陷：新 SW 接管后旧 chunk 在新缓存规则外→404 白屏（火山引擎 A 级实证，与本案洞B一致）
2. "skipWaiting() breaking lazy-loaded chunks"：worker 激活那一刻旧页面即失去旧 chunk；对策=旧 hash 资产服务端至少保留一版（progressivewebapps.com Pitfalls A 级）
3. PWA Update Trap 检查单：清理留上一完整版/离线兜底读 active release/旧资产留一版（dev.to）
4. **社区标准自愈件（本案缺失，必须补）**：chunk-load 失败 guard——捕获 ChunkLoadError/资源加载失败→自动 reload 一次（带 sessionStorage 防循环标记）；vite 动态 import 走 `vite:preloadError` 事件，index.html 内联捕获阶段 error 监听兜静态主包 404（splash 卡死直接救）。这是"旧壳引旧文件被 404"场景的最后一道自愈网，与 309 回退层互补。
5. caches.keys() 桶序规范未定义，社区惯例=精确 allow-list 删除，"按序 slice 保留"为孤例反模式（本案洞A实锤）

**根治三件套（在第三节四件套基础上强化为最终形态）**：
A. 旧缓存桶=旧资产的唯一载体（Pages 全量部署物理删旧文件，替代"服务端留旧版"）：activate 清理改**精确 allow-list**（当前版+版本历史表最近 3 版），禁 keys() slice；删前逐桶 verify 完整性，唯一完整版禁删
B. 换版闸双保险+回退链语义（原四件套 2/3 不变）
C. **新增 chunk-load 自愈 guard**（index.html 内联+主包内 vite:preloadError）：任何资源 404/504 致加载失败→自动 reload 一次，防循环；与 A/B 形成"防-拦-自愈"三层
D. 回归含：simulate 旧文件 404+弱网→断言 guard 触发一次 reload 且不循环
—— 监理窗口 · 增补完毕

## 七、"无 WiFi 双禁"全网审计与最后缝隙封堵（2026-12-24 21:46 甲方令·监理增补）
**甲方明文要求：无 WiFi 时禁更新提示+禁后台主动更新，狂刷也不许。** 全网权威定案+本仓代码逐行对拍：
- 浏览器行为（不可禁，全网共识）：每次导航对 sw.js 做字节比对（progressivewebapps.com A级/SO A级）——流量≈一次 revalidate 几 KB，**不产生提示、不产生更新、不接管**；>24h 强制重验证。此层无禁法也无害，如实备案。
- 本仓门现状对拍（sw.js）：updateGate 默认 false=安全默认（:76）；已罩住=后台比对（:249）/SWR 刷新（:301）/PRECACHE_NOW（:179-180）/自动补下载（:104）；UI 提示全走 useVersionCheck 第一门（蜂窝 return false）。
- **最后缝隙=install 事件兜底下载不受门控**（:117-156）：浏览器发现 sw.js 字节变→自动 install→兜底四件（index.html+图标）**走蜂窝下载**。封堵：install 内加 `if (!updateGate)` 跳过兜底下载（**install 仍成功语义不变**=P0-303 既有设计），新 SW 照常 waiting、零蜂窝流量、不接管；WiFi 时门 open+用户确认才走 PRECACHE_NOW 全套。
- 验收增补：蜂窝场景断言 install 零下载（SW 侧日志/缓存写入计数为零）。
