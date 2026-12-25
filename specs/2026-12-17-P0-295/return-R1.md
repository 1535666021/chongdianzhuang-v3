# P0-295 打回令 R1

签发：核验窗　日期：2026-12-17
单号：P0-295（台账对账地址清洗不对称修复）
结论：打回。返工后重新交付，重新走待验流程。

## 通过项（返工须原样保留，复验对照）
- 清洗唯一出口逐字落实：cleanMatchText（cleanAddressText+全角转半角 U+FEE0 偏移+toLowerCase）/stripRegionChars（剥省市区县字符）/addressMatchCore（双方清洗+剥离→includes/6字滑窗=唯一地址判据）/cleanedRawTextOf（回查路径同链）；addressHit/nameHit/searchLedgerForOrder 私洗清零全部委托；rawTextOf 原文零污染。
- runner 实证：监理三写法样例（全角/标点/省市区县差异）两两命中 ✓；真不同地址防过配 ✓；核验队复现样例（XX小区A栋 vs a栋）修前🟠→修后✔ ✓；全角转半角（Ａ栋→a栋）✓。
- build 三连过；diff 恰 matchLedger.ts +34/-16 零越界（parseLedger 解析层未动/对齐引擎未动）。

## 不符项（打回原因）
**任务书实现要求 4 未落实（甲方 14:22 令）**：弹窗头部两数字提示简化——
- 任务书要求：头部只留「系统 N 单」「台账 M 单」两数字块，相等=同色不等=异色+右侧追加「台账少 X 单/系统少 X 单」差值提示，**删除**「已配对 N 对，同一横行=同一匹配对」等冗余文字；
- 现状（main@dd401cb Modal L239）：仍显示「双栏核对（系统 N 人 / 台账 M 人 · 已配对 X 对，同一横行=同一匹配对…」——Modal 未动（本载荷仅 matchLedger.ts）。

## 返工要求（锁定）
A. LedgerReconcileModal.tsx 头部段按任务书实现要求 4 逐字落实（两数字块+差值提示+删冗余），其余渲染零动；
B. 交付带 delivery-R1 + 面板行改已交付待验；
C. 重新走待验流程；**禁部署**。

## 备注
责任界定：清洗修复本身质量高（runner 全过+对拍详实），打回仅针对头部提示缺件——系任务书双锁定条款漏一，施工对书时漏项。
