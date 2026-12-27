# 《施工队 · 任务书》P0-335 APP壳内换版跨线书（点版本号=唯一更新入口·APP端补链）

> 首令：施工先读 .monkeycode/MEMORY.md + RULES.md + PLAYBOOK.md + WINDOW-SYNC.md 面板全行 + 本 TASK.md 及 window-handshake 交接纪律，读完再动手，禁省略。
> 仓库（双仓一书）：v3=github.com/1535666021/chongdianzhuang-v3；v5壳仓=github.com/1535666021/chongdianzhuang-v5（均 Contents API，Bearer 令牌由甲方注入，禁明文落任何文件；接单队必须两仓都有写权）
> 基线：v3 main=ad31648c13ac548d82d6f2e040cabb2b732fa3d8；v5 main=00c640fd05ff9a477d7b75e79ecb1e390c869d19（发书时点实测）
> 单号确认：P0-335

## 需求源（甲方令链）
- P0-334 网页端 ✅销号@12-27 08:00（3f1951abe449）；APP 端壳内就地换版缺件→核验队 return-R1 打回分流本单。甲方 12-27 08:36「落」令确认发书。监理钉：双仓一书；核验=V5 专线核验窗（壳域，RULES⑦）；自由接单自标、接单队须两仓写权。

## 一句话
APP（Capacitor 壳）内补齐「点版本号=唯一更新入口」：设置页「关于」现成版本号行可点 → 查新（3 秒超时，带 cache-buster）→ 无新 toast「已是最新」/ 有新版本号行内进度 → 下完再点一次确认 → 壳内就地换版重载进新版；杀进程续态保留。

## 交互（与 P0-334 网页端三默认完全同口径，禁改）
1. 版本号位置=设置页「关于」内现成行，就地可点，禁新增行/禁移位/样式零变化
2. 蜂窝网点即下，不加网门（用户主动=授权）
3. 下完再点一次确认才换版（防误触）
4. 下载中杀 App → 续态保留，重进接着下或提示确认（状态落本机持久层）

## 载荷边界（双仓分工，越界=打回）
- v3 仓 src（__APP_SHELL__ 编译时门控域）：APP 端手动链状态机 + 设置页版本号行点按接线；**P0-334 网页版链（3f1951a）零回退**，禁动其已销号代码路径
- v5 壳仓：capacitor scheme 调整（WebView 内 SW 可用=https localhost 或等价方案，按 REQUIREMENT 技术边界）；壳内下载/缓存/换版编排；壳工程禁入业务源码（v5 仅壳铁律）
- 分支：两仓同名 task/2026-12-27-P0-335-app-shell-swap，各仓自建禁直推 main
- 打回 R1 缺件=本单验收核心：壳内就地换版链路必须真机实证，书面自证不算

## 红线
- 壳内零请求：除「点版本号」触发的检查/下载外，壳运行时零网络请求（交付附抓包或日志实证）
- 禁开第二更新通道（任何自动检查/自动下载/推送入口=违规）；下载完成不点确认绝不放行，杀进程重进不自动换版（壳层可控项必须做实）
- 包内 version.json 三体一致（v3 main SHA==壳内 version==Release 说明，防 run15 式挂错 SHA：vite GITHUB_SHA 优先坑）
- 正式包走 v5 CI（run 号+Release 指针回 delivery）；keystore 禁入仓；真实订单数据禁入仓禁入文书
- 双 ASSERT：载荷==本书分工；双仓 build 绿

## 回归要求（核验口径）
- 真机六场景×点版本号全链：冷开/热开/飞行/蜂窝/WiFi/杀进程重进 ×（无新 toast/有新版全链/下载中断续传/确认换版/误触防护/换版后本机数据完好）
- WebView 内 SW 实证：下载完成→SW 原子换版→杀进程重进续态（REQUIREMENT 技术边界点名项）
- 壳内零请求实证（飞行模式冷开+蜂窝静置）
- v3：npm run build 三连绿（tsc0/前置后置 BUILD CHECK/invariants）；v5：CI 出 debug 包+正式包
- 更新说明一行追加 src/constants/releaseNotes.ts 头部（v3）

## 交付三件套（双仓）
v3：分支 push + specs/2026-12-27-P0-335-app-shell-swap/delivery.md（含自查实证清单+v5 仓指针）；v5：壳仓分支 push（delivery 可并入 v3 同目录文件列指针）；面板翻牌「已交付@SHA 待验」直达 main（本行）。核验=V5 专线核验窗，启动口令归甲方。
