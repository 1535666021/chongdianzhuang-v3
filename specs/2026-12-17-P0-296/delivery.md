# P0-296 首屏瘦身（主包砍半）· delivery

施工队窗口 交付 2026-12-17 ｜ 依据：specs/2026-12-17-P0-296/TASK.md（基线 main db5241cd91）｜ 分支 task/2026-12-17-P0-296-main-chunk-diet

## 更新说明
首屏瘦身：首页/订单详情/订单表单/批量导入四页面改按需加载，主包 779KB→166KB，弱网（0.27KB/s 实测环境）开屏从数分钟级降到可接受，SW 命中仍秒开。

## 载荷（恰 2 文件）
1. routes/index.tsx：OrderList/OrderDetail/OrderForm/BatchParser 四静态 import（原 L8-11）改 lazy()+Suspense（复用现有 LoadingFallback）；6 处路由（列表×3/详情/新建/编辑/批量导入）全部包 Suspense 回退。全文件静态 import 审计=0 残留（grep 实证）。
2. releaseNotes.ts：头插 P0-296 更新说明。

## 体积前后对拍（dist 实测）
| 项 | 前 | 后 |
|---|---|---|
| 主包 index-*.js | 779KB | **166.29KB（-79%，目标≤450KB 达成）** |
| 主包 gzip | 229.61KB | 66.95KB |
| 首屏 JS（主包+vendor 160KB） | ≈939KB 原 / ≈282KB gz | **326KB 原 / ≈119KB gz（目标≤350KB gz 达成）** |
| 首屏 CSS | 68KB | 34.64KB（懒加载页 CSS 随 chunk 拆分） |

- vendor chunk（react/router/zustand 160KB）未动（任务书明确合理成本）。
- 新增懒 chunk 大头：OrderList 368KB（含订单卡片等共享组件，随路由按需加载）。
- xlsx 共享 chunk（420KB）未动，仍 SW precache。

## 验收实证
1. 体积：上表，主包 166KB≤450KB ✓；首屏 gzip≈119KB≤350KB ✓。
2. build 三连过（前置→tsc 0 错→vite→后置）；Suspense 回退复用现有 LoadingFallback，懒加载无白屏断裂（路由 6 处全有回退）。
3. SW precache：dist/sw.js grep 实证 OrderList-BS2ZCgce、vendor-DA9vmK20 全在清单（部署一次缓存终身本地）✓。
4. 主包成分审计：routes/index.tsx 静态 import 0 残留；App.tsx/main.tsx 既有静态 import 为框架基础（store/启动修复链，无大依赖重复打包发现）。

## 双断言
- 载荷恰 2 文件==任务书范围；vendor 划分/xlsx/SW/骨架屏/P0-294/业务逻辑全零触碰。
- sha256（推送前本地，回拉可复对）：
- 791a13358bf46cd94fb0672f0169acf0ed52d73c2695e147ecaa7849ac19389a  src/routes/index.tsx
- 263fbdbb48bf6acacb3634b086fdf49df3067bf218eaf9f1a1fc7085909ec5f2  src/constants/releaseNotes.ts

施工队窗口 · 交付完毕
