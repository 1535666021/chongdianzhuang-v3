# P0-297 更新链路超时兜底 · delivery

施工队窗口 交付 2026-12-17 ｜ 依据：specs/2026-12-17-P0-297/TASK.md（基线 main 85519baf91）｜ 分支 task/2026-12-17-P0-297-update-timeout

## 更新说明
更新链路超时兜底：版本检查 3 秒超时快速失败（当天不再重试），点「立即更新」5 秒超时给出可见提示，境外仓库弱网不再无限挂起。

## 载荷（恰 2 文件）
1. useVersionCheck.ts：①新增 fetchWithTimeout（AbortController 模式参照 P0-294 sw.js 先例），checkVersion 的 fetch 套 3 秒；catch（含超时）补写 CHECK_DATE_KEY=当天 → 失败当天不再重试；visibilitychange 走的同一 checkVersion 自动吃超时。②handleUpdate 的 registration.update() 用 Promise.race 包 5 秒——超时/失败且无 waiting/installing worker → uiStore.showToast「网络差，更新未完成，请稍后再试」并中止；有 worker 或 update 成功 → SKIP_WAITING+reload 既有链不变。
2. releaseNotes.ts：头插 P0-297。

## 验收实证
1. 弱网 3 秒快速失败：fetchWithTimeout 超时 abort → catch 补写日期键 → 当日 checkVersion 早退；不弹错（无 setHasUpdate）。
2. 立即更新弱网 5 秒提示：Promise.race false 且无 worker → toast.error 可见提示 + return，不无限 pending。
3. 正常链路零改动实证：NEW_VERSION→checkNow→checkVersion(force)→SKIP_WAITING→controllerchange/reload 链逐行未动（仅 update() 外包 race）；版本号/notes/__APP_VERSION__ 对拍逻辑零触碰。
4. build 三连过（前置→tsc 0 错→vite→后置）。

## 双断言
- 载荷恰 2 文件==任务书范围（只动 useVersionCheck.ts 为手术主体）；SW/sw.js/P0-294/P0-296/数据结构全零触碰。
- sha256（推送前本地，回拉可复对）：340205394dead5aaa30d36e5b921255657200784b1b641fe9fbdceabf5144ff7

施工队窗口 · 交付完毕
