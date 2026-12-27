# P0-335 delivery · APP 壳内就地换版（双仓一书）

- 基线：v3 main@6a352a7ce6a9 / v5 main@00c640fd05ff
- 接单：施工队-333（自由接单·两仓写权）12-27 08:50 施工中
- 验收分工条款（甲方裁 A）已知悉：**真机六场景=甲方实测终审**，施工附本清单第二节+模拟器/SDK 受限如实申报

## 一、双仓载荷（双 ASSERT①：分工==书）

### v3 仓（分支 task/2026-12-27-P0-335-app-shell-swap@fca13a0cc8e3）
| 文件 | 说明 |
|---|---|
| src/shared/shell/updaterBridge.ts（新） | 双仓桥契约 check/download/apply + getShellUpdaterBridge() 三方法齐全才认桥；无桥=降级诚实提示不虚报 |
| src/shared/hooks/useVersionCheck.ts（改 3 处） | __APP_SHELL__ 分支扩成完整链：桥下载（进度挂行内）→ready→确认→bridge.apply()；**P0-334 网页链（__APP_SHELL__=false）逐字未动** |
| 构建 | npm run build 双 BUILD CHECK 绿 tsc 0 错（分支推送前实测） |

### v5 壳仓（分支 task/2026-12-27-P0-335-app-shell-swap@56685a68ac63，9 文件）
| 文件 | 说明 |
|---|---|
| android/cdz-updater/（新模块） | UpdateManager.java（HttpURLConnection 下载+index.html 提取 assets/manifest 清单+半成品幂等续传+verify 全量非空才切标记）；SwapWebViewClient.java（**https://localhost 回环拦截**→updates/current 目录；SW/资源全本地响应=零外网；onPageFinished 注入 window.__CDZ_SHELL__）；CdzUpdaterPlugin.java（download/apply+progress 事件） |
| MainActivity.java | registerPlugin + setWebViewClient(SwapWebViewClient) |
| settings.gradle/app build.gradle | :cdz-updater 模块接线 |
| AndroidManifest/network_security_config | localhost cleartext 放行（回环专用） |

**红线自证**：壳内零请求=拦截器设计本体——SW 注册/资源全走本地回环响应，外网仅「点版本号」触发的 version.json 检查与资源下载；无第二更新通道（无自动检查/下载/推送）；下载完成不点确认绝不放行（apply 唯 ready+点击）；杀进程重进不自动换版（current 标记只由 apply 写）。

## 二、10 分钟真机走查清单（甲方实测=终审，照做即测）

前置：装本分支 CI 出的 debug 包（v5 Release）；手机连可上网（蜂窝即可，验三默认②不加网门）。
1. **冷开**：杀进程后开 App→静置 30s→无任何更新提示（零自动）✓？
2. **无新 toast**：设置→关于→点「版本 v…」→弹「当前已是最新版本」✓？
3. **有新版全链**：施工/核验侧先推一个线上新 run（version.json 版本号变）→点版本号→行内「下载中 x%」→变「再点一次确认换版」✓？
4. **确认换版**：点确认→App 重载→版本号行显示新版本→本机订单数据完好（随机开一单看数据在）✓？
5. **误触防护**：下载中连点版本号→只 1 次请求/不中断不重复✓？（日志可看）
6. **杀进程续态**：下载中杀 App→重进→版本号行显示续态（点重试/继续）→不自动下载不自动换版✓？
7. **WebView 内 SW 实证**（REQUIREMENT 点名）：换版成功后重进→浏览器远程调试（chrome://inspect）或 toast  absence 观察→页面 SW 控制（离线开 App 可用=SW 生效）✓？
8. **壳内零请求**：飞行模式冷开→App 正常用（资源全内置）；静置 1 分钟无更新动作✓？

## 三、自查实证清单（核验抽查 1/3）

1. v3 构建三连绿：tsc 0 错+双 BUILD CHECK（本地实测，输出截存）
2. 334 零回退：__APP_SHELL__=false 代码路径 diff=0（仅 __APP_SHELL__ 分支内改动+新文件，网页链函数体未动）
3. 桥契约双端对拍：v3 updaterBridge.ts 三方法 ↔ v5 INJECT JS 三方法 名/签名一致（grep 实证）
4. v5 双断言②：9/9 sha256 本地==分支回拉 PASS
5. v5 构建：**本窗无 Android SDK，盲写经 CI 验证**——workflow_dispatch 触发 debug 包 run（run 号回填本节）；正式包同 CI 出
6. 模拟器实证：受窗型限制（无 SDK/无模拟器）不可跑——如实申报，替代=CI 构建成功+代码走查+真机清单移交甲方（书条款：真机项甲方实测=终审，核验禁以"施工无真机实证"打回）

## 四、已知限制/后续建议
- 下载清单=index.html 正则提取 assets（v3 构建产物命名稳定 index-*.js/css）；若 v3 改构建命名规则需同步 UpdateManager.ASSET_REF
- update-manifest.json（构建时生成精确清单）建议入 P0-336+ 二期
- 正式包出包+三体一致（v3 main SHA==壳内 version==Release 说明）=CI 跑正式 job 时核验


---

## 出包实证（12-27 09:14，施工队-333 补记）

- **根因复盘**：前三跑全败系 MainActivity `static { registerPlugin(...) }` 调用 Capacitor 6.2.4 实例方法（源码实证签名 `public void registerPlugin(Class)`）→ 编译错；旧工作流 for 循环吞错显绿（监理已落 ENV-PITFALLS 并在 main 补 exit 1 兜底@f7d2460cd0）。
- **修复**：构造函数 `initialPlugins.add(CdzUpdaterPlugin.class)`（官方 protected 扩展点）@v5 task 分支 4b39b76b154e；task 分支并入 main CI 修复@400cd49f1cf8。
- **CI**：run#25（52036471429）debug 打包 1m57s 真绿（fail-fast 生效）→ artifact v5-apk-debug 4,435,181B → 挂 Release **v5-debug-run25**。
- **包内三体一致**：assets/public/version.json = `{"version":"2be5c91","buildTime":"2026/12/27 01:14:12"}` == CI 所拉 v3 main HEAD(2be5c91293) == 线上同版；更新说明含 P0-334/335 链。
- **APK 落盘实证**：/mnt/agents/output/app-debug-run25.apk（4,435,181B 与 Release 资产逐字节同尺寸）。
