# P0-296 首屏瘦身（主包砍半）· 任务书
# 监理签发 2026-12-17 ｜ 基线 main 当前 HEAD（P0-295 销号后）

施工队接单后第一步：依次读取 .monkeycode/MEMORY.md、.monkeycode/RULES.md、.monkeycode/PLAYBOOK.md（三读，缺一不动手），并读本窗口交接纪律（施工窗读「施工队固定动作清单」节），确认面板自己名下面板行后再编码。环境上下文以 .monkeycode/CONTEXT.md 为准。

一、问题（甲方 12-17 15:50 真机实证：骨架屏久挂，弱网 0.27KB/s）
根因（监理线上实证）：首屏必载 ≈1MB 未压缩——主包 index-*.js=779KB + vendor=160KB + CSS=68KB（curl 线上 content-length 实测）。物理决定：0.27~3KB/s 网络下必等数分钟至数十分钟；SW 缓存命中秒开，未命中（新版本首访/缓存缺失）即硬卡。

二、代码根因（routes/index.tsx 逐行实证）
OrderList/OrderDetail/OrderForm/BatchParser 四个页面**静态 import**（文件第 8-11 行），全量进主包；其余页面已 lazy。xlsx 为独立 chunk（懒加载）不背锅。vendor chunk（react/react-dom/router/zustand，160KB）为合理首屏成本，不动。

三、实现要求
1. routes/index.tsx：四页面改 `lazy(() => import(...))` + Suspense 回退（复用现有 LoadingFallback）；确认无其他静态 import 的页面/重组件漏网（全文件检查）。
2. 主包成分审计：grep 主包 import 图，确认无重复打大包的大依赖（如全量库）；发现即报监理，禁擅自换库。
3. 不动：vendor 划分、xlsx 共享 chunk、SW、骨架屏、P0-294 全部成果、业务逻辑。

四、验收标准
1. dist 主包（index-*.js）体积：现 779KB → 目标 ≤450KB（压缩前）；总首屏 JS+CSS ≤350KB gzip。
2. build 三连过；首屏路由（首页/订单列表）功能回归正常（lazy 加载无白屏断裂）。
3. 懒加载 chunk 在 SW precache 清单内（部署后一次缓存终身本地）。

五、交付要求
1. 分支：task/2026-12-17-P0-296-main-chunk-diet。
2. 单轮交付：编码→build 三连→推送→回拉→面板行改「已交付待验」+东西在哪（翻牌直达 main）。
3. 文书：specs/2026-12-17-P0-296/delivery.md（含体积前后对拍数字）。
4. 施工队只交付，部署归核验窗：待甲方口令「启动核验/合并/部署 P0-296」。

监理窗口 · 签发完毕
