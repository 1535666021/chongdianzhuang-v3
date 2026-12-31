# 《施工队 · 任务书》P0-344 壳内直装（APP 内下载+系统安装器，告别浏览器跳转）

施工队接单后第一步：依次读取 .monkeycode/MEMORY.md、.monkeycode/RULES.md、.monkeycode/PLAYBOOK.md、.monkeycode/WINDOW-SYNC.md 面板全行+本 TASK.md 全文（四读缺一不动手）。

- 仓库（双仓同单）：v3=github.com/1535666021/chongdianzhuang-v3（业务+入口）；v5=github.com/1535666021/chongdianzhuang-v5（安卓壳/插件本体）
- 访问姿势：GitHub Contents API，令牌=甲方签发 PAT（mask：ghp_…iFxc，向甲方索取）
- 基线：v3 main@cc959e8d57、v5 main@a11be2ce93（开工前各自 GET ref 复核）
- 分支：v3=task/2027-01-01-P0-344-shell-direct-install；v5=同名

## 需求（甲方 2027-01-01 06:43 令「都做」之第一项）

点版本号发现新版 → 点下载 → **APP 自己后台下载 APK → 下完弹系统安装器** → 用户点"安装"覆盖装。全程不跳浏览器。浏览器跳转降级为兜底（网页版/无桥旧壳）。

## 施工前必读实证

1. v3 桥契约：src/shared/shell/updaterBridge.ts（全文读）——ShellUpdaterBridge 现有 check/download/apply 三方法+getShellUpdaterBridge() 三方法齐全才认桥的探测。v5 壳注入 window.__CDZ_SHELL__（注入点在 v5 MainActivity，查 P0-335 记录/specs/2026-12-26-P0-326-v5-rebuild/）。
2. v5 java 侧实况：android/app/src/main/java/com/cdz/order/ 现仅 MainActivity.java（壳瘦身 P0-341 后插件类已拆），**本单需新建插件类**。
3. v3 ready 分支现状：src/shared/hooks/useVersionCheck.ts handleVersionRowClick ready 分支=a 标签 window.open(latest.github)（P0-342 后 GitHub 优先）。
4. 甲方手机环境=MIUI（Android 13+），安装器/权限行为按 MIUI 实测口径写 delivery。

## 实现要求

### v5 侧（插件本体）
A. 新建 `android/app/src/main/java/com/cdz/order/CdzInstallBridge.java`（Capacitor 插件，@CapacitorPlugin(name="CdzInstallBridge")）：
   - 方法 `downloadAndInstall(JSObject {url})`：
     1) 校验 url 白名单（仅允许 github.com/1535666021 与 cdn.jsdelivr.net 域，防万能下载器）；
     2) DownloadManager 或 OkHttp 下载 APK 到 `getExternalFilesDir(DOWNLOADS)`（Scoped Storage 免权限），文件名 cdz-update.apk，通知栏进度可选（默认静默+log）；
     3) 下载完成校验：文件存在+size>1MB+MIME 嗅探 PK（zip 头）→ 失败回 JS 错；
     4) `canRequestPackageInstalls()` false → resolve 前回调 JS 提示事件（引导用户开「允许来自此来源」），同时发 Intent ACTION_MANAGE_UNKNOWN_APP_SOURCES 跳设置；true → FileProvider.getUriForFile + Intent(ACTION_VIEW, application/vnd.android.package-archive) + FLAG_GRANT_READ_URI_PERMISSION → startActivity 弹系统安装器；
     5) resolve {started:true}；JS 侧监听安装完成不可知（系统接管），UI 提示「下完会弹安装，点安装即可（数据不丢）」。
B. AndroidManifest.xml：加 `<uses-permission android:name="android.permission.REQUEST_INSTALL_PACKAGES"/>`；provider 声明（androidx.core.content.FileProvider，authorities=com.cdz.order.fileprovider，meta-data 指向 @xml/file_paths）。
C. 新建 res/xml/file_paths.xml：files-path name="updates" path="Download/"。
D. MainActivity 注入 `window.__CDZ_SHELL__.installApk = (url) => bridge 调插件`（注入点查 P0-335 同款；installApk 为**可选第四方法**，getShellUpdaterBridge 探测改为「三方法齐全即可，installApk 有则加分」——禁把探测改成四方法必填，否则旧壳全失效）。
E. build.gradle 无需新依赖（DownloadManager/FileProvider 全系统 API）。

### v3 侧（入口接线）
F. updaterBridge.ts：ShellUpdaterBridge 加可选 `installApk?: (url: string) => Promise<boolean>`；getShellUpdaterBridge 探测逻辑不变（三方法即可），注释注明 installApk 存在=壳支持直装。
G. useVersionCheck.ts handleVersionRowClick ready 分支：`const bridge = getShellUpdaterBridge(); if (bridge?.installApk) { toast('正在后台下载新版，下完会弹安装界面'); bridge.installApk(url).catch(()=>window.open 兜底) ; return true }`——installApk 失败/异常**必须回落现有 a 标签 window.open 兜底**，绝不允许失败即死。
H. toast 文案：「新版下载中，完成后会弹出安装界面，点安装即可（数据不丢）」；失败兜底 toast「直装失败，已为你打开下载页」。
I. releaseNotes.ts 头部+1 条。

## 验收标准（脱敏，无真实客户数据）

1. v5：插件类/权限/provider/file_paths 四件齐；白名单外 URL 被拒；v5 仓 build 绿（gradle assembleDebug 可跑）。
2. v3：假 URL 经 mock 桥验证：有 installApk 走桥（不执行 window.open）；无 installApk 走 window.open 且行为与现状逐点一致；installApk reject 时兜底 window.open 被执行（断言）。
3. npm run build 绿（v3）+ tsc 0 错；更新检查链（三源轮询）/签名相关/SwapWebViewClient 短路**零触碰**。
4. 双仓各交 delivery（v3 delivery 落 specs/2027-01-01-P0-344-shell-direct-install/；v5 delivery 落 v5 仓同路径 specs/2027-01-01-P0-344-shell-direct-install/delivery.md）。
5. 真机验收归甲方：装带本功能的包后，点版本号→下载→MIUI 弹安装→覆盖装→数据在。

## 红线

- **热更链永不复活**：本单只许「整 APK 下载+系统安装器」，禁止任何资源覆盖/shouldInterceptRequest 换资源/HTML 注入式更新。
- 签名/keystore/版本检查三源/失败诚实化逻辑零改动。
- 禁明文令牌/密钥入仓；禁 force push main；部署归核验窗。

监理窗口 · 签发完毕@01-01 06:47