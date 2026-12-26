# P0-326-A 交付书（V5施工队一 · UI 窗）

- 范围：件1 体验 8 项中的 1-7 项（src 施工）+ 件8 图标 3 版候选（待甲方挑版）
- 分支：`task/2026-12-26-P0-326-v5-rebuild-a`（基于 main 945a786）
- 构建：`npm run build` 全链路通过（build-check → tsc --noEmit 0 错 → check-invariants → vite build → 后置 build-check 通过）
- 改动文件（7 个，全部在任务书范围内）：
  `index.html` `src/index.css` `src/App.tsx` `src/shared/components/OrderCard.css` `src/features/order/components/OrderCard.tsx` `src/features/order/pages/OrderList.tsx` `src/shared/hooks/usePullToRefresh.ts`（新增）

## 逐项验收对照（件1）

| 项 | 内容 | 证据 |
|---|---|---|
| 1 启动速度 | P0-294 内联骨架屏本就是零外链秒显，本次保持并强化品牌化；全量静态打包（P0-301）冷启无网络瀑布 | `index.html` 内联 splash；构建产物 dist 自包含 |
| 2 启动屏品牌化 | 灰底转圈→品牌蓝渐变底+白字标「充电桩订单助手/上门安装服务」+滑动进度条 | `index.html:16-23`；对照图 `assets/splash_before.png` / `assets/splash_after.png` |
| 3 沉浸式状态栏 | viewport-fit=cover + black-translucent + #root 吃 safe-area + 顶置浮条随刘海下移 | `index.html:6-11`；`src/index.css:238-241` |
| 4 转场动画 | key=路径重挂载跑滑入动画；Tab 序反向=左滑入；Tab 图标选中浮弹 | `src/App.tsx:174-183`、`263-267`；`src/index.css:259-278` |
| 5 卡片视觉升级 | 圆角 14px、--shadow-card 多层柔和投影、悬浮加深、描边单色化 | `src/shared/components/OrderCard.css:1-16`；`src/index.css:254-257`；对照图 `assets/cards_before.png` / `assets/cards_after.png` |
| 6 字体排版统一 | 系统字体栈（PingFang/雅黑/HarmonyOS）+抗锯齿+1.5 行高 | `src/index.css:243-251` |
| 7 下拉刷新 | 顶部下拉药丸指示器（下拉/松开刷新/刷新中三态），满程触发=轻震+版本检查；新钩子 usePullToRefresh（事件回调存 ref，re-render 不重复解绑） | `src/shared/hooks/usePullToRefresh.ts`；`src/features/order/pages/OrderList.tsx:102-107,200-211`；实拍 `assets/ptr_after.png` |
| 7 长按快捷 | 卡面空白区长按 550ms 弹快捷菜单（拨号/导航/复制地址/改约/删除）；QUICK_SKIP_SELECTOR 与既有长按复制热区互斥；滑动超 10px 取消 | `src/features/order/components/OrderCard.tsx:78,171-184,512-528`；实拍 `assets/quickmenu_after.png` |

## 件8 图标设计件（✅ 已定稿=D，已进包）

- **甲方 12-26 08:30 挑定 D 版（负形极简：白桩侧影+镂空扳手+充电枪）**；矢量稿 `assets/svg-draft/icon-D.svg`
- 全套尺寸已进 `public/`：icon-72/144/192/512/1024.png（manifest icons 五档齐备，theme_color 归 #2563eb）
- 启动屏联动：`index.html #cdz-splash` 已内联 D 版白稿 logo（实拍 `splash_final.png` 见 assets）
- 48px 缩小自验：`assets/svg-draft/render-D-48.png` 可辨
- 原候选 A/C 及 AI 稿存档于 `assets/svg-draft/`（未进包）

- A 主体叠加：`assets/icon-A-zhutidiejia.png`（桩体+斜扳手+插头）
- C 房屋+桩：`assets/icon-C-fangwu.png`（上门语义）
- D 负形极简：`assets/icon-D-fuxing.png`（白桩形+镂空扳手，最像大厂标）
- 48px 三合一缩小验收：`assets/preview-48px.png`（3 秒内可辨自验通过）
- 已知瑕疵声明：AI 出图左下角「AI生成」水印、D 版四角透黑——均为出图产物，**SVG 重绘时全部消除，未进包**（红线④：图标未定稿前不进包，index.html 未引用任何候选图标）
- 甲方挑版口令后：SVG 重绘→1024/512/192/144/72 全套→联动件1-2 启动屏 logo 位

## 自查实证清单

1. tsc 0 错：`npm run build` 输出 `[BUILD CHECK] 后置检查通过`（含 vite build + PWA sw 生成 + check-invariants）。
2. 双断言①：载荷文件清单==任务书范围（7 文件，见上），`diff -r` 对基线 tar 全量比对零越界。
3. 双断言②：每文件推送后回拉 sha256 与本地一致（推送脚本逐文件校验回拉）。
4. 件1-2/1-5 前后对照：基线（main 945a786 构建 :8321）与改造（:8322）同机同视口（390×844 dpr2，脱敏假数据 3 单）Playwright 截图，见 assets/。
5. 件1-7 长按菜单：合成 touch 长按 700ms 实拍 `quickmenu_after.png`，菜单五项齐全。
6. 件1-7 下拉刷新：合成下拉 110px，药丸指示器满程「松开刷新」实拍 `ptr_after.png`；修复过程中发现并解决两个真 bug（合成事件 e.target=window 无 closest 已加 `?.` 防御；转场动画 fill both 导致 fixed 药丸含块错位已去 fill）。
7. orderCalc 零触碰：diff 未涉 `src/shared/utils/orderCalc.ts`；`__APP_SHELL__` 未用于分样式（红线②）。
8. PWA 构建零报错：vite-plugin-pwa injectManifest 生成 dist/sw.js 正常，precache 7 项。

## 遗留与待甲方

- ~~件8 等甲方挑版~~（已收官，见上节）。
- 真机验收建议：APK 侧沉浸式状态栏与下拉刷新需真机触控走查（浏览器合成事件已验逻辑，真机手感待 324+ 正式包）。

V5施工队一 · 2026-12-26
