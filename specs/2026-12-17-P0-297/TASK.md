# P0-297 更新链路超时兜底 · 任务书
# 监理签发 2026-12-17 ｜ 基线 main 当前 HEAD ｜ 与 P0-296 文件不相交可并行施工

施工队接单后第一步：依次读取 .monkeycode/MEMORY.md、.monkeycode/RULES.md、.monkeycode/PLAYBOOK.md（三读，缺一不动手），并读本窗口交接纪律（施工窗读「施工队固定动作清单」节），确认面板自己名下面板行后再编码。环境上下文以 .monkeycode/CONTEXT.md 为准。

一、问题（甲方 12-17 16:02 机制质问+监理代码实证）
仓库在境外（GitHub Pages），网络常抽风。刷新页面/点更新时链路中有**无超时裸请求**，弱网下无限挂起：
1. useVersionCheck.ts `checkVersion()` 的 `fetch(version.json, {cache:'no-store'})` 无超时——每次打开/回前台触发，弱网挂起约 300s（Chrome 默认）才失败。
2. `handleUpdate()` 的 `await registration.update()` 无超时——点「立即更新」后 SW 更新永远 pending，按钮假死。

二、实现要求（只动 useVersionCheck.ts，超时 helper 参照 public/sw.js P0-294 的 fetchWithTimeout 模式）
1. checkVersion 的 fetch 加 3 秒超时（AbortController，弱网快速失败）；失败/超时=当天不再重试（沿用 CHECK_DATE_KEY 已写或本次补写）。
2. handleUpdate：`registration.update()` 包 5 秒超时——超时或有 waiting worker 则走 SKIP_WAITING+reload 既有链，失败给出可见提示「网络差，更新未完成，请稍后再试」（复用现有弹窗/横幅组件，禁新造 UI 体系）。
3. visibilitychange 触发的检查同样吃 3 秒超时；每日一次的限频逻辑不变。
4. 红线：不动 SW/sw.js（P0-294 成果）、不动版本号/notes 数据结构、不动 __APP_VERSION__ 对拍逻辑、不动 P0-296 相关文件。

三、验收标准
1. 弱网模拟（DevTools offline/节流）：打开页面 3 秒内版本检查必返回失败且不弹错；当日不再重试。
2. 点「立即更新」弱网下 5 秒内有明确提示，不无限 pending。
3. 正常网络下更新链路全通（NEW_VERSION→checkNow→SKIP_WAITING→reload 回归）。
4. build 三连过。

四、交付要求
1. 分支：task/2026-12-17-P0-297-update-timeout。
2. 单轮交付：编码→build 三连→推送→回拉→面板行改「已交付待验」+东西在哪（翻牌直达 main）。
3. 文书：specs/2026-12-17-P0-297/delivery.md。
4. 施工队只交付，部署归核验窗：待甲方口令「启动核验/合并/部署 P0-297」。

监理窗口 · 签发完毕
