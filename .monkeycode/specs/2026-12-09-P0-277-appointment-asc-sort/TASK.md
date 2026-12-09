═══════════════════════════════════════
施工队 · 任务书
═══════════════════════════════════════

施工队接单后第一步：依次读取 .monkeycode/MEMORY.md、.monkeycode/RULES.md、.monkeycode/PLAYBOOK.md（三读，缺一不动手），确认目录规范、接口约定、红线约束与历史教训后再编码。

单号：P0-277
问题：已预约页排序不符合甲方工作流——要求按"确认预约的具体日期时间"排序：时间越早越靠前，今天（如9号）的订单最顶、10号往后顺延；早于今天的订单沉底。甲方并要求卡片有"预约的具体时间（日期+时间）"一行作为排序依据。

实证（渲染位与排序出口已核对 HEAD）：
1. 排序唯一出口：src/features/order/hooks/useOrderList.ts sortOrders()，appointmentDate 分支现为"今日置顶+按 appointmentSortTs 降序（最新在前）"——方向与甲方口径相反。
2. 预约时间显示：卡片 OrderCard.tsx L280 渲染 appt.displayText（useAppointment 唯一出口 P0-160），格式"2026/10/13 · 上午"=日期+时段合一——甲方要的"加一列具体时间"已存在，本单不动显示。
3. 排序锚点口径：AppointmentInfo.to（区间止日）；时段枚举：上午/下午（含时段码）。

实现要求（锁定一处函数一个分支）：
A. useOrderList.ts sortOrders() 的 sortBy === 'appointmentDate' 分支整体替换为甲方规则（不再使用 appointmentSortTs/direction）：
   const SLOT_ORDER = { '上午': 0, '中午': 1, '下午': 2, '晚上': 3 }
   ① 过去单沉底：aInfo.to < today 与 bInfo.to < today 异侧时，过去单 return 1（沉底）；
   ② 今天及未来按 to 升序（日期字符串比较，今天自然最前）；
   ③ 同日期按时段 SLOT_ORDER 升序（未识别时段=9 排最后）；
   ④ 同日期同时段：区间单在后（保 P0-157-158 次级口径，isRangeAppointment 沿用）。
   无日期单（to=''）自然落过去组沉底，符合 P0-106 无预约排尾部。
   today 沿用函数顶部现有 today（YYYY-MM-DD，今日置顶口径）。

边界与红线：
- 只改 sortOrders 的 appointmentDate 分支；禁止碰 appointmentSortTs/getSortValue 其它分支（businessTime/completeDate 不受影响）、禁止碰 useAppointment/displayText、禁止碰卡片。
- 本地 build 通过；测试脱敏；单轮交付；任何位置不得出现令牌/密钥明文。
- 本单不含部署——交付止于推送+翻牌待验。

验收标准：
1. 本地 build（npm run build）通过。
2. 已预约 Tab：今天9号的单整体最顶（时段上午<下午），10号及以后按日期升序续排；8号及更早的单全部沉底（组内按日期升序）。
3. 无预约单沉底；区间单按止日参与排序、同日同时段排在单日单后。
4. 首页"全部"与已完成 Tab 排序与现状逐点一致。
