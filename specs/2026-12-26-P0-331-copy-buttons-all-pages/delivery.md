《V5施工队二 · 交付》P0-331 全页面分列复制钮

■ 改动清单（逐页 file:line，载荷 4 文件/4 提交）
1. OrderCard.tsx（99270478fb）：姓名复制钮条件 `isCompleted||已预约` → 全状态渲染
   （原 244 行；核心=首页「全部」Tab 待处理卡片补齐姓名钮）。电话钮经实证两分支
   （多联系人 294-302 / 单号 320-328）全状态本就在位——零改动。
2. copyText.ts（a22b1930da 新增）：跨页复制出口，完整移植 327 四层写链
   （writeText→Clipboard 原生→execCommand→400ms 重试+双 toast）。327 本体未动（红线①）。
3. OrderComplete.tsx（46d2e0692d）：客户行 InfoItem 加 copyable+onClick（copyText）；
   新增「电话」行（显示+复制钮，空值占位「未填写」）。话术按钮 340-351 原位未碰（件2✅）。
4. OrderDetail.tsx（aa433eddc9）：客户信息卡 158-165 两行各补复制钮
   （P0-313/314 一套语言：Copy 14px/28px 触达/margin-left 10/flexShrink 0）。

■ 覆盖核对（书三件1）
- 首页全部 Tab 卡片：姓名钮✅（本次核心）电话钮✅（既有）
- 预约页/已完成页=OrderCard 展开卡：327 已有，依增补禁动✅
- 完工页：姓名✅ 电话✅（新增行）
- 详情页：姓名✅ 电话✅

■ 红线自查
- 禁一键全复制：全载荷无合并复制钮新增，实证=diff 仅 4 文件皆分列钮 ✅
- 327 写链本体未动（新出口为同源移植）✅；Order 类型/解析/计算零触碰 ✅
- 样式随 326-A 体系（复用 313/314 语言+InfoItem copyable 既有能力）✅

■ 实证
- 本地 build 三连：npm ci RC=0 → npm run build RC=0（前置/后置 BUILD CHECK 全过，
  tsc 0 错、invariants 通过）
- 网页端行为：InfoItem copyable 为既有展示能力，本次接 onClick 实链；copyText 四层
  链与 327 已部署链路同源，网页端不劣化
- APP 端：待甲方真机复测（验收条款）

V5施工队二 · 交付
