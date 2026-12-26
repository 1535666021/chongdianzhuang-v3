═══════════════════════════════════════
施工队 · 任务书
═══════════════════════════════════════

施工队接单后第一步：依次读取 .monkeycode/MEMORY.md、.monkeycode/RULES.md、.monkeycode/PLAYBOOK.md（三读，缺一不动手），确认目录规范、接口约定、红线约束与历史教训后再编码。

单号：P0-276
问题：已完成页（status=已完成）订单卡片的品牌胶囊（如"比亚迪"）甲方要求不再显示——已完成页只要客户姓名，不要品牌。

实证（渲染位已核对 HEAD）：
- 胶囊行：src/features/order/components/OrderCardTags.tsx L40-46——slots.brand 有值渲 BrandTag，缺失渲"缺 品牌"红字胶囊；固定槽位序"品牌｜功率｜米数｜平台｜已补桩"（P0-210）。
- 已完成态标识：OrderCard.tsx L45 `isCompleted = order.status === '已完成'`；L205 OrderCardTags 调用点。
- 组件三 Tab 共用；按甲方口径仅已完成页隐藏品牌，不改其它 Tab。

实现要求（锁定两文件三行）：
A. OrderCardTags.tsx：Props 接口与函数签名增 `hideBrand?: boolean`；品牌槽位整段（BrandTag 与"缺 品牌"提示）包 `!hideBrand && (...)`——即 hideBrand 时品牌槽位（含缺品牌提示）完全不渲染，其余槽位顺序不变。
B. OrderCard.tsx L205 OrderCardTags 调用点增传 `hideBrand={isCompleted}`（注释 P0-276：已完成页不显示品牌胶囊，甲方口径）。

边界与红线：
- 只改上述两文件；禁止碰品牌编辑入口（缺品牌提示仅在未完成页保留，行为不变）、功率/米数/平台/补桩槽位（P0-271 红胶囊不受影响）、P0-275 姓名复制逻辑。
- 本地 build 通过；测试脱敏；单轮交付；任何位置不得出现令牌/密钥明文。
- 本单不含部署——交付止于推送+翻牌待验。

验收标准：
1. 本地 build（npm run build）通过。
2. 已完成页卡片胶囊行无品牌胶囊（也无"缺 品牌"提示）；姓名行显示正常。
3. 首页/已预约 Tab 品牌胶囊与"缺 品牌"提示行为与现状逐点一致。
4. 已完成页 P0-271 的 0 米红胶囊不受影响。
