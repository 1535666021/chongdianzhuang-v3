# 施工队 · 任务书 P0-318 更新提示与进度条全链修复

> **首令（甲方 12-24 22:09 令）：先读记忆指令，读完再动手。** 本窗为新施工窗——第一步依次读 `.monkeycode/MEMORY.md` → `RULES.md` → `PLAYBOOK.md` → `WINDOW-SYNC.md` 当前任务面板全行 → 本 TASK.md 全文，并读交接纪律（记忆 window-handshake「施工队固定动作清单」节），确认自己名下面板行后再动手；首单先做网络三级自证（细节=WINDOW-SYNC 双窗纪律⑤，仅首次）。P0-317 已销号@22:07（merge c7c1b9c），无并行冲突。
> **仓库地址与访问姿势（新窗零上下文必读，22:12 监理补）**：仓库=github.com/1535666021/chongdianzhuang-v3（main）；访问姿势=GitHub contents API（禁直连 raw——甲方环境直连 GitHub 不稳）；令牌=甲方在任务消息下附「令牌，可重复使用」，注入 env 即用、禁明文回显、用后不留痕；环境上下文（构建/部署/技术栈/目录锁定）统一读 `.monkeycode/CONTEXT.md`，本书不重复。基线=发书时点 main HEAD（实况 9c1c65c86）。

## 一、需求（甲方 12-24 21:49 报障 + 21:53 令：剩余任务一次搞定）
WiFi 下发现更新 → **顶部横幅内嵌进度条实时显示后台下载（X% done/total）** → 下完弹「立即更新」提示。
现状：该功能（P0-306/306-R1 已建）**只生效过一次，之后再也看不到**（甲方实证）。

## 二、根因（两层，已实证定位）
1. **查更去重误杀**（`src/shared/hooks/useVersionCheck.ts:146/153`）：`CHECK_DATE_KEY` 一天一查去重，**查到新版也照样 setItem**（:153 无条件写）→ 首次查到新版→横幅出现→钥匙写下→之后每次重进 App 被 :146 直接 return false → `hasUpdate` 永远 false → 横幅/更新卡再也不渲染。
2. **更新状态全内存**（`:112-117`）：hasUpdate/updateInfo/updatePhase/updateProgress 全 useState → **重进即丢**；下载中重进=进度条消失+相位丢失；ready 后重进=「立即更新」提示永不再现。

## 三、修复三件套
1. **去重钥匙条件化**：hasNewVersion=true 时**不写** CHECK_DATE（或改独立 key），无新版才写——当天重进可复查到新版，提示可再现。
2. **状态持久化**：hasUpdate+updateInfo（版本号+notes）落 localStorage（小体积）；启动时恢复渲染。
3. **SW waiting 探测恢复**：App 启动 `registration.waiting` 存在=有已就绪新版 → 恢复 hasUpdate=true；相位判定=问 SW/对新缓存做完整性快检（ready）或显示"继续下载"（走既有 startSilentDownload 幂等重入）。

## 四、红线
- 禁动 P0-310 门控语义与 P0-317 在修中的 sw.js 改动（若 317 先合并，基于最新 main 变基，禁覆盖其载荷）
- 禁动 P0-306 相位机总语义（idle/downloading/ready/failed 不变，只修持久化与去重）
- 单分支交付；本地 build 通过

## 五、交付三件套 + 验收
- task 分支 push + 分支内 delivery.md + 看板翻牌「已交付待验」
- delivery 必附断言：①同一天内首次查到新版→杀掉 App 重进→横幅仍出现 ②下载中重进→进度条恢复 ③ready 后杀掉重进→「立即更新」卡恢复 ④蜂窝下门不变（零提示零下载）
—— 监理窗口 · 签发完毕
