# P0-301-R2（补3b）先下完再刷新切换语义 · delivery

施工队窗口 交付 2026-12-21 ｜ 依据：P0-301 任务书补3b 增补（甲方 22:50 确认，监理落仓 a276d06；已销号单再增补按 R 单惯例补流程）｜ 分支 task/2026-12-21-P0-301-R2-resume-reload

## 更新说明
新版本全部资源下载完成后提示「更新完成，请刷新」，不等确认框——刷新页面=立即切新版秒开；下载期间旧版照常用，中途刷新=旧版+续传（PRECACHE_NOW 幂等续下，不重头下，不半新半旧）。

## 载荷（恰 2 文件）
1. useVersionCheck.ts：handleUpdate 尾段改造——PRECACHE_DONE 后不再 confirm，toast「更新完成，请刷新」+ 立即双通道 SKIP_WAITING + return（不自动 reload，用户刷新即切）。
2. releaseNotes.ts：头插 R2 说明。

## 验收实证
- build 三连过；dist（minify 后）待核验复验时可再对。
- 语义对拍（源码实证）：下载期间刷新=旧版（skipWaiting 未发前）；DONE 后 skipWaiting 已发，刷新时新 SW activate+新 CACHE_NAME 全量→切新版秒开；FAIL 路径（资源未完成）toast「资源下载未完成（网络差），请重试」中止，重试幂等续传。

## 双断言
- 载荷恰 2 文件；isAllowedNetwork/SW install 空/PRECACHE 消息链零触碰（仅尾段 confirm 语义调整）。
- sha256（推送前本地）：3046eccf0ad951852229c3f0472897cf142bfa8668c24dd4b5ee45e026f492e7

施工队窗口 · 交付完毕
