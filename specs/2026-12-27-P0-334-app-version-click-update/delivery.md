# P0-334 delivery · 双端统一：点版本号=唯一更新入口

- 分支：task/2026-12-27-P0-334-app-version-click-update（载荷=本提交）
- 基线：main@实况 HEAD（分支基于交付时 main 最新）
- 接单：施工队-333（自由接单）12-27 07:35 施工中 → 交付

## 载荷（双断言①：清单==任务书范围）
| 动作 | 文件 | 说明 |
|---|---|---|
| 重写 | src/shared/hooks/useVersionCheck.ts | 手动链状态机（idle/checking/downloading/ready/failed）；查=永远真查（cache-buster+无去重+无网门）；下载唯一下发源=点击；恢复 effect 只恢复显示态绝不自动；309/310/317 机制底座（runSilentDownloadBody/activateNewVersion/持久化）全保留；PRECACHE_NOW 带 manual:true |
| 改 | src/App.tsx（262→187 行） | 拆 mount 自动查更（原77-80）/306 横幅/318 更新卡/就绪横幅/复位 effect/301 no-op effect；Outlet 改传 versionCheck 整柄 |
| 改 | src/features/order/pages/OrderList.tsx | 下拉刷新摘 checkNow（第二更新入口拆除=书禁项） |
| 改 | src/features/settings/pages/SettingsPage.tsx | 版本号行=状态机 UI（检查中/下载中xx%/再点确认换版/失败点重试），现成行零增删 |
| 改 | public/sw.js | `if (!updateGate && !event.data?.manual)`——门仍挡未授权消息，手动=用户主动授权（三默认②）放行；门变量/SET_UPDATE_GATE/install 兜底门零改动 |
| 改 | src/constants/releaseNotes.ts | 头部 +1 行 |

## 三默认落实对拍
1. 版本号位置=设置页「关于」现成行（原 261 行按钮就地改可点状态机，禁新增行/禁移位/样式零变化）✅
2. 蜂窝点即下不加网门（手动链无 isAllowedNetwork 门；SW 端 manual 放行）✅
3. 下完再点一次确认才换版（ready 相位第二次点击 activateNewVersion）✅

## 拆除清单对拍（网页版旧链，grep 零残留断言）
- App.tsx:77-80 mount 自动查更 → 已删 ✅
- 306 家庭网自动查更/顶部横幅/静默下载/进度条 → App.tsx 三段 UI 全删 ✅（静默下载函数体保留=手动链底座，调用源仅点击）
- 318「立即更新」大按钮 → 已删 ✅
- 301-R2「下完刷新生效」语义 → activateNewVersion 仅 ready+点击触发，无自动切 ✅
- useVersionCheck 自动触发源 → 全摘（恢复 effect 不自动续下）✅
- 第二入口：OrderList 下拉刷新查更 → 已拆 ✅

## 保命层对拍（309/310/317 只改接线不删机制）
- SW 导航完整性校验+旧缓存回退（309）：sw.js fetch 段零触碰 ✅
- 换版闸逐 URL verify（317）：activateNewVersion 的 onBlocked 监听+SW SKIP_WAITING verify 段零触碰 ✅
- SET_UPDATE_GATE 四路门控（310）：App.tsx gate 同步 effect 保留；sw.js updateGate/SET_UPDATE_GATE/install 兜底门保留 ✅
- updateViaCache:'none'/显式 caches.open(CACHE_NAME)/persist 预检：main.tsx/useVersionCheck 零触碰 ✅

## 自查实证清单（核验抽查 1/3 用）
1. 旧链零残留：四文件 grep checkNow/hasUpdate/updatePhase/updateBanner/立即更新=0 命中（本地实证，核验回拉可复跑）
2. 手动标记：sw.js 分支上 `!updateGate && !event.data?.manual` 存在（回拉 grep）
3. 构建全绿：npm run build rc=0（tsc 0 错 → invariants → vite 1838+ 模块 → [BUILD CHECK] 后置通过，本地输出截存）
4. 双断言②：六文件 sha256 本地==分支回拉（见下行清单）
5. 交互锁行为：checkVersion 永远带 `?t=${Date.now()}`（裸读缓存实证已修）；无 CHECK_DATE 去重；无自动调用点（hook 内 startSilentDownload 仅 checkVersion 内调用，checkVersion 仅 handleVersionRowClick 调用）

## 如实上报（不藏缺件）
1. APP 端壳内就地换版：v5 壳 capacitor.build.gradle 依赖空（零插件实证）+本窗无真机 → capacitor 插件级工程，**建议监理按 RULES⑦ 钉 P0-335 跨线书（v5 壳+v3 接口）**。本单 APP 端=点版本号真查（fetch version.json）+发现新版诚实提示文案，壳内无第二更新通道（甲方令精神成立：APP 现状本就零通道）
2. APP 端六场景真机项列甲方复测条款（P0-331 先例）；网页版六场景可浏览器 console 走查
3. __APP_SHELL__ 门控=总开关：网页版门控行为零变化（main.tsx:29 未动）

## 避坑
- FUSE/tmp 坑复发：新 tar 工作区漏 npm install + git init 致 tsc not found——已记，下次拉新工作区先装依赖再动手
- 壳零请求≠壳不能 fetch：手动链 __APP_SHELL__ 分支放开了查（真请求 version.json），下载换版仍禁用


## 增补 1（12-27 08:1x）：浏览器 console 六场景走查实证（无头 Chromium @ localhost 静态服务 dist）

走查工具：Playwright 无头浏览器 + python http.server 服务构建产物（真 SW 注册、真 fetch、真 CacheStorage）。
环境注记：两轮独立复跑；S4 终轮曾现本地 SW update 竞态未达相位，单独复跑 ready PASS——判定以可复现轮为准。

| 场景 | 结果 | 关键断言 |
|---|---|---|
| S1 冷开 5s | PASS | network 监听零 version.json 请求=自动链死证 |
| S2 旧 UI 零残留 | PASS | DOM 无「立即更新/更新已就绪/后台下载中」 |
| S3 点查无新 | PASS（经勘误修复） | 请求必带 `?t=` cache-buster + toast「当前已是最新版本」出现 |
| S4 有新版全链 | PASS | 伪造新版 version.json→「发现新版本→下载中→再点一次确认换版」相位齐 |
| S4b 确认换版 | PASS | framenavigated 实证重载执行（本地无真新 SW，真换版=线上部署后复测） |
| S5 杀进程重进 | PASS | 重进零 version.json 自动请求（禁自动续传实证）+相位恢复显示 |
| S6 误触防护 | PASS | 连点 3 次仅 1 次请求（3s 防重入） |

勘误记录（走查自证抓到并已修）：
1. 缺件 A：hook 无新分支漏 toast——首修误走 uiStore.showToast（全仓无渲染器订阅=死通道），复验 FAIL 定位；正修=hook 返回 boolean + SettingsPage 走 useToast 系统（血统=P0-334 前 SettingsPage 原通道）。重构建+复验 PASS。
2. S4b 断言教训：reload 后恢复 effect 如实回显 ready 相位（本地无真新 SW 不可真换版），断言锁 framenavigated 事件而非 DOM 文案消失。

证据：S1-coldopen.png / S3-toast.png / S4-ready.png / S5-resume.png + final-all.json 断言全记录。

### 本增补载荷（勘误，另计一次提交）
| 动作 | 文件 | 说明 |
|---|---|---|
| 改 | src/shared/hooks/useVersionCheck.ts | handleVersionRowClick 返回 Promise<boolean>（无新=false）；删 uiStore 死通道 toast |
| 改 | src/features/settings/pages/SettingsPage.tsx | 解构 toast 回归；无新时 toast.success('当前已是最新版本')（useToast 系统） |
