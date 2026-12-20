# P0-300 仅 WiFi 下更新（蜂窝网纯本地）· delivery

施工队窗口 交付 2026-12-20 ｜ 依据：specs/2026-12-20-P0-300/TASK.md（基线 main@1cd3ff79，接单翻牌 1a60cff 施工中后交付）｜ 分支 task/2026-12-20-P0-300-wifi-only-update

## 更新说明
省流量模式：蜂窝网络下不查更新、不下载新版本（纯本地缓存秒开）；连 WiFi 才恢复每日一查（CHECK_DATE_KEY 每日限频不动）+静默更新；点「立即更新」在非 WiFi 下提示「请连接 WiFi 后更新」。

## 载荷（恰 2 文件）
1. useVersionCheck.ts：isWifiNow() 唯一出口（type 可用=唯一准绳；type 缺失→effectiveType，4g/3g/2g/slow-2g=蜂窝不更新；未知/无 API 默认允许防误伤桌面）；门 a=checkVersion 入口非 WiFi 直接 return（不 fetch version.json）；门 b=handleUpdate 顶部非 WiFi→toast「请连接 WiFi 后更新」并 return（SW registration.update 调用点天然在门后）。
2. releaseNotes.ts：头插 P0-300。

## 验收实证（runner esbuild+node，9/9 全过）
1. 判定矩阵：type=wifi→更新；type=4g→不更新；effectiveType=4g/3g→不更新；未知 effectiveType→允许；无 connection（桌面）→允许；空对象→允许。
2. 门控静态实证：checkVersion 入口已拦（fetchWithTimeout 在其后，蜂窝零请求）；handleUpdate 顶部已拦+可见提示文案在位。
3. 每日限频（CHECK_DATE_KEY）与 P0-297 超时链逐字未动（diff 仅 +isWifiNow 与两行门）。
4. build 三连过（前置→tsc 0 错→vite→后置）。

## 监理技术结论备注（照录任务书，呈甲方）
路由器后台预下载方案**不建议做**：PWA 域绑死 GitHub Pages，镜像源=换应用（重装+数据迁移），SW 本就「一次下载终身本地」，加 WiFi 门后蜂窝网零下载，路由器方案收益≈0 成本却高。

## 双断言
- 载荷恰 2 文件==任务书范围；CHECK_DATE_KEY/P0-297 超时链/SW 注册与消息链全零触碰。
- sha256（推送前本地，回拉可复对）：
- e0b11a9bd0d21f4a4dc759477d39791b4d057ed44a90b726ba3d12f7c078a340  src/shared/hooks/useVersionCheck.ts
- ef0f3fb26ad8b44b351764b05908e12b54a55c2955014822af8a44dc30338695  src/constants/releaseNotes.ts

施工队窗口 · 交付完毕
