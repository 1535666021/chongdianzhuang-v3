# P0-314 · delivery（手机号后复制按钮·全页面）

分支：task/2026-12-24-P0-314-copy-phone-button @2771b7da77ac（基线=最新 main ad434b315d，单 commit）
diff 范围=1 文件：src/features/order/components/OrderCard.tsx（电话行区，0 越界）

## 干什么
1. **单电话行**（原 L246-259 分支）：号码 span 后插 Copy 钮；onClick=event.stopPropagation()（防触发行拨号）→ copyToClipboard(order.phone, `已复制：<号>`)；空号零复制（copyToClipboard 内置口径）。
2. **多联系人分支**（原 L229-245）：每行左组（Phone 图标+文本，flex:1+minWidth:0+ellipsis 防挤压）+ 右侧 Copy 钮；行容器 `justify-content: space-between`——**各联系人钮纵向对齐一条直线**（甲方 20:22 美观令，禁跟随号码参差）；各钮复制各行 c.phone。
3. 样式全 App 一套语言：共享常量 `PHONE_COPY_BTN_STYLE`（Copy 14px / 28×28 触达热区 / margin-left 10px / flexShrink:0），与 P0-313 姓名钮同款。
4. 渲染范围=全部状态卡片（首页/已预约/已完成全显示，书内口径）；拨号（点按）/长按复制（P0-269）零改动；313 姓名行未动（行区隔离）。

## 验收对拍
- 三页卡片号码后见钮；点钮 toast「已复制：<号码>」+轻震且**不触发拨号**；多联系人卡每行各钮各复制各号且纵向对齐；号码长时 ellipsis 截断不挤压不换行。
- build 三连 exit=0（invariants 7/7、vite built、[BUILD CHECK] 后置通过）。

## grep/结构实证
- OrderCard.tsx 含 2 处 `copyToClipboard(c.phone...`/`copyToClipboard(order.phone...` 均带 stopPropagation 先行；`PHONE_COPY_BTN_STYLE` 唯一定义两处复用（样式一致实证）。

## 双断言
① diff -r 基线=1 文件 0 越界；② 回拉 sha256==本地（✓）。

## 更新说明
所有卡片手机号后面新增复制按钮，点一下复制该号码，多个联系人的号码各有一个按钮且上下对齐。

## 纪律自报
单 commit 含书号；无真实数据；未动 main/未合并/禁部署，等核验。
