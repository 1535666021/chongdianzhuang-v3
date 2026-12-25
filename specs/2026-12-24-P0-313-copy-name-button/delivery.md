# P0-313 · delivery（已完成/已预约卡片姓名后复制按钮）

分支：task/2026-12-24-P0-313-copy-name-button @2873ad2b63c2（基线=最新 main 8523538e44，单 commit）
diff 范围=1 文件：src/features/order/components/OrderCard.tsx（姓名区插钮，0 越界）

## 干什么
- 姓名展示位（`order-card__name`）后插复制小钮：渲染条件 `isCompleted || order.status==='已预约'`（首页/待办不显示，范围锁）；Copy 图标 14px+padding 4px→触达热区 28×28；margin-left 10px（甲方"多多空一点"）；flexShrink:0 不挤压右侧状态 badge。
- onClick：event.stopPropagation()（防整行热区重复复制+防卡片跳详情）→ copyToClipboard(nameText, `已复制：${nameText}`)——P0-275 纯姓名口径+三层兜底（writeText→execCommand→400ms重试）+toast+轻震全复用，零自写复制逻辑。
- 整行复制热区（P0-118 姓名+状态横条）原样保留；truncate/到徽标/状态 badge 位置不动。

## 验收对拍
- 已完成/已预约卡片：姓名后见钮、间距足、点按 toast「已复制：<纯姓名>」+轻震、不跳详情；首页（待办）卡片无此钮（渲染条件锁）。
- 姓名超长：钮 flexShrink:0 不崩、截断规则不变。

## build 三连
`npm run build` exit=0，invariants 7/7，vite built，sw.js 正常，[BUILD CHECK] 后置通过。

## 双断言
① diff -r 基线=1 文件 0 越界；② 回拉 sha256==本地（✓）。

## 更新说明
已完成和已预约卡片的姓名后面新增复制按钮，点一下直接复制客户姓名。

## 纪律自报
单 commit 含书号；无真实数据；未动 main/未合并/禁部署，等核验。
