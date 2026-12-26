# P0-303 · SW install 最小兜底缓存（P0-301 回归修正）

## 背景（2026-12-21 23:37 真机事故）
甲方真机：WiFi/5G 图标正常，App 卡「当前网络不可用，请稍后重试」死页。
代码实证链（public/sw.js）：
- L69-94 导航缓存优先；未命中→网络 3s 超时→offlineFallback 死页；
- L24-29 install 被 P0-301 改为 `Promise.resolve()`，**零预缓存**——PRECACHE_NOW 只在手动更新流程触发；
- 手动更新未跑完/未跑过 ⇒ caches 无 index.html ⇒ 弱网 3s 超时 ⇒ 死页（本地数据也进不去）。

## 干什么
1. install 恢复**最小兜底集** addAll：./index.html、./manifest.json、./icon-192.png、./icon-512.png（数百 KB，含在 STATIC_ASSETS 常量里已有）；
2. 语义边界：**只兜底"能开门"，不预下载任何页面 JS/CSS chunk**——全套资源仍走 P0-301 手动/WiFi 门禁更新（四层门、禁自动预下载全保留）；
3. 兜底集 addAll 失败（弱网 install）不阻塞：catch 静默，等下次 SW install/手动更新再补——绝不因兜底失败让 SW install 失败；
4. 完成等效离线目标：更新后**首次打开**（哪怕零网络）至少能进应用壳+读本地数据，而不是死页；
5. 红线：不动 P0-301 的手动更新链/四层门；不动导航缓存优先策略（L65-97）；不动离线页文案。

## 验收
- 单元/构建：build 三连（typecheck/lint/build）通过；
- 对拍：install 事件含兜底集 addAll+catch；非兜底资源无 install 期下载；
- 脱敏场景：全新设备断网首访→应用壳可开（本地数据可读），非"网络不可用"死页。

## 基线
main @ 32007993e5
分支：task/2026-12-21-P0-303-sw-min-precache

## 交付（三件套缺一=未交付）
分支推送 + specs/2026-12-21-P0-303/delivery.md + 面板行「已交付待验@时间戳」（直达 main 翻牌）。

## 记录
- 2026-12-21 监理签发（真机死页事故驱动，P0-301 回归修正）。
