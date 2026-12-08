# P0-275 交付书：姓名行复制纯客户姓名
任务书：.monkeycode/specs/2026-12-08-P0-275-copy-customer-name/TASK.md
## 载荷（与任务书范围一致，恰1文件）
- src/features/order/components/OrderCard.tsx（nameText 定义+三处调用点替换，+4/-3）
## 自查实证清单
1. 内容实证：点按/长按均 copy nameText=trim(customerName)||identityText——"比亚迪 赵志鹏"→"赵志鹏"；空姓名退化 identityText，守 P0-101 不复制空串。
2. 热区实证：P0-118 整行 header（含状态胶囊）未动，结构零改动。
3. tsc 0 错误 / vite ✓ / build-check 后置通过。
4. 越界自查：copyToClipboard 本体（P0-274 三层兜底）与长按定时器（P0-269）零触碰。
