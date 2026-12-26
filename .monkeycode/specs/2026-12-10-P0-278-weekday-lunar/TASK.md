═══════════════════════════════════════
施工队 · 任务书
═══════════════════════════════════════

施工队接单后第一步：依次读取 .monkeycode/MEMORY.md、.monkeycode/RULES.md、.monkeycode/PLAYBOOK.md（三读，缺一不动手），确认目录规范、接口约定、红线约束与历史教训后再编码。

单号：P0-278
问题：已预约页卡片预约日期行（截图红圈"2026/12/10"处）需显示星期几与农历。

实证（渲染位与依赖已核对 HEAD）：
- 渲染位：src/features/order/components/OrderCard.tsx 预约日期行 appt.to 分支，显示 useAppointment 唯一出口 displayText（如"2026/12/10 · 上午"）+ countdown 标签（今天装等）。
- 项目现状：无任何农历能力（grep 零命中，package.json 无 lunar 依赖）。
- 周几可用 Date.getDay 本地换算。

实现要求（锁定三处）：
A. 依赖：npm i lunar-javascript（6tail 历算库，含节气，社区久经验证），package.json + lock 同步。
B. 新建 src/shared/utils/lunarDate.ts：
   - weekdayCn(dateStr: string): string —— '周三' 格式（周日='周日'）。
   - lunarCn(dateStr: string): string —— '农历十月廿一'/'农历正月初一' 格式（lunar-javascript：Lunar.fromDate；getMonthInChinese/getDayInChinese；闰月前缀'闰'）。非法日期返回空串。
C. OrderCard.tsx 预约日期行（appt.to 分支）：displayText 后追加 ` {weekdayCn} · {lunarCn}`（与 displayText 同 span 或次级 span，色调保持现状）；countdown 标签位置不变。

边界与红线：
- 禁止改 useAppointment/displayText（P0-160 唯一出口，话术/对账自动消费处不受波及）、禁止碰 countdown、禁止碰已完成页 CardDoneDateRow 与任何其它页面。
- 本地 build 通过；测试脱敏；单轮交付；任何位置不得出现令牌/密钥明文。
- 本单不含部署——交付止于推送+翻牌待验。

验收标准：
1. 本地 build（npm run build）通过（lunar-javascript 进 bundle，无类型报错）。
2. 已预约页日期行显示形如"2026/12/10 · 上午 周四 · 农历十月廿一"（具体农历以 lunar-javascript 推算为准，交付书附实测样例≥3 组）。
3. "已预约·日期待补"/"未预约"分支与已完成页日期行零变化。
4. 无预约单/非法日期不报错（工具函数空串护栏）。
