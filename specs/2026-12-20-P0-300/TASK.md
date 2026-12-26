# P0-300 仅 WiFi 下更新（蜂窝网纯本地）· 任务书
# 监理签发 2026-12-20 ｜ 基线 main@1cd3ff79

施工队接单后第一步：依次读取 .monkeycode/MEMORY.md、.monkeycode/RULES.md、.monkeycode/PLAYBOOK.md（三读，缺一不动手），并读本窗口交接纪律（施工窗读「施工队固定动作清单」节），接单第一时间面板行改「施工中」（直达 main），再读本书施工。环境上下文以 .monkeycode/CONTEXT.md 为准。

一、需求（甲方 12-20 09:47 真机：骨架屏久挂打不开 + 甲方令）
1. **仅 WiFi 下才更新**：蜂窝网络下不查更新、不下载新版本，直接用本地已缓存版本（秒开）；WiFi 下恢复每日一查+更新下载。
2. **每天最多更新一次**：沿用 CHECK_DATE_KEY 每日限频。
3. 路由器后台下载方案甲方已询，监理评估**不建议做**（见三-4 理由），本单只做软件层 WiFi 门。

二、实现要求
1. 网络类型判定：优先 `navigator.connection.type === 'wifi'`（Chrome Android 支持）；type 不可用时用 `effectiveType`（4g/3g 视为蜂窝，不更新；未知默认允许更新，防误伤）。封装 isWifiNow() 纯函数（唯一出口）。
2. 门控点（全部走 isWifiNow）：
   a. useVersionCheck.checkVersion 入口——非 WiFi 直接 return（不 fetch version.json）；
   b. 「立即更新」按钮——非 WiFi 点击提示「请连接 WiFi 后更新」（复用现有横幅/弹窗组件）；
   c. SW registration.update() 调用点同门控。
3. 非 WiFi 下的体验：应用照常秒开（纯本地缓存+本地数据），只是版本停留在旧的，直到某次连 WiFi 才静默更新。
4. **监理技术结论（写进交付文书备注）**：路由器后台预下载不建议——PWA 域绑死 GitHub Pages，镜像源=换应用（重装+数据迁移），而 SW 本就「一次下载终身本地」，加 WiFi 门后蜂窝网零下载，路由器方案收益≈0 成本却高。

三、验收标准
1. DevTools 模拟蜂窝（Network throttling + connection override）：打开应用无 version.json 请求、无 SW 更新动作；功能全可用。
2. 切 WiFi（模拟）：每日一次限频正常，更新链路全通。
3. type 缺失环境（桌面/未知）：行为=允许更新（不误伤）。
4. build 三连过。

四、交付要求
1. 分支：task/2026-12-20-P0-300-wifi-only-update。
2. 单轮交付：编码→build 三连→推送→回拉→面板行改「已交付待验」+东西在哪（翻牌直达 main）。
3. 文书：specs/2026-12-20-P0-300/delivery.md。
4. 施工队只交付，部署归核验窗：待甲方口令「启动核验/合并/部署 P0-300」。

监理窗口 · 签发完毕
