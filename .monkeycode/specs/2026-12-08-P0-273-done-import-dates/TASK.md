═══════════════════════════════════════
施工队 · 任务书
═══════════════════════════════════════

施工队接单后第一步：依次读取 .monkeycode/MEMORY.md、.monkeycode/RULES.md、.monkeycode/PLAYBOOK.md（三读，缺一不动手），确认目录规范、接口约定、红线约束与历史教训后再编码。

单号：P0-273
问题：已完成订单卡片的"完工/导入"日期小字（OrderCard.tsx 小字区）字号过小（11px）、两时间一色（#9ca3af）、挤一行。甲方要求：字体再大一点、完工与导入分别用不同颜色、拆两行显示。

实证（渲染位已核对 HEAD）：src/features/order/components/OrderCard.tsx L314-320——isCompleted 且有 actualInstallDate 时一行 `完工 MM/DD · 导入 MM/DD`，否则仅 `导入 MM/DD`。

实现要求（锁定一处）：
A. 上述 div 改为两行结构：
   - 外层 style：fontSize 13、marginTop 4、lineHeight 1.5，去掉原统一灰色；
   - 完工行（仅 isCompleted && actualInstallDate 时渲染）：div color #16a34a（状态绿，与"已完成"语义一致）、fontWeight 600，文案 `完工 MM/DD`；
   - 导入行（恒渲染，createdAt 存在为前提不变）：div color #6b7280，文案 `导入 MM/DD`（toLocaleDateString('zh-CN',{month:'2-digit',day:'2-digit'}) 口径不动）。
   即：0米套餐红胶囊同卡片区域不受本单影响；其它卡片字段零改动。

边界与红线：
- 只改 OrderCard.tsx 这一处小字区；禁止碰状态胶囊、按钮区、其它页面；不改日期取值口径（P0-229-R1/P0-231 注释口径保持）。
- 本地 build 通过；测试脱敏；单轮交付；任何位置不得出现令牌/密钥明文。

验收标准：
1. 本地 build（npm run build）通过。
2. 已完成单：两行显示——绿色加粗"完工 12/07"一行、灰色"导入 12/06"一行，字号 13px。
3. 未完成单（仅有导入）：单行灰色"导入 MM/DD"，其余样式与现状一致。
4. 卡片其它区域（含 P0-271 红胶囊、按钮）零样式漂移。
