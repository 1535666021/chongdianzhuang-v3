# P0-307-R1 SW 层自保底（鸡生蛋死锁根治）

> 监理签发@12-22 20:27 ｜ 基线 main@1056c8b3e4（开工前再拉确认）
> 分支：task/2026-12-22-P0-307-R1-sw-selfrescue
> 事故链（核验队交接书 20:20/20:22 实证）：20:17:17 部署 306-R1(5afad0f，HTML/bundle 哈希变)→20:18 甲方家庭网弱网(5-37KB/s)刷新→导航直接拿到新 HTML（缓存无可返旧 HTML）+配套 bundle 未进 SW 缓存→React 永不挂载→306 自动下载触发点=App mount=永不触发=鸡生蛋死锁；唯一自救=浏览器原生硬拉 1.4MB 主包(40-60s)。307 原子路径只管住了"后台比对换版"，没管住"导航直接交付新 HTML 时资源补缺"。

## 一、目标（唯一准绳）
SW 层自保底，不依赖 App 挂载：
1. **资源请求挂起等待**：静态分支处理 JS/CSS 资源请求时，若缓存未命中且"新版本全套下载"进行中（或本次导航服务的 HTML 引用它而缓存缺）→ 不立即 504，挂到进行中的原子下载 Promise 上（join，不重复下载）；下载完成→从缓存服务；90s 仍不成→才 504。
2. **导航后主动补**：任何导航服务（缓存或网络）后，SW 校验所服务 HTML 引用的 /assets/* 是否全在缓存→缺则立刻后台启动全套原子下载（复用 307 的 downloadAssetsAtomically，幂等）。
3. 302/307 已有逻辑零破坏：命中即返、原子性（失败不 put 半个 HTML）、install 兜底、PRECACHE_NOW 手动链全不动。

## 二、要动的文件
仅 public/sw.js：①静态分支（现 L108-118 区域）未命中路径加"下载中→join 等待→缓存服务"分支；②导航分支服务 HTML 后插入资源校验+主动补下载钩子；③模块级维护 inFlightDownload Promise（重复请求 join 同一 Promise）。复用现有 extractPrecacheUrls/downloadAssetsAtomically，禁复制第二份。

## 三、验收
1. stub 四场景：①bundle 请求撞上进行中下载→join→缓存服务（fetch 计数证明无二次下载）②HTML 引用资源缺→导航后主动下载触发 ③下载完成前绝不 put 半个 HTML（307 原子红线保持）④90s 超时→504。
2. build 三连 0 错；禁新依赖；diff 仅 sw.js 指定区域。
3. 静态对拍：306/306-R1 的 PRECACHE_PROGRESS/并行下载段零改动。

## 四、红线
- 命中即返不等待（资源 join 等待仅针对"未命中且下载进行中"）；下载失败旧版可用。
- 307 原子性=继续有效；PRECACHE_DONE 前绝不 SKIP_WAITING。
- 补桩/米数不在范围；禁动 src/。

## 五、交付
单轮交付：编码→build 三连→推分支→delivery.md（specs/2026-12-22-P0-307-R1/delivery.md，stub 证据+三连日志）→面板行改「已交付待验@时点」+东西在哪（翻牌直达 main）。干完即交付。

## 六、部署归属
部署归核验窗；施工队只编码/验证/Build/delivery，禁碰 workflow/token。

监理窗口 · 签发完毕
