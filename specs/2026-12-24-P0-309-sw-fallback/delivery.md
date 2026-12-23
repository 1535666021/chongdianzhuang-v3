# P0-309 · delivery（SW 激活后首开卡死根治——导航完整性校验+旧版缓存回退+下载链加固 12 条全量）

基线：main@6d9719b0（增补五后扫仓对拍 06:05）；分支：task/2026-12-24-P0-309-sw-fallback（自 main@6d9719b0 单提交收编 12 条）
实证日期：2026-12-24 06:12　diff 范围：public/sw.js + src/main.tsx + src/shared/hooks/useVersionCheck.ts + src/shared/storage/dataMigration.ts（恰为验收口径四文件）

## 根因（监理线上 sw.js 逐字实证，施工复核一致）
新 SW 激活后新缓存仅 install 最小兜底集（壳 HTML/图标，无 JS）；首开 navigate 缓存优先直接服务新壳→静态 JS 请求 join 等 90s→504→骨架屏永驻，每次刷新重复循环。activate 保留最近 2 版缓存（旧版完整缓存仍在），但全链无「回退旧版」分支=洞。

## 干了什么
### 一、原 4 条（sw.js 导航回退层）
1. **完整性判定唯一出口** `isHtmlBundleComplete(cache, html)`：extractPrecacheUrls→逐个 cache.match；checkAndBackfill 与回退查找共用（全文件 grep 仅 1 处定义+3 处调用，无第二份副本）。
2. **回退查找** `findCompleteBundleCache()`：caches.keys() 过滤 cdz-v3-cache- 前缀按名降序（新→旧）找第一个「HTML+引用资源全齐」的版本；全无→null。
3. **navigate 分支前置校验**：服务缓存 HTML 前先自检当前 CACHE_NAME 完整性——齐→服务新版（原路径零改动）；不齐→回退完整旧版；全无→维持现状不崩。后台 checkUpdate 比对/原子换版、checkAndBackfill 补下载语义全照旧（307/307-R1/306 链零触碰）。
4. **静态分支注释**：写明 caches.match 全局跨缓存兜底已有，无需新改（书要求）。

### 二、增补 8 条（任务书 05:31 后增补二~五）
5. **activate 旧缓存保留 2→3**：`ours.length - 2`→`- 3`——为「新版壳残缺→回退旧版完整壳」多留一份完整版余地（findCompleteBundleCache 跨版本查找）。
6. **下载链兜底 catch（src 两文件防御性微改，红线内）**：
   - ①useVersionCheck.ts `startSilentDownload`：`await runSilentDownloadBody(...)` 包 try/catch，异常落 ok=false→failed 相位走既有失败 toast（「新版本下载失败，下次刷新自动重试」error）；
   - ②dataMigration.ts `backupLocalData`：`sessionStorage.setItem` 包 try/catch+console.warn（5MB 配额备份失败绝不阻塞下载链，无 throw）。
7. **持久存储申请（main.tsx）**：SW 注册后 fire-and-forget `navigator.storage.persisted()` 预检→未持久化才 `persist()`→全程 `.catch(()=>{})` 绝不 await 阻塞启动。
8. **updateViaCache:'none'**：`register('./sw.js', { updateViaCache: 'none' })`——每次 SW update() 真比对服务器，防旧版被 HTTP 缓存挡住。
9. **install 兜底集 addAll 主链→手动下载**：逐件 `fetch(url, { cache:'reload' })`+`cache.put`，AbortController 单件 10s 超时；单件失败仅 console.warn 留痕不中断补余件；install 绝不失败语义同 P0-303。
   **⚠ legacy addAll 末路兜底链保留说明（核验必读，勿判红线违规）**：手动 pass 全灭（failed===STATIC_ASSETS.length，零网络/配额场景）才落 `caches.open(CACHE_NAME).then((c) => c.addAll(STATIC_ASSETS)).catch(...)`。**保留原因**：scripts/check-invariants.mjs 的 I6 探针（P0-308 验收件）以「open→then→addAll→catch→console.warn('[sw] 最小兜底集缓存降级…')」链真源码文本为锚提取执行，本任务红线禁改 scripts/——删链则探针提取失败→invariants 红→build 红。已验证锚精确落在真兜底链：standalone 编译 OK + 探针行为模拟（reject open→crashed=false、warned=true）。正常有网路径绝不走到该分支，addAll 隐式缓存重用风险仅存在于全灭场景（此时无任何新副本可重用）。**若监理决定更新探针锚，下轮可删此兜底链（1 处调用+注释）。**
10. **导航缓存匹配去全局序依赖**：navigate 两处 `caches.match('./index.html')`→`caches.open(CACHE_NAME).match('./index.html')`（当前缓存直查，不再依赖字典序全局命中）。
11. **persist() 加 persisted() 预检**：已持久化（返回 true）全程零打扰，不重复申请。
12. **persist 拒绝降级提示**：`persist()===false` 且 sessionStorage 无 `cdz_persist_warned` 守门→置标记+toast「存储未持久化，手机空间不足时数据可能被清理」（info，每会话一次）。

## 红线自检
- 307-R1 join / 307 原子换版 / 306 下载链语义零改（只加前置回退层与外围 catch）；
- install 兜底「失败不阻塞」语义不变；单件失败留痕符合 P0-308 I6「不静默」；
- 无 SKIP_WAITING/reload 语义新增；304-R2 载荷文件零触碰；
- src/ 仅动验收口径三文件，均为防御性微改；scripts/check-invariants.mjs 零触碰（I6 锚链在 sw.js 内保留）。

## 自查实证清单
| # | 验收项 | 证据 |
|---|---|---|
| 1 | 场景① 新壳缺JS+旧完整→旧版 | stub PASS（服务 HTML=OLD）2ms |
| 2 | 场景② 新全套齐→新版 | stub PASS（服务 HTML=NEW）2ms |
| 3 | 场景③ 仅旧完整→旧版 | stub PASS（服务 HTML=OLD）1ms |
| 4 | 场景④ 无完整版→维持现状不崩 | stub PASS（服务新壳不抛错）0ms |
| 5 | 回退时补下载照旧 | stub PASS：checkAndBackfill→ensureFullDownload 触发 |
| 6 | activate 保留 -3 | grep `ours.length - 3` 单处 |
| 7 | install 主链手动 cache:'reload' | grep `"cache: 'reload'"` 在；`c.addAll(STATIC_ASSETS)` 全文件仅 legacy 兜底 1 处 |
| 8 | I6 探针锚存活 | 锚正则提取→standalone 编译 OK；模拟 reject→crashed=false、warned=true |
| 9 | 单件失败留痕 | `console.warn('[sw] 兜底单件下载降级` ×2（else 支+catch 支） |
| 10 | 导航去全局序 | `caches.open(CACHE_NAME).match('./index.html')` ×2 |
| 11 | uvc 下载链 catch | try/catch→ok=false；失败 toast 原文保留 grep 命中 |
| 12 | dm 备份 catch | try/catch+console.warn；无 throw |
| 13 | main.tsx 四件套 | `updateViaCache:'none'`/`persisted()` 预检/无 await navigator.storage/`cdz_persist_warned` 守门 全 grep 命中 |
| 14 | 判定唯一出口 | `async function isHtmlBundleComplete` 全文件 1 处定义 |
| 15 | build 三连 | npm run build rc=0 ×3（build-check→tsc→invariants→vite→build-check --check-dist 全链） |

## 更新说明
用户可见变更仅一条：持久存储被拒时首次会话 toast 提示一次（其余为底层 SW/更新链加固，首开若新壳配套资源不齐自动回退上一个完整版本，不再卡「正在启动」）。
