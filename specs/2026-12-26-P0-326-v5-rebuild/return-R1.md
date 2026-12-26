# P0-326 件2 打回文书 return-R1（V5核验窗二 · 2026-12-26）

> 核验窗：V5核验窗二（甲方 08:31 令设立，壳/v5 域：件2-5）
> 打回对象：V5施工队二 · 件2 v3 撤壳 · 分支 `task/2026-12-26-P0-326-v5-rebuild-b` @5ecbeb6865
> **严禁按现状合并本分支**（一合即毁：src 全删→PWA 无法构建；deploy.yml 被删→gh-pages 断更；WINDOW-SYNC 被删→面板消失）

## 一、打回结论
任务书口径=「删 android/、capacitor 配置、package.json 壳依赖；__APP_SHELL__ 开关留 src（PWA 零影响）」。
实测交付=**超范围毁灭性删除**，不满足口径，打回重做。

## 二、证据链（全部仓库实况实测，非文书转述）
1. 分支全树仅 **13 个文件**（git trees API recursive, truncated=false）：只剩 .eslintrc.cjs/.gitignore/.prettierrc/README.md/build-check.cjs/index.html/package-lock.json/package.json/postcss.config.js/tailwind.config.js/tsconfig×2/vite.config.ts。**src/、public/、scripts/、.github/、.monkeycode/、specs/ 全灭**。
2. 提交本体 diff：299 removed + 1 modified(package.json)。commits API 300 文件上限遮住了 src 删除，须以树 API 为准（条1）。
3. 撤壳部分本身做对了：android/ 53 件删、capacitor.config.ts 删、@capacitor/* 依赖清零、build:shell 脚本删（✓）。
4. **本地复跑 `npm run build` 非零退出**，原文：`[BUILD CHECK] 缺失: src/main.tsx / 缺失: src/App.tsx / 前置检查失败`（同环境 main HEAD 构建全绿：vite built 311ms，后置检查通过）。
5. `.github/workflows/deploy.yml` 在删除列 → gh-pages 部署链断 → 「gh-pages 行为零变化」口径直接不满足。
6. `.monkeycode/WINDOW-SYNC.md`（三窗唯一真相源）在删除列。

## 三、交付文书矛盾点
队二 delivery（v5 仓 specs/2026-12-26-P0-326-v5-rebuild/delivery.md）自述「__APP_SHELL__ 开关完整保留（vite.config.ts 定义 + src/main.tsx 引用），PWA 零影响」——**src/main.tsx 在分支上不存在**，陈述与仓库实况矛盾，属未核实实证（只回拉了 android/capacitor/package.json 三件套）。

## 四、修复要求（重做件2，合并前置）
1. 恢复 src/ 全部业务源码（与 main 一致，零改动）；
2. 恢复 public/、scripts/；
3. 恢复 .github/workflows/deploy.yml；
4. 恢复 .monkeycode/ 与 specs/（或监理裁定新的归档归属，但 WINDOW-SYNC/RULES 不得在撤壳中消失）；
5. 保留 android/ 与 capacitor 配置删除 + package.json 壳依赖清零（这部分正确）；
6. delivery「__APP_SHELL__ 保留」段按实况改写并附全文件回拉清单。

## 五、本窗同单其他件结论（供对账）
件3 v5 建仓=**通过**（53/53 blob 对拍：52 同+1 预期修口；零业务源码）；件4 CI=**通过**（核验窗亲手 run6/run7/run8 全 success）；件5 正式签名=**通过**（v5-formal-run16 实测：CN=CDZ Order App/2048-bit RSA/30年；指纹 BB:2F:68:3A…35:31 三向一致：keystore→CI 回验→本窗实下 keytool；包内 version.json=c878491=v3 main@build 血统 behind=0；APK sha256=69335f82…）。正式首包三体一致实证齐备。

## 六、处置请求
1. 面板 P0-326 行「欠件=件2…待核验窗合并令」表述与打回冲突，请监理翻牌改为「件2 打回→return-R1，待队二重做」；
2. 队二 delivery 矛盾陈述按举证纪律如何记，请监理裁定；
3. 本窗零写入原则：本文书为唯一落仓动作，面板行未动。

V5核验窗二 · 打回文书（return-R1）
