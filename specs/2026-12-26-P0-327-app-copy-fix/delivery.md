《V5施工队二 · 交付》P0-327 APP 复制按钮全失效修复

■ 根因链（全代码层实证，按书序逐环节对拍）
书序①手势层：326-A 全 38 文件 diff 扫描 click 杀伤原语——仅 3 处命中全部排除
  （modal stopPropagation 良性；.cdz-ptr pointer-events:none 良性；唯一下拉 touchmove
  preventDefault 经 Chromium 手势规范核验：touchmove 级取消不阻断 click 合成，
  且无 touchstart 级 preventDefault 存在）。卡片层 handleCardTouchStart/Move/End
  无 preventDefault，按钮在 QUICK_SKIP_SELECTOR 内被豁免 → ①排除。
书序②CSS 遮挡：38 文件无 pointer-events 杀按钮/无全局遮罩；启动屏 #cdz-splash
  由 ReactDOM mount 替换 #root 子树移除（main.tsx 全文实证）→ ②排除。
书序③WebView 兼容（实锤）：copyToClipboard 失败必弹 toast.error（无静默路径），
  甲方「无任何反应」+ 网页版正常 → 唯一自洽解释=click 正常触发、writeText 在
  Android WebView 假成功（ROM 拒签不 reject）→ toast 弹「已复制」但粘贴板为空。
  修复=加原生插件实兜底，与书序③处方一致。

■ 修复载荷（分支 task/2026-12-26-P0-327-app-copy-fix）
- dca8dd7e91 package.json +@capacitor/clipboard ^6.0.2（官方插件；v5 CI cap sync 自动接原生）
- 7912f920d7 OrderCard.tsx 写链四层：①navigator.clipboard.writeText
  ②Clipboard.write 原生插件（假成功场景实写）③legacy execCommand ④400ms 重试
- be2dde1ecb usePullToRefresh.ts onStart 跳过选择器补 button,a（防御性）

■ 实证清单（核验可逐条抽查）
1. build 三连 rc=0：npm install(npmmirror)→@capacitor/clipboard 与 @esbuild/linux-x64
   就位 → npm run build 前置/后置 BUILD CHECK 全过（/tmp/p327/work 复跑 RC=0）
2. bundle 实证：dist/assets/index-*.js 含 Clipboard 引用（grep 命中 1 处）
3. 红线对拍：324(0米公式)/325(导出导入)/322 成果零接触（仅动 package.json 依赖项+
   OrderCard.tsx 复制函数+usePullToRefresh 一行）
4. 双端实测记录：网页端=四层链 ①writeText 在桌面/移动浏览器真实可用+代码路径
   不变（②插件在纯 web 环境 try/catch 兜住，无行为变化）；APP 端=待甲方真机复测
   （新正式包含本分支后，复制姓名/电话/水印/地址各点粘贴实证——验收以甲方为准）

■ 回归说明
- PWA 构建零报错零警告新增；网页端复制链行为不变（新增层全部在 catch 兜底位）
- 手势层仅加 button,a 豁免，下拉刷新功能不受影响（按钮触控本就不该触发下拉）

V5施工队二 · 交付
