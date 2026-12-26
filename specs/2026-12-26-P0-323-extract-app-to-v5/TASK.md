《施工队 · 任务书 P0-323》

【首令】本窗上岗首单：①逐字读 MEMORY.md ②读 RULES.md ③读 PLAYBOOK.md ④读 .monkeycode/WINDOW-SYNC.md 顶部当前任务面板找到本行 ⑤读本 TASK.md。纪律：禁凭记忆施工；动仓前查实况；发书与图增补同仓一次提交；网络三级自证首单必做。

【仓库】github.com/1535666021/chongdianzhuang-v3（main）。访问姿势：GitHub Contents API + 令牌（env 注入，禁明文回显）。
【前置条件（已就绪·监理 12-26 06:58 建仓）】v5 空仓已由监理建成：github.com/1535666021/chongdianzhuang-v5（public，与 v3 同 owner）；v3 同一令牌对 v5 有写权，施工队直接用现有 env 令牌访问 v5。

一、需求（甲方 12-26 06:52 令）
APP（APK）整线撤出 v3，V5 独立仓专装 APP 壳与打包；v3 只留纯网页版。杜绝 APP 施工污染 v3 主代码。

二、根因
P0-319 将 android/ 壳与 capacitor 配置落进 v3 仓，APP 与 PWA 同仓，任何 APP 施工都动 v3 main，污染面不可控。

三、修复件
件1（v3 撤壳，一次性）：删除 android/ 目录、capacitor.config.ts、capacitor.config.json、package.json 中 capacitor 依赖及相关 scripts、.gitignore 中壳相关条目适配；__APP_SHELL__ 编译开关**保留在 v3 src**（PWA 零字节变化承诺不破，APP 构建由 v5 传 define）。撤壳后 v3 npm run build 与 PWA 行为零变化。
件2（v5 建仓）：v5 仓只放壳：android/、capacitor.config（appId 不变）、打包脚本（GitHub Actions：拉 v3 main → npm ci && npm run build:app（注入 __APP_SHELL__=true）→ npx cap sync → 出 APK 挂 Release）。
件3（产物与密钥）：keystore 禁入任何一仓（红线），走 Release 私密附件；调试 APK 甲方可直接网页版下载，正式 APK 挂 v5 Release。

四、红线
①v5 禁拷 v3 任何业务源码（src/ 整树禁入 v5），业务 bug 永远在 v3 修；②计算逻辑唯一入口 orderCalc 铁律不变；③v3 撤壳提交与 v5 初仓提交各自独立可回滚；④禁动 v3 src 任何业务代码（__APP_SHELL__ 相关行除外，本次不动）；⑤施工期增补=同一动作刷新面板行内文本。

五、交付三件套+验收
v3：分支 task/2026-12-26-P0-323-extract-app-shell，delivery.md（撤壳清单+构建验证）；v5：初仓提交+workflow 文件+首版调试 APK Release。
验收：v3 撤壳后 npm run build 零报错、gh-pages 部署后 PWA 打开正常；v5 workflow 一键出 APK；APK 飞行模式冷启进首页（壳不注册 SW）。

监理窗口 · 签发完毕