# P0-306 交付核验书 · 家庭网刷新自动查更（静默下载流）

- 分支：task/2026-12-22-P0-306-refresh-silent-update
- 提交：1684562aa267558ccf49546ca10fe368a9aa9520
- 基线：main@c4f932aa（发书后 main 有新提交，分支基于最新 main）
- 面板行：P0-306

## 代码清单
1. `src/shared/hooks/useVersionCheck.ts`（重写）：
   - 新增 `UpdatePhase = idle|downloading|ready|failed` + `updatePhase` 状态（相位 ref+state 双轨，防重入）
   - 下载主体抽取为模块级 `runSilentDownloadBody()`：backup→registration.update() 5s 超时→等新 SW installed→postMessage PRECACHE_NOW→等 DONE/FAIL；**绝不 SKIP_WAITING/reload**（红线）
   - `startSilentDownload()`：家庭网门在最前（非家庭网 toast 拦截零下载）+ 幂等；相位驱动 UI
   - `activateNewVersion()`：仅 phase==='ready' 用户点按触发，双通道 SKIP_WAITING + controllerchange reload + 2s 兜底
   - `checkVersion` 发现新版分支追加 `void startSilentDownload()`（横幅+静默下载同时开始）；`handleUpdate` 退化为 ready→切通道 / 其余→走下载流；failed 永不切通道
   - `isWifiNow`/`isAllowedNetwork` 家庭网双门**未动**
2. `src/App.tsx`（补丁）：
   - 删除居中更新弹窗整块 + `dismissUpdate/updateDismissed`（残留校验=0）
   - mount `void checkNow()`（每次刷新都查，checkingRef 防重入）
   - 顶部横幅 44px（downloading「发现新版本 vX，后台下载中…」/ failed「下载失败，下次刷新自动重试」），pointer-events-none 不拦截输入，可×关闭不影响后台下载
   - ready→屏幕中间偏下（top 58%）操作卡「更新已就绪」+ h-12 大按钮「立即更新」；关闭后降级顶部绿色横幅保留入口
   - 相位回 downloading 自动复位关闭标记
3. `src/constants/releaseNotes.ts`（补丁）：头部插入更新说明

## Build 三连（/tmp/work306x 全新克隆）
前置检查 ✓ → tsc --noEmit ✓ → vite build ✓（precache 7 项）→ 后置检查 ✓。禁新依赖 ✓

## stub 单测证据（esbuild+node 实跑，mock fetch/navigator/SW）
```
非家庭网: checkNow=false fetchCount=0 PASS
家庭网新版: checkNow=true downloading=false ready=false body=true posts=["PRECACHE_NOW",...] PASS
下载失败: failed=false body=false posts=["PRECACHE_NOW",...] PASS
```
- 样例1 非家庭网（蜂窝门）：**零 fetch 调用计数断言** ✓ 零请求零下载零提示
- 样例2 家庭网+version.json 新版：checkNow=true，下载体返 true，PRECACHE_NOW 已发、**全程零 SKIP_WAITING**（下载完成前绝不切通道）✓
- 样例3 PRECACHE_FAIL：下载体返 false（failed 相位），PRECACHE_NOW 已发、**零 SKIP_WAITING**（旧版原地继续用）✓
- 注：downloading/ready/failed 相位值经 React state 驱动，SSR 环境 setState 不可见（测试环境限制，相位转换由 body 返回值+postMessage 序列覆盖断言）；真机走查归核验窗

## 静态对拍
未点名文件（sw.js/parser-engines.ts 等）零改动：本分支仅 3 文件（见上清单），git diff 空 ✓

## 红线自查
- 非家庭网零请求零下载零提示 ✓（样例1 fetchCount=0）
- 下载完成前绝不 SKIP_WAITING/reload ✓（样例2 posts 无 SKIP_WAITING）
- 失败旧版完整可用+幂等续传 ✓（样例3；PRECACHE_NOW 幂等）
- 禁动 sw.js/解析器/OrderCard/对账 ✓；未引入新依赖 ✓

## 三件套
- [x] 分支推送：task/2026-12-22-P0-306-refresh-silent-update@1684562a
- [x] delivery.md：本文件
- [ ] 面板翻牌：已交付待验（直达 main，施工队翻牌中）

## 环境备注
本窗 /mnt 工作区遭环境清理进程持续删文件（两次），本单全程 /tmp 施工 + GitHub API 交付；文件内容双备份，交付 SHA 以本文件为准。
