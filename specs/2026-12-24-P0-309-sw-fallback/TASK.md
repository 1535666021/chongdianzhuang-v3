# 《施工队 · 任务书》P0-309：SW 激活后首开卡死根治——导航完整性校验+旧版缓存回退

首句：施工前先读 MEMORY.md / RULES.md / PLAYBOOK.md 三件套与 WINDOW-SYNC 当前任务面板整行。

## 背景（2026-12-24 05:21 甲方真机复发 + 05:30 甲方令「修」）
12-24 05:21 甲方真机卡「正在启动」骨架屏（12-22 P0-307-R1 后第二次复发）。监理全链对拍+线上 sw.js 逐字实证根因：新 SW 激活后新缓存只有 install 最小兜底集（壳 HTML/图标，public/sw.js:91-107，不含 JS）；首开导航缓存优先服务新 HTML（sw.js:162-172）；浏览器请求 /assets/*.js 未命中→307-R1 join 等待（sw.js:213-221）→弱网/假 WiFi 90s 失败→504（sw.js:125）→骨架屏永驻，每次刷新重复循环。activate 保留最近 2 版缓存（sw.js:110-118），旧版完整缓存仍在手机里，但全链无任何「回退旧版」分支——这就是洞。

## 约束与插队依据
- 插队依据：甲方 12-24 05:30 令「修」，真机事故直接背景（同 P0-308 插队豁免先例）。
- 纯增量只改 public/sw.js；禁碰 304-R2 载荷两文件（useBatchParser.ts/backfillBydJunsheng.ts）；禁碰 src/ 任何文件；真实数据禁入。

## 干什么
1. **导航层前置完整性校验**：fetch handler navigate 分支服务缓存 HTML 前，对该 HTML extractPrecacheUrls→逐个 cache.match 自检；缺失→不服务新 HTML，改从 cdz-v3-cache-* 各版本缓存（按版本名新→旧）找第一个「HTML+其引用资源全齐」的版本服务（旧版回退）；一个完整版都没有→维持现状（join 等待/网络兜底），不崩即可。
2. 后台补下载照旧：回退服务旧版的同时，checkAndBackfill/ensureFullDownload 照跑（语义不动）。
3. 静态资源分支 join 失败 504 前的 caches.match(event.request) 本就全局跨缓存搜——保持现状，代码注释写明即可，无需新改。
4. 完整性判定抽小函数与 checkAndBackfill 复用（禁复制第二份判定逻辑）；版本缓存遍历 caches.keys() 过滤 cdz-v3-cache- 前缀按名降序。

## 红线
不碰 src/；不碰 304-R2 载荷两文件；不改 307-R1 join/307 原子换版/306 下载链语义（只加回退层）；install 兜底集语义不动（install addAll 失败静默不阻塞照旧）；单轮交付三件套缺一=未交付。

## 验收（逐条+举证清单）
- stub 四场景全过：①新缓存壳齐JS缺+旧版完整→服务旧版HTML；②新缓存全套齐→服务新版HTML；③仅旧版完整（新缓存近乎空）→旧版；④无任何完整版（首装弱网）→维持现状不崩、不挂死。
- 回退服务旧版时 ensureFullDownload 仍被调（后台补下载留痕）。
- 导航自检耗时毫秒级（引用资源数≤10）。
- build 三连过；tsc 0 错；diff=public/sw.js 单文件（releaseNotes 1 行可选）。
- 静态自查：grep 全文件无第二份完整性判定副本。

## 交付
分支 task/2026-12-24-P0-309-sw-fallback（基于 main 最新建）+ specs/2026-12-24-P0-309-sw-fallback/delivery.md（附举证清单）+ 面板翻牌「已交付待验」。

## 基线
main @8c1a3bfab7（发书 12-24 05:31 对拍 HEAD 无推进）

## 记录
2026-12-24 监理签发（甲方 05:30「修」令；根因实证=线上 sw.js 注入清单 7 项即单包全资产不缺件，洞=激活后首开无旧版回退）。
