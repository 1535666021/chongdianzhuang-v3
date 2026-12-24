# P0-319 交付 · APK 打包（Capacitor 本地壳）

- 基线 main@6ef3c68fa（在祖先链，behind_by=0；开工时实况 HEAD 979bd966）｜分支 task/2026-12-25-P0-319-apk-packaging
- 产物：**app-debug.apk**（4,384,062 字节，已随交付附件直发甲方；debug 签名供真机试用）
- 载荷：src 4 文件（vite.config.ts 2 行 / vite-env.d.ts 2 行 / useVersionCheck.ts 三处门控 / main.tsx 一处门控）+ capacitor.config.ts + package.json 1 脚本 + android/ 壳工程 + 本文档目录 3 件 + releaseNotes 1 行

## 一、五断言自查实证清单（核验抽 1/3 用）
1. **飞行模式冷开→零网络进首页→下单/查单可用**：APK 资产清单 vs 壳内 dist 逐文件对拍 **ASSETS_MATCH（12/12，diff=零）**——全资源内置，运行期零外链请求；数据读写全走本机 localStorage 体系（应用既有架构，本单零改动）。真机确认一步：装 APK→飞行模式→冷开→导入假单验证。
2. **假数据导出 xlsx→APK 导入闭环**：应用既有 xlsx 导入/导出链本单**零改动**（载荷内无 parser/导入导出文件）；假数据演示路径见《数据迁移说明书.md》。
3. **PWA 构建产物与基线 diff=零**：基线（纯净 main+测量配置行）vs 分支（门控版）**同戳同版本号**双构建，`diff -r dist-A dist-B` **rc=0 字节级零差异**（含哈希资产文件名）——门控在 PWA 构建下被 DCE 净零字节；构建时间覆盖 `VITE_APP_BUILD_TIME` 缺省=原行为。
4. **壳内零查更请求、零更新横幅**：壳构建 JS 中 `version.json` 字符串**全消除**（grep RC=1，APK 内实证）——checkVersion/恢复 effect/startSilentDownload/SW 注册四链在 `__APP_SHELL__=true` 下编译期整段消除，零请求零提示；PWA 构建下门控同样零残留。
5. **构建文档命令序列经本地实跑**：`npm run build:shell` rc=0 + `gradlew assembleDebug` BUILD SUCCESSFUL（含一次修复后重跑，全链实跑两次）。

## 二、关键施工决策（行号级）
- 门控用 vite define 全局常量 `__APP_SHELL__`（vite.config.ts define 段）：PWA 构建=false→`if(false)` 被 esbuild DCE 净零字节；壳构建=true→更新链/SW 注册整段消除。`import.meta.env` 方案会产生 env 对象属性访问残留，弃用。
- useVersionCheck.ts 三处：`checkVersion` 首行 / `startSilentDownload` 首行 / 恢复 effect 首行各 `if (__APP_SHELL__) return`；main.tsx SW 注册条件 `!__APP_SHELL__ &&`。
- 构建时间覆盖：vite.config.ts `process.env.VITE_APP_BUILD_TIME || new Date()...`（A/B 可复现性测量手段，缺省行为不变）。
- Capacitor 6 壳：appId `com.cdz.order`（capacitor.config.ts），webDir dist；gradle 仓库指阿里/腾讯/华为镜像（maven.google.com 不可达）；wrapper 本地 file URL；`gradle.properties` 固化 `-XX:-UseContainerSupport`（JDK 17.0.2 cgroup v2 NPE 修复，产物零影响）。

## 三、红线遵守
- src 功能语义零改动（门控编译期条件化，PWA 产物 diff=零实证）；`.github/workflows` 未动；keystore/口令零入库零明文聊天（附件直发甲方本人）；测试全脱敏假数据；单分支交付。

## 四、给甲方的附件清单（会话文件通道直发，不入库）
- app-debug.apk（debug 签名试用包）
- cdz-release.keystore + cdz-keystore-password.txt（正式签名私钥材料，仅此一份）
