# P0-306-R1 交付核验书 · 下载进度条+并行下载

- 分支：task/2026-12-22-P0-306-R1-progress-parallel
- 提交：1d7394e4f3a55f2636da93e32a8bbdf573a4aa32
- 基线：main@f388a4ed（接单后最新 main）
- 面板行：P0-306-R1

## 代码清单（4 文件）
1. `public/sw.js`（仅 PRECACHE_NOW 分支）：addAll 黑盒→手动并发——6 路并行 worker、单资源 10s 超时（fetchWithTimeout）、整体 60s 上限（超时停发新请求，在途 10s 自收尾，未尝试 URL 计失败）；每完成一个资源 `postMessage {type:'PRECACHE_PROGRESS', done, total}`（done 单调递增）；全成→`PRECACHE_DONE`；任一失败→`PRECACHE_FAIL` 带 `failedUrls` 数组（重试幂等续传语义不变）。**307 原子下载函数（downloadAssetsAtomically/extractPrecacheUrls）、install 兜底 addAll 四件、activate、静态 SWR、fetch 处理器逐字零动**（静态锚点 PASS + unified diff 验证：删 3 行全为旧 PRECACHE 分支）
2. `src/shared/hooks/useVersionCheck.ts`：runSilentDownloadBody 加 `onProgress?: (done,total)=>void` 回调（导出供 stub 直测）；PRECACHE 等待段新增 PRECACHE_PROGRESS 监听→`updateProgress` 状态；startSilentDownload 复位 progress 并注入回调；return 导出。**相位机零改动**
3. `src/App.tsx`：下载中横幅内嵌 3px 细进度条（宽=done/total%）+「下载中 X% (done/total)」文字；无进度消息时回落原「后台下载中…」；failed/ready 操作卡语义不动
4. `src/constants/releaseNotes.ts`：头部插入

## Build 三连（/tmp/w306r1 全新克隆）
前置 ✓ → tsc --noEmit ✓ → vite build ✓（precache 7 项）→ 后置 ✓。禁新依赖 ✓

## stub 五断言（node 实跑 sw.js 真源码，mock caches/fetch/SW 环境）
```
全成: 并发峰值=6 progress条数=20 单调=true 末条=20/20 DONE=true PASS
单资源504: FAIL=true failedUrls=["./assets/chunk7.js"] PASS
静态锚点: PASS (downloadAssetsAtomically|extractPrecacheUrls|c.addAll(STATIC_ASSETS)|P0-303)
```
①并发 6 路证据=并发峰值恰好 6 ✓ ②PROGRESS 序列单调 done:1..20 ✓ ③全成→DONE+末条 100% ✓ ④504→FAIL+failedUrls 精准带回 ✓ ⑤307 段/install 兜底零动 ✓
另：页面侧 PROGRESS→progress 状态链路经 hook onProgress 回调直测覆盖（useVersionCheck 导出 runSilentDownloadBody）

## 红线自查
- 306 触发/门/相位机全不动 ✓；PRECACHE_DONE 前绝不 SKIP_WAITING/reload ✓（body 无 SKIP_WAITING）
- 失败旧版可用+幂等续传 ✓；非家庭网零请求 ✓（家庭网门在 startSilentDownload 最前，未动）
- 307 原子换版零触碰 ✓（diff 实证）

## 三件套
- [x] 分支推送：task/2026-12-22-P0-306-R1-progress-parallel@1d7394e4
- [x] delivery.md：本文件
- [ ] 面板翻牌：已交付待验（直达 main，施工队翻牌中）
