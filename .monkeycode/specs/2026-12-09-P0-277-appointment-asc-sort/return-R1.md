═══════════════════════════════════════
核验窗 · 打回令
═══════════════════════════════════════

单号：P0-277 @4f14bd8
核验结论：打回 R1（逻辑核验未过，未进入 build/真机道）

✅ 通过项：
- 载荷面==任务书范围（恰1代码文件 useOrderList.ts +13/-10 +RN +delivery），零混笔零漏项；
- 主规则实证：过去单沉底/今天未来升序/时段 SLOT_ORDER/区间次级，其它 Tab 分支（businessTime/completeDate）零改动。

❌ 打回项（1项，致命）：
- 无预约单排最顶。HEAD 实况 useOrderList.ts：`const aPast = aDate !== '' && aDate < today`——空日期（readAppointment(a).to=''，已预约 Tab 含未预约单，OrderCard 有"未预约"占位）不算 past，落入升序组且 ''<'2026-12-10' 排第一名。
- 违反：任务书验收"无预约单沉底"、P0-106"无预约排尾部"、甲方"今天最顶"核心口径。

返工令（只修这一处，A条）：
A. useOrderList.ts sortOrders 的 P0-277 分支：
   - aPast 判定改为 `aDate < today`（空串自然小于 today，无预约单归入沉底组，删去 `aDate !== '' &&`）；
   - 升序比较键加空串护栏：`const key = (d: string) => d === '' ? '9999-12-31' : d`，`if (aDate !== bDate) return key(aDate) < key(bDate) ? -1 : 1`——保证沉底组内无预约单排最后（P0-106 尾部）。
   - 其余逻辑（时段序/区间次级/其它分支）一行不动。

B. 打回约束：只动 useOrderList.ts 该分支；交付带 delivery-R1 + 看板翻牌；不含部署。

复核要点（重验时逐条）：① 已预约 Tab 无预约单沉底且位于所有过期单之后；② 今天最顶、未来升序、时段次序不变；③ 过去组内日期升序。
