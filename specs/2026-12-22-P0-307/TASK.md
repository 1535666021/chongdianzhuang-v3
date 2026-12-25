# P0-307 SW 缓存原子换版（根治"新 HTML 配缺包卡启动页"）

> 监理签发@12-22 19:28 ｜ 基线 main@e808d740（开工前再拉确认）
> 分支：task/2026-12-22-P0-307-atomic-swap
> 事故实证（12-22 19:18 真机卡"正在启动"）：19:19:33 核验窗合并部署 P0-305（77606da，新 JS 哈希 index-CcK2Kaes.js）；设备 SW 导航后台比对 ETag 变化→cache.put 新 index.html（sw.js L87-88）但新 bundle 未下载；用户刷新→HTML 缓存秒回→bundle 无缓存+网络 3s 超时→504→React 永不挂载→卡死。version.json 对拍（live=77606da vs 设备=b1fdba7）+部署 run 时间线已坐实。

## 一、目标（唯一准绳）
SW 导航后台比对发现线上 HTML 变化时，**禁止单独换 HTML**——必须先把新 HTML 引用的全部配套资源下载完、全部进缓存，**全部成功后才允许 put 新 HTML 并通知**；任何一步失败=整体放弃，缓存维持旧版原样（旧版继续正常用）。缓存永远自洽：全新或全旧，永不混搭。

## 二、要动的文件（实证锚点，均已点开实签核对）
仅 public/sw.js：
- L73-90 导航分支：cached 命中后的后台 checkUpdate 逻辑。改动点=L87-90（newTag 不一致 → cache.put html + postMessage NEW_VERSION）：在 put HTML **之前**插入"配套资源原子下载"阶段。
- 实现要求：
  1. 从新版 res 克隆读出 HTML 文本，正则解析其中引用的同源资源（/assets/*、manifest、图标、CSS）；
  2. 逐个 fetchWithTimeout 下载并 cache.put（超时单资源放宽至 10s——bundle 大，弱网 3s 不够；整体可设 60s 上限）；
  3. 全部成功 → put 新 HTML → postMessage NEW_VERSION（L90 语义不变）；
  4. 任一失败/超时 → 什么都不 put，旧 HTML 原样，后台静默（catch 静默原则不变）。
- 静态 SWR 分支（L108-118）、install 最小兜底（L31-41）、activate 留二删旧（L43-53）、PRECACHE_NOW（L54-61）：**零改动**。
- 与 P0-306（并行施工，文件零重叠）的下载路径可能并发 put 同 CACHE_NAME——均为幂等写同内容，无害，不需互斥。

## 三、验收标准
1. node 环境 stub 单测：模拟 caches/fetch——①HTML 变化+全部资源下载成功→HTML 被换+NEW_VERSION 发出；②任一资源 504/超时→HTML 不被换+无 NEW_VERSION（缓存仍旧版）；③导航命中即返的用户体验不变（首屏仍秒开）。
2. build 三连 0 错；禁新依赖。
3. 静态对拍：sw.js 仅 L87-90 区域及新增下载函数有 diff，其余行逐字不变；src/ 下任何文件 diff 为空。

## 四、红线
- 导航"缓存命中即返"绝不等待下载（下载全部后台，event.waitUntil 承载）。
- install 最小兜底集、不 skipWaiting、version.json/sw.js 不拦截：零改动。
- 下载失败绝不 put 半个新 HTML（原子性=本单灵魂）。
- 禁动其他模块；补桩、米数不在范围（甲方令）。

## 五、交付要求
分支 task/2026-12-22-P0-307-atomic-swap；单轮交付：编码→build 三连→推分支→delivery.md（specs/2026-12-22-P0-307/delivery.md，含 stub 测试证据+三连日志）→面板行改「已交付待验@时点」并填「东西在哪」（分支@SHA+delivery 路径，翻牌直达 main）。干完即交付，不等「继续」。

## 六、部署归属
部署归核验窗；施工队只编码/验证/Build/delivery，禁碰 workflow/token/线上配置。核验窗启动权归甲方，无口令不得启动。

监理窗口 · 签发完毕
