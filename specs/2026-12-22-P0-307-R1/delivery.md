# P0-307-R1 交付核验书 · SW 层自保底（鸡生蛋死锁根治）

- 分支：task/2026-12-22-P0-307-R1-sw-selfrescue
- 提交：4e9595b91bd9ea82cb176a3089a926de7c445fdb
- 基线：main@3a8eefc1（接单后最新 main）
- 面板行：P0-307-R1

## 代码清单（2 文件：public/sw.js 指定三区域 + releaseNotes）
1. **模块级新增**（downloadAssetsAtomically 之后）：
   - `inFlightFull`：进行中的全套原子下载 Promise（**重复请求 join 同一 Promise，不重复下载**），settle 后自动清引用
   - `RESCUE_TIMEOUT_MS = 90000`：挂起等待上限（弱网 5-37KB/s 拉 1.4MB 主包 40-60s，留足余量），90s 仍不成才 504
   - `lastServedHtmlUrls`：本次导航所服务 HTML 引用的资源集合
   - `ensureFullDownload(cache)`：全套原子下载幂等入口——**复用 307 downloadAssetsAtomically，禁复制第二份**；失败静默（旧版可用）
   - `checkAndBackfill(served)`：导航服务后校验 HTML 引用 /assets/* 缓存缺失→立刻后台全套原子下载（不阻塞导航）
2. **导航分支**：包 `servedPromise`；`event.waitUntil(servedPromise.then(checkAndBackfill))` **同步注册**（事件生命周期内完成）；命中即返/307 比对换版/离线兜底语义逐字不动
3. **静态分支**：`refresh` 改**惰性**（关键修正：rescue 路径零并行网络请求，治「join 了还重复下载」）；未命中且「全套下载进行中 或 本次导航 HTML 引用它」→ join 等待→完成从缓存服务→90s 不成才 504；命中路径与原网络兜底不动
4. `src/constants/releaseNotes.ts`：头部插入

## Build 三连（/tmp/w307r1 全新克隆）
前置 ✓ → tsc ✓ → vite build ✓（precache 7 项）→ 后置 ✓。禁新依赖 ✓。diff 仅 2 文件 ✓

## stub 四场景（node 实跑 sw.js 真源码，mock caches/fetch/SW，时间压缩只在 hang 场景）
```
②导航命中缓存=true
①join: 缓存服务=true chunk3总下载次数=1 PASS
③原子红线: HTML put=0 资源put=11 PASS
②主动补: 有资源fetch=true PASS
④90s超时: status=504 PASS
```
①bundle 请求撞进行中下载→join→缓存服务，**全程零二次下载**（总下载次数=1）✓
②导航服务后 HTML 引用资源缺→主动补下载触发 ✓
③下载完成前绝不 put 半个 HTML（puts 恰 11=5静态+6资产，无 HTML 混入；rescue 路径根本不 put HTML）✓
④下载挂死→90s 超时→504，分支闭合不挂起 ✓

## 静态对拍
- 删 3 行=导航分支旧 wrapper（指定区域②）；增 49 行=三区域新增；**306/306-R1 PRECACHE_PROGRESS/并行下载段锚点全在位零改动**（PRECACHE_PROGRESS|Math.min(6, urls.length)|failedUrls 三锚点实证）
- 307 原子函数 extractPrecacheUrls/downloadAssetsAtomically、install 兜底 addAll、activate、静态 SWR 命中即返全不动

## 红线自查
- 命中即返不等待（join 仅限未命中且下载进行中）✓
- 307 原子性继续有效；PRECACHE_DONE 前绝不 SKIP_WAITING（rescue 无 SKIP_WAITING 概念）✓
- 下载失败旧版可用+幂等（ensureFullDownload 失败静默，下次导航/刷新再补）✓
- 禁动 src/（除 releaseNotes 外零 src 改动）✓

## 三件套
- [x] 分支推送：task/2026-12-22-P0-307-R1-sw-selfrescue@4e9595b9
- [x] delivery.md：本文件
- [ ] 面板翻牌：已交付待验（直达 main，施工队翻牌中）

## 施工备注
本窗 /tmp 与 /mnt 均遭环境间歇清理，全程 GitHub API 交付；stub 曾定位并修复两个真缺陷（eager refresh 重复下载、rescue 时序），终稿经四场景全 PASS。
