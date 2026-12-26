# P0-306 家庭网刷新自动查更 + 顶部横幅静默下载流

> 监理签发@12-22 19:20 ｜ 基线 main@25fc55c658781055bf63e3c1d55794408e783e0c（开工前再拉确认）
> 分支：task/2026-12-22-P0-306-refresh-silent-update
> 甲方原话令（12-22 19:16-19:17）：「连上xiaoli1和xiaoli,如果刷新有更新的话就提示，然后后台自动静默更新,更新完成提示，我点击一下，立即更新」；「提示都在顶部,立即更新。的话，最好是在中间或者是中间偏下的位置，手指好点」；监理补默认（甲方「是的」确认）：下载失败→顶部横幅提示、下次家庭网刷新自动重试；每次刷新都查版本。

## 一、行为规格（唯一准绳）

**触发条件**：App 打开/刷新（App 组件 mount）时自动执行一次版本检查；检查内部第一门=家庭网判定，非家庭网直接 return，**零请求、零下载、零提示**（维持铁律：4G/5G/外部 WiFi 哪怕是刷新页面也不准更新）。

**家庭网（xiaoli/xiaoli1）下完整流程**：
1. 刷新 → 自动查 version.json（每次刷新都查，不受一日一查限制；3s 超时兜底）；
2. 有新版 → 顶部出现横幅「发现新版本 v{X}，后台下载中…」，**同时自动开始静默下载**（用户不用再点任何东西）；
3. 下载全部完成 → 顶部横幅消失，改在**屏幕中间偏下**弹操作卡「更新已就绪」+ 大按钮「立即更新」（拇指位）；
4. 用户点「立即更新」→ 切到新版本（SKIP_WAITING + controllerchange 刷新，语义同现行补3b）；
5. 下载失败 → 顶部横幅「新版本下载失败，下次刷新自动重试」；**旧版本原地继续用，绝不白屏不崩**；下次家庭网刷新自动重新下载（幂等续传）。

**下载中用户照常录单**：横幅不占焦点、不拦截输入，可点×关闭（关闭不影响后台下载）。

## 二、要动的文件（实证锚点，均已点开实签核对）

### 1. src/shared/hooks/useVersionCheck.ts
- `isWifiNow` L20、`isAllowedNetwork` L33：家庭网双门，**不动**。
- `checkVersion` L59：已以 `isAllowedNetwork()` 为第一行（L60-61 区域），保留；**改动点=发现新版分支（L78-83 区域 setHasUpdate 之后）追加自动下载触发**。
- `checkNow` L85：手动入口语义不变。
- `handleUpdate` L95-157：下载主体（L103-151：backup→registration.update() 5s 超时→等新 SW installed→postMessage PRECACHE_NOW→DONE/FAIL 等待）**抽取为独立函数 `startSilentDownload()`**，供自动与手动复用；`handleUpdate` 退化为「phase==='ready' 时切通道」（保留 L150-151 双通道 SKIP_WAITING 逻辑）。
- 新增导出状态 `updatePhase: 'idle' | 'downloading' | 'ready' | 'failed'`：下载开始→downloading；PRECACHE_DONE→ready；PRECACHE_FAIL→failed（failed 状态下 handleUpdate 不得切通道）。
- 自动检查路径**每次刷新都查**：App mount 调 checkNow（其内部 checkingRef 防重入已具备）；`CHECK_DATE_KEY` 一日限制只约束旧逻辑不约束本流程的触发（查到新版即下载，不因当日查过而跳过下载动作）。

### 2. src/App.tsx
- 删除居中更新弹窗 L151-165（`hasUpdate && updateInfo && !updateDismissed` modal 整块）及仅其消费的 `dismissUpdate/updateDismissed`（L62-73 区域）；`hasUpdate/updateInfo` 状态保留（横幅文案用）。
- 新增 useEffect：mount 时 `void checkNow()`（非家庭网内部零请求，见上）。
- 新增顶部横幅组件（fixed top，z-index 高于 Tab 栏，高约 44px，不拦截输入）：
  - phase==='downloading' → 「发现新版本 v{updateInfo.version}，后台下载中…」+ 可关闭；
  - phase==='failed' → 「新版本下载失败，下次刷新自动重试」；
  - phase==='ready' → 横幅收起，改渲染**屏幕中间偏下操作卡**：「更新已就绪」+ 大按钮「立即更新」（onClick=handleUpdate）；操作卡可关闭，关闭后顶部横幅降级显示「更新就绪 · 点我更新」保留入口。
- 按钮视觉：主色底白字，高度≥44px（拇指热区）。

### 3. 影响半径清单（监理已全量 grep，逐条裁定）
- `hasUpdate/updateInfo` 全仓仅 App.tsx L61 消费——改。
- `checkNow` 消费点=App.tsx L61 + SettingsPage L132-133——两者均保留调用，不动语义。
- `dismissUpdate/updateDismissed` 仅弹窗用——随弹窗删除。
- `showToast(message, type?)` 实签 uiStore.ts L11（type: 'success'|'error'|'info'）——新横幅不经过 toast，不动。
- SW 消息 PRECACHE_DONE/PRECACHE_FAIL/SKIP_WAITING 全仓仅 useVersionCheck.ts 消费——不动 sw.js。

## 三、验收标准
1. stub 环境单测/演示：模拟家庭网+version.json 返回新版 → 自动触发下载链路（downloading→ready）；模拟非家庭网（isAllowedNetwork=false）→ **零 fetch 调用计数断言**；模拟 PRECACHE_FAIL → phase=failed 且旧版不切换。
2. 真机场景走查（核验窗复验用）：家庭网刷新→横幅「下载中」→下完中间偏下出「立即更新」→点击后版本号变化；4G 刷新→无任何提示任何请求。
3. build 三连（type-check/lint/build）0 错；禁引入新依赖。
4. 静态对拍：sw.js 与 parser-engines.ts 等本书未点名文件 diff 必须为空。

## 四、红线
- 非家庭网：零请求零下载零提示（含刷新、含手动点更新按钮仍是 toast 拦截）。
- 下载完成（PRECACHE_DONE）之前：绝不 SKIP_WAITING、绝不 reload、绝不提示「更新完成」。
- 下载失败：旧版本完整可用；重试幂等。
- 禁懒加载/禁分包切割（甲方铁律）；禁动 sw.js、解析器、OrderCard、对账等本书未点名模块。
- 补桩、米数不在本书范围（甲方令）。

## 五、交付要求
分支 task/2026-12-22-P0-306-refresh-silent-update；单轮交付：编码→build 三连→推分支→delivery.md（specs/2026-12-22-P0-306/delivery.md，含 stub 证据+三连截图/日志）→ WINDOW-SYNC 面板行改「已交付待验@时点」并填「东西在哪」（分支@SHA+delivery 路径，翻牌直达 main）。干完即交付，不等「继续」。

## 六、部署归属
部署归核验窗；施工队只编码/验证/Build/delivery，禁写「施工队自行部署」，禁碰 workflow/token/线上配置。核验窗启动权归甲方，无「启动核验」口令不得启动。

监理窗口 · 签发完毕
