═══════════════════════════════════════
施工队 · 任务书
═══════════════════════════════════════

施工队接单后第一步：依次读取 .monkeycode/MEMORY.md、.monkeycode/RULES.md、.monkeycode/PLAYBOOK.md（三读，缺一不动手），确认目录规范、接口约定、红线约束与历史教训后再编码。

单号：P0-275
问题：已完成页点客户姓名行复制出来的不是纯客户姓名，而是"品牌 姓名"组合串（如"比亚迪 赵志鹏"），粘到微信搜不到人；甲方要求复制内容=客户姓名本身。

实证（渲染位与热区已核对 HEAD）：
- 热区：src/features/order/components/OrderCard.tsx order-card__header 整行（含状态胶囊）已是复制热区（P0-118），点按与长按均绑 copyToClipboard，无需改结构。
- 内容：L80 identityText = `品牌 姓名`（P0-096/101 口径），header onClick（L180）与长按（L182/L188）均复制 identityText——这是唯一缺口。
- 已完成页与首页/已预约共用 OrderCard，改动对三个 Tab 一致生效（共用组件无法且不宜按 Tab 分叉）。

实现要求（锁定一处组件，两处调用点）：
A. OrderCard.tsx：新增 const nameText = (order.customerName || '').trim() || identityText（防空串退化，守 P0-101"绝不复制空串"）。
   - header onClick：copyToClipboard(identityText, ...) → copyToClipboard(nameText, `已复制：${nameText}`)
   - 长按两处 handleLongPressStart(identityText) → handleLongPressStart(nameText)
   identityText 变量保留（仍用于文案兜底），其余逻辑零改动。

边界与红线：
- 只改 OrderCard.tsx 的三行调用；禁止碰热区结构、长按定时器逻辑（P0-269）、copyToClipboard 本体（P0-274 兜底不动）。
- 本地 build 通过；测试脱敏；单轮交付；任何位置不得出现令牌/密钥明文。
- 本单不含部署——交付止于推送+翻牌待验，部署由核验销号后进行。

验收标准：
1. 本地 build（npm run build）通过。
2. 已完成页（及其它 Tab）点姓名行任意位置（含状态胶囊、空白处）→ 剪贴板=纯客户姓名（如"赵志鹏"），toast"已复制：赵志鹏"。
3. 姓名为空的订单 → 复制内容退化为 identityText（不复制空串）。
4. 首开场景复制可用（P0-274 三层兜底未受损）。
