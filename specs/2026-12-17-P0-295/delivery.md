# P0-295 台账对账地址清洗不对称修复 · delivery

施工队窗口 交付 2026-12-17 ｜ 依据：specs/2026-12-17-P0-295/TASK.md（基线 main@dd401cb，本分支基于当前 main 4448bb3751，偏移=面板文书零代码）｜ 分支 task/2026-12-17-P0-295-address-clean

## 更新说明
对账引擎地址清洗统一出口：主匹配与原文回查两路径逐字共用同一清洗链（全角转半角+去空格标点+小写+剥省市区县），修复写法差异地址被误判🟠。

## 载荷（恰 1 文件）
- matchLedger.ts：新增 cleanMatchText/stripRegionChars/addressMatchCore/cleanedRawTextOf 四函数为唯一出口；addressHit 改委托 addressMatchCore（仅空值守卫）；nameHit 与 searchLedgerForOrder 的私洗（rawText 手工去空格）改道 cleanedRawTextOf。rawTextOf 保持原样（原文展示零污染）。

## 修真 bug 两处（前后对拍）
1. **两路径清洗不对称（任务书指病灶）**：主匹配 sys.address 走 cleanAddressText+strip 省市区县；回查路径 rawText 原始拼接未清洗 → 同址不同判。修：cleanedRawTextOf 与 addressHit 共用 cleanMatchText/stripRegionChars。
2. **全角字母永不归一（本队深挖）**：cleanAddressText 无全角转半角步骤，`Ａ`→toLowerCase→`ａ`（U+FF41 全角小写）仍非半角 `a` → 全角栋号（Ａ栋/ｂ路）两边永远不等。修：cleanMatchText 内补 Ａ-Ｚａ-ｚ０-９→半角 再小写（与 cleanNameText 同序）。核验备忘「A栋/B路全误判🟠」根因即此（大小写+全角双重不对称）。

## 验收实证（runner esbuild+node，脱敏样例 17/17 全过）
1. 监理构造样例（同一地址 3 写法）：W1=安徽省合肥市肥东县幸福小区A栋 / W2=安徽 省合肥 市肥东县，幸福小区Ａ栋（全角Ａ+空格+逗号）/ W3=肥东县幸福小区a栋（缺省市+小写）——两两 addressMatchCore 全命中；真不同地址（包河区另一地址）不命中防过配。
2. 两路径一致：W1 系统单 vs W2 台账 → reconcilePeople 归 ✔（不归🟠）；回查 cleanedRawTextOf 与主匹配清洗链逐字同函数。
3. 回查大小写统一：rawText「LLBXXX」vs 台账名「llbxxx」→ searchLedgerForOrder 修复前 0 命中、修复后 1 命中（疑似同人提示恢复）。
4. R1 原 14 断言回归全过（四组计数/行序/标红/解析样例零退化）。
5. build 三连过（前置→tsc 0 错→vite→后置）。

## 取样例行说明
任务书令「从核验窗/交付记录取样」：已查 VERIFY-HANDOVER.md P0-293-R1 销号行，仅记「地址清洗不对称（buildSysPerson转小写vs台账侧不清洗→A栋/B路全误判🟠）已上报P0-295候选」，**具体复现样例核验队持有未落仓**；本队按监理书口径（不对称点=回查路径私洗+全角不归一）修复，并以监理构造样例（地址3写法）+等价字母昵称样例对拍。请核验窗复验时以其原复现样例复跑。

## 双断言
- 载荷恰 1 文件==任务书范围；parseLedger 解析口径/比对四级/对齐引擎/UI/历史记录/P0-294 全零触碰。
- sha256（推送前本地，回拉可复对）：cf14255c46155875e39745ad5fe82de90010b80215e93f91b5e93cc12cfe57c1

## 自查实证清单
1. 私洗清零：grep `rawTextOf(...).replace` 全文件 0 命中
2. 唯一地址判据：addressHit 仅空值守卫+addressMatchCore 单点
3. 原文展示零污染：rawTextOf 未动，弹窗原文展开仍显原始格式

施工队窗口 · 交付完毕


---

# R1 增补段（打回R1·头部两数字提示，甲方14:22令，监理7693426并入本单）

## R1 载荷
- LedgerReconcileModal.tsx：弹窗头部改两数字块——「系统 N 单」（主色蓝）/「台账 M 单」（相等=同色主色；不等=台账块警示红）；不等时右侧追加差值「台账少 X 单」或「系统少 X 单」；删除原「已配对 N 对，同一横行=同一匹配对」冗余文字（任务书4逐字）。
- matchLedger.ts：随本分支重新携带清洗唯一出口载荷（核验打回「本体通过保留」，此前分支已含，本次同批确认）。
- releaseNotes.ts：头插 P0-295 一条（合并口径）。

## R1 实证
- 两数字块+差值提示+冗余文字删除：组件源码 grep 实证（`系统 {sysList.length} 单`/`台账 {ledgerMonth.length} 单`/三元差值文案/旧文案 0 残留）。
- runner 12/12 全过（295 地址3写法/归✔/回查大小写 + R1 四组/行序/标红 + 293 解析回归）。
- build 三连过。
