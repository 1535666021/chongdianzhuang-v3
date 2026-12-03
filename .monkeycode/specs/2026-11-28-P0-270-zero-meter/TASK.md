═══════════════════════════════════════
施工队 · 任务书
═══════════════════════════════════════

施工队接单后第一步：依次读取 .monkeycode/MEMORY.md、.monkeycode/RULES.md、.monkeycode/PLAYBOOK.md（三读，缺一不动手），确认目录规范、接口约定、红线约束与历史教训后再编码。

单号：P0-270
问题：0米套餐订单进入完工页后变成30米；表单侧0米保存被 validate 阻断，0米套餐录不进。

根因（监理已按 HEAD 逐环实证，替代原稿失真根因）：
1. src/types/order.ts 的 Order 接口无 packageMeters 字段（代码动态挂键，旧单裸奔）。
2. src/features/order/hooks/useOrderForm.ts validate：Number(pkg) <= 0 即报错"套餐米数须为正数"，0 被阻断保存。
3. src/features/order/hooks/useCompletion.ts：useState(DEFAULT_PACKAGE_METERS) 初始化=常量30，从不回读订单原值。
4. 原稿所称 orderCalc.ts 的 resolveOrderPackageMeters() 在 HEAD 不存在；useCompletion 的 save() 不写 packageMeters，"保存覆盖0→30"在 HEAD 无此写入动作（原稿根因第3/4条作废）。

实现要求（锁定四处，均在现行架构内）：
A. src/shared/utils/orderCalc.ts 新增唯一出口 resolveOrderPackageMeters(order)：
   const raw = String(order?.packageMeters ?? '').trim();
   if (raw !== '') { const n = Number(raw); if (Number.isFinite(n) && n >= 0) return n; }
   return DEFAULT_PACKAGE_METERS;
   ——0 原样返回；空串/NaN/负数才回退品牌默认。
B. useCompletion.ts 初始化改调 resolveOrderPackageMeters(order ?? {})，替换 useState(DEFAULT_PACKAGE_METERS)；保存语义不变（完工保存仍不写 packageMeters，杜绝覆盖）。
C. 0 合法保存入口共两处，同步放行 0（负数与非法字符仍拦，报错文案不变）：
   C1. useOrderForm.ts validate：n <= 0 改 n < 0；
   C2. src/features/order/components/OrderCardTags.tsx 的 PackageMetersTag.commit（2026-12-04 监理勘误补录：卡片就地编辑提交同口径阻断 0）：n <= 0 改 n < 0。
D. src/types/order.ts 补 packageMeters?: string 字段声明，消除裸键。

边界与红线：
- 计算唯一入口在 orderCalc.ts；禁止碰 src/lib/parser.ts（解析0米已正确）；禁止改 src 目录结构。
- 禁止超范围开发；测试一律脱敏假数据；单轮交付，一次完整 diff。
- 本任务书及交付物任何位置不得出现令牌/密钥明文。

验收标准：
1. 本地 build（npm run build）通过，无新增告警错误。
2. resolveOrderPackageMeters：'0'→0；''→30；'abc'→30；'-1'→30；30→30。
3. packageMeters='0' 的订单进完工页显示 0；表单可保存 0 米；完工保存后 packageMeters 保持 '0' 不被改写。

【2026-12-04 勘误】C 项补 OrderCardTags.tsx PackageMetersTag.commit 一处（实证：卡片就地编辑 0 米被 n<=0 拦截，与 useOrderForm 同口径）。
