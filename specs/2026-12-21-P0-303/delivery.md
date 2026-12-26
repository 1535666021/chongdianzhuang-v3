# P0-303 SW install 最小兜底缓存 · delivery

施工队窗口 交付 2026-12-21 ｜ 依据：specs/2026-12-21-P0-303/TASK.md（基线 main@2bf74ef 接单翻牌后施工）｜ 分支 task/2026-12-21-P0-303-sw-min-precache

## 更新说明
真机死页修复：应用更新后第一次打开（哪怕零网络）也能进首页读本地数据，不再卡「当前网络不可用」——SW install 恢复应用壳四件最小兜底缓存。

## 背景对拍（任务书实证链）
P0-301 把 install 改为零预缓存，全套资源只在手动更新（PRECACHE_NOW）才 addAll；手动更新未跑完/未跑过 ⇒ caches 无 index.html ⇒ 弱网 3s 超时 ⇒ 死页（本地数据也进不去）。本单只修这一环。

## 载荷（恰 2 文件）
1. public/sw.js install 监听（仅此段，+12/-3）：
   - event.waitUntil(caches.open(CACHE_NAME).then(c => c.addAll(STATIC_ASSETS)).catch(静默))——兜底集=./ ./index.html ./manifest.json ./icon-192.png ./icon-512.png（数百 KB，STATIC_ASSETS 常量同源，零新增常量）；
   - catch 静默：兜底失败（弱网 install）绝不阻塞 install，等下次 install/手动更新再补；
   - 不 skipWaiting 取向不变（P0-301 手动更新链）。
2. src/constants/releaseNotes.ts：头插 P0-303 一条。

## 红线零触碰（diff 实证）
- P0-301 手动更新链：PRECACHE_NOW 全量 addAll（[...new Set([...STATIC_ASSETS, ...PRECACHE_ASSETS])]）+ PRECACHE_DONE/FAIL 回令逐字未动；
- install 期零 chunk 下载：install 段不引用 PRECACHE_ASSETS/WB_MANIFEST（产物对拍 S2）；
- 导航缓存优先策略（L65-97 stale-while-revalidate）/activate 两版本缓存清理/clients.claim/离线页文案全零改动；
- 页面侧四层门（WiFi/手动更新链 useVersionCheck 等）零触碰。

## 验收实证（build 产物 dist/sw.js 对拍，8/8 全过）
- S1 install=open(CACHE_NAME).addAll(兜底常量).catch(静默)——产物最小化后逐字断言 PASS；
- S2 install 段零全量清单引用（无 chunk 预下载）PASS；
- S3 PRECACHE_NOW 全量手动链保留（r+d 并集+DONE/FAIL 回令）PASS；
- S4 导航缓存优先保留 PASS；S5 兜底四件清单在常量 PASS；
- S6 离线页文案不动 PASS；S7 占位符全替换（版本号内联 cdz-v3-cache-2bf74ef）PASS；S8 activate 清理/claim 不动 PASS；
- build 三连过（build-check 前置→tsc --noEmit 0 错→vite build→build-check 后置，rc=0）。

## 脱敏场景对拍
全新设备断网首访：SW install 已缓存应用壳四件 → 导航请求缓存优先命中 ./index.html → 应用壳可开+本地数据可读；非兜底资源（JS/CSS chunk）断网仍 504（现状不变），等 WiFi/手动更新走 P0-301 门补全——符合任务书「只兜底能开门」。

## 自查实证清单（核验抽查用）
1. install 段：public/sw.js L24-35（源码）——兜底 addAll+catch+不 skipWaiting 注释行在位。
2. 手动链：public/sw.js L46-53 PRECACHE_NOW 段逐字与基线一致（git diff main 仅 install 段+releaseNotes 一行）。
3. 导航/activate/离线页：git diff main 显示零改动。
4. 产物级：dist/sw.js 上述 S1-S8 断言脚本输出全 PASS。
5. 回拉对拍：远端分支 FETCH_HEAD==本地 HEAD 4d9ee33，2 文件 sha256 全等（见下）。

## 双断言
- 载荷恰 2 文件==任务书范围；P0-301 手动链/导航缓存优先/离线页文案/activate 全零触碰。
- sha256（推送前本地==远端回拉，已实测 PASS）：
- e93635492153094e9c146ee20dfc7daa7f18f2914af37bc570004b5aea8c2260  public/sw.js
- d00f238573988ef61a1997a1278b027022263609c3ebce4f96a73f2d081a1790  src/constants/releaseNotes.ts

施工队窗口 · 交付完毕
