# P0-306-R1 下载进度条 + 并行下载（真机反馈"非静默等待长"增补）

> 监理签发@12-22 20:08 ｜ 基线 main@b8f9e958（开工前再拉确认）
> 分支：task/2026-12-22-P0-306-R1-progress-parallel
> 来由：核验队交接书 12-22 20:00 留言「306真机反馈（非静默等待长，待监理收编306-R1）」；甲方 20:07 令：「顶部来个进度条吧，下载了多少？然后尽量多线程」。

## 一、行为规格（唯一准绳）
306 静默下载流不变（触发/门/相位机全不动），只改下载执行与展示：
1. **并行下载**：PRECACHE 全套资源由"addAll 黑盒"改为手动 fetch+put——并发上限 6 路并行，单资源 10s 超时、整体 60s 上限（与 P0-307 原子下载同口径）；全部 settle 后：全成功→PRECACHE_DONE；任一失败→PRECACHE_FAIL（失败的 URL 列表随消息带回，重试幂等续传语义不变）。
2. **进度上报**：每完成一个资源，SW postMessage {type:'PRECACHE_PROGRESS', done, total} 给页面；done 单调递增。
3. **顶部进度条**：下载中横幅内嵌细进度条+文字「下载中 X% (done/total)」，随 PRECACHE_PROGRESS 实时刷新；完成→ready 操作卡（306 已交付语义不动）。
4. 失败/重试/非家庭网零动作：306 红线全保留。

## 二、要动的文件
A. public/sw.js——仅 PRECACHE_NOW 分支（install 兜底 addAll 四件/activate/静态SWR/307原子下载函数 零改动）：addAll 替换为并发下载循环+进度消息；DONE/FAIL 消息格式扩展（FAIL 带 failedUrls）。
B. src/shared/hooks/useVersionCheck.ts——runSilentDownloadBody 的 PRECACHE 等待段：除 DONE/FAIL 外新增监听 PRECACHE_PROGRESS→更新 progress {done,total} 状态（phase 机不动）；导出 progress。
C. src/App.tsx——顶部下载中横幅：44px 横幅内加 3px 进度条（宽=done/total%）+文字「下载中 X% (done/total)」；ready/failed 态不变。

## 三、验收
1. stub：①并发 6 路证据（fetch 调用簇）②PROGRESS 序列单调 done:1..total ③全成→DONE+进度 100% ④单资源 504→FAIL+failedUrls ⑤install 兜底/307 原子函数逐字零动。
2. build 三连 0 错；禁新依赖。
3. 静态对拍：除三文件指定区域外 diff 为空（尤其 sw.js 307 原子下载段）。

## 四、红线
- 307 原子换版逻辑零触碰；PRECACHE_DONE 前绝不 SKIP_WAITING/reload。
- 失败旧版可用+重试幂等；非家庭网零请求。
- 补桩/米数不在范围。

## 五、交付
单轮交付：编码→build 三连→推分支→delivery.md（specs/2026-12-22-P0-306-R1/delivery.md，stub 证据+三连日志）→面板行改「已交付待验@时点」+东西在哪（分支@SHA+delivery，翻牌直达 main）。干完即交付，不等「继续」。

## 六、部署归属
部署归核验窗；施工队只编码/验证/Build/delivery，禁碰 workflow/token。核验窗启动权归甲方。

监理窗口 · 签发完毕
