═══════════════════════════════════════
施工队 · 任务书（返工补丁）
═══════════════════════════════════════

施工队接单后第一步：依次读取 .monkeycode/MEMORY.md、.monkeycode/RULES.md、.monkeycode/PLAYBOOK.md（三读，缺一不动手），确认目录规范、接口约定、红线约束与历史教训后再编码。

单号：P0-270-R1（P0-270 返工单）
问题：P0-270 销号后发现 C 项执行缺口——卡片米数胶囊就地编辑仍阻断 0：在订单卡片点"0米"胶囊就地改为 0（或新填 0）提交，仍弹"套餐米数须为正数"。

责任界定：原任务书 C 项只列 useOrderForm 一处，漏列卡片就地编辑入口（PackageMetersTag.commit），系监理文书责任（2026-12-04 勘误已补 C2，commit 8e501c9e）；P0-270 交付面与原版任务书逐字吻合，施工按书施工无责。本单为补丁单，仅补这一处。

实证：
- 缺口位：src/features/order/components/OrderCardTags.tsx PackageMetersTag 的 commit()：`!Number.isFinite(n) || n <= 0` 拦截 0。
- P0-270 交付 fd4ad2d 五文件（delivery.md/policy.ts/useOrderForm.ts/orderCalc.ts/releaseNotes.ts）不含本文件，核验零混笔属实、缺口亦属实。

实现要求（锁定一处）：
A. OrderCardTags.tsx PackageMetersTag.commit：判定改为 `!Number.isFinite(n) || n < 0`（与 P0-270 C1 useOrderForm 同口径）。0 合法提交（'0' 经 onPackageMetersSave 写回订单，与 P0-156 同通道）；负数与非法字符仍拦；报错文案不变。

边界与红线：
- 只改 PackageMetersTag.commit 这一处判定；禁止触碰 PackageMetersTag 非编辑态样式分支（P0-271 范围）、其它槽位与页面。
- 禁止超范围开发；测试一律脱敏假数据；单轮交付，一次完整 diff；本任务书及交付物任何位置不得出现令牌/密钥明文。

验收标准：
1. 本地 build（npm run build）通过。
2. 卡片就地编辑米数输入 0 提交成功，订单 packageMeters='0'，胶囊显示"0米"；输入 -1 / 'abc' 仍被拦且文案不变。
3. 非编辑态胶囊样式与 P0-271 落地前现状逐像素一致（本单不含样式改动）。
