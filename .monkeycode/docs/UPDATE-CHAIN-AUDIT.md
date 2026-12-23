# 更新链全维审计与修复规划（UPDATE-CHAIN-AUDIT · 监理立 2026-12-24 · 随时调用版）

> 用途：12-24 凌晨真机事故的全维审计底稿 + P0-309 修复规划的权威版本。答任何更新链/缓存/SW 问题先查本档；与 WINDOW-SYNC 面板共同构成在途真相。
> 数据基准：main@6d9719b086 + 线上 74164d2 实拉 + 92 组合状态机推演 + 国内外约 15 组检索 + MDN 规范 11 条逐字对照。

## 1. 事故与根因（已闭合结论）
- 现象：12-24 05:21 真机卡「正在启动」骨架屏（复发，12-22 307-R1 后第二次）。
- 机制链（行号=main 源）：新 SW 激活后新缓存只有 install 最小兜底集（sw.js:91-107，壳不含 JS）→ 首开导航缓存优先服务壳 HTML（:162-172）→ 浏览器请求 JS 未命中 → 307-R1 join 等待（:213-221）→ 假 WiFi 黑洞 90s 失败 → 504（:125）→ 骨架屏永驻，每刷重复。
- 92 组合状态机走查：仅 2 个事故组合（S_new+C_shell+N_fake/N_cell），P0-309 修复后全部闭合。

## 2. P0-309 修复清单（12 条终版，核验队按此逐项验）
1. 导航完整性校验+旧版缓存回退（主修复）；
2. 完整性遍历顺序=当前 CACHE_NAME 优先（版本名=SHA 字符串序无时间语义）；
3. activate 旧缓存保留 -2→-3；
4. 导航未命中兜底路径同过完整性校验（凡服务 HTML 必须完整版）；
5. 下载链兜底 catch：startSilentDownload 包 try/catch 走 failed 路径 + backupLocalData 的 sessionStorage.setItem 包 try/catch（5MB 上限死锁）；
6. persist() + persisted() 预检（防 Android 磁盘压力 LRU 清订单数据）；
7. updateViaCache:'none'（GitHub Pages 配不了 no-cache 头的对策）；
8. install 兜底集 addAll→手动逐条 cache:'reload'（防 HTTP 旧缓存污染 precache）；
9. sw.js:162/205 全局 caches.match → 显式 caches.open(CACHE_NAME)（规范 keys() 顺序未定义的跨浏览器隐蔽 bug）；
10. persist() 拒绝时降级 toast（每会话一次+防重标记）；
（编号以 specs/2026-12-24-P0-309-sw-fallback/TASK.md 最新版为准；增补轨迹：增补一~五落仓可查）

## 3. 规范对照台账（11 条全绿，零遗留）
- #1 keys() 顺序依赖 → 增补四修；#5 persist 未申请 → 增补二/四修；#2/#3/#4/#6/#7/#8/#9/#10/#11 逐字符合或不成立（详见监理报告与甲方台账）。
- 验证过"不是问题"：addAll 原子性（安装失败语义被 catch 设计+309 回退兜住）、put 中断不半残、StrictMode 仅开发模式、多标签换版竞争、磁盘驱逐由完整性校验兜住。
- 绕开的著名坑：workbox navigateFallback 未 precache URL 坑、无 revision precache 不更新坑。

## 4. 手机侧建议（非代码，已告知甲方）
开发者选项「移动数据始终活跃」；Private DNS 改自动；救场=真网络刷新一次补齐资源（⚠️ 禁清站点数据，订单会丢）。

## 5. 平台限制（不可修，备案）
GitHub Pages 无自定义响应头；SW CSP 头不可配；iOS 未装主屏 7 天清存储（装主屏豁免，iOS PWA 与 Safari 数据隔离）。

## 6. 残余风险（概率≈0，不修）
连续 3 版半残激活且历史上从未有完整版 → 回到 504 底线（不崩可刷）。

## 7. 309 销号后清扫清单（甲方令「修好之后重清扫」）
- [ ] WINDOW-SYNC 309 行移归档区（带销号 SHA/部署 run 指针）
- [ ] 本档刷新：补销号 SHA+部署号+真机复验结论
- [ ] IMPACT-MAP「已知口子」行更新（SW 导航比对无门→已修）
- [ ] specs/2026-12-24-P0-309-sw-fallback/ 验收附件归置（甲方规范对照 11 条台账并入）
- [ ] PITFALLS 第八节计分台账按 309 各窗表现记奖惩
