═══════════════════════════════════════
施工队 · 任务书
═══════════════════════════════════════

施工队接单后第一步：依次读取 .monkeycode/MEMORY.md、.monkeycode/RULES.md、.monkeycode/PLAYBOOK.md（三读，缺一不动手），确认目录规范、接口约定、红线约束与历史教训后再编码。

单号：P0-271
问题：0米套餐订单的"0米"胶囊在列表卡片上样式普通、不醒目；甲方要求读取订单信息后，套餐米数精确等于 0 时胶囊变醒目色，便于一眼识别 0 米基础安装单。

实证（渲染位已核对 HEAD）：
- 胶囊渲染位：src/features/order/components/OrderCardTags.tsx 的 PackageMetersTag 组件非编辑态 span（className="order-card__tag order-card__tag--meters"），当前 style 不区分 0 与其它值。
- 数据源：order.packageMeters 为字符串（'0'/'30'/'3' 等），由卡片上层读取订单传入。

实现要求（锁定一处）：
A. OrderCardTags.tsx PackageMetersTag 非编辑态 span：新增 0 判定并置顶优先级——
   const n = Number(value);
   const isZero = value !== '' && Number.isFinite(n) && n === 0;
   style 三分支：
   - isZero → { backgroundColor: '#dc2626', color: '#fff', cursor: 'pointer' }
   - value 非空 → { cursor: 'pointer' }（现状不变）
   - value 为空 → { cursor: 'pointer', opacity: 0.7, borderStyle: 'dashed' }（现状不变）
   即 isZero 时"0米"红底白字，其余一切维持现状。

边界与红线：
- 只改 PackageMetersTag 这一个样式分支；禁止触碰其它槽位（品牌/功率/平台/补桩/出差/公司胶囊）与任何页面。
- 禁止顺带改 PackageMetersTag.commit 的 n<=0 判定——0 米就地编辑放行属 P0-270 勘误 C2 范围，本单不做，超范围即打回。
- 禁止改 src 目录结构；测试一律脱敏假数据；单轮交付，一次完整 diff；本任务书及交付物任何位置不得出现令牌/密钥明文。

验收标准：
1. 本地 build（npm run build）通过，无新增告警错误。
2. packageMeters='0'（含 '0.0'）→ 胶囊红底白字"0米"；'30'、'3'、''、'其他' → 样式与现状逐像素一致。
3. 编辑态输入框样式与其它胶囊无漂移；双断言自查（载荷清单==任务书范围，文件 sha256 推送后回拉一致）。
