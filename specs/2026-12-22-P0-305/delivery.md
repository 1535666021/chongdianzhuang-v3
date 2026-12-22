# P0-305 交付核验书 · 双轨对拍（特征字段规范+新轨对拍闸）

- 分支：task/2026-12-22-P0-305-feature-spec-dualtrack
- 提交：671847b7abae4f55cf44607c757d061823fa3a27
- 面板行：P0-305

## 代码清单
1. `specs/2026-12-22-feature-field-spec.md`（新增）：8 组字段契约（身份/地址/商品/车辆/时间/状态/备注/质量），每组含特征规则+输出格式+空值约定
2. `src/lib/parser-core.ts`（补丁）：Track2Fields / ParseDiffEntry 接口；ParsedOrderItem 增 `_track2` / `_diff`
3. `src/lib/parserNormalize.ts`（新增）：新轨纯增量 normalize 层——normalizeTrack2（仅从 block 文本计算，不读老轨结果）+ computeParseDiff（逐字段对拍）；总开关 `cdz_dualtrack_compare`（默认开）+ setDualTrackCompareOn
4. `src/lib/parser.ts`（补丁）：parseOrderTextDetailed 出口处加闸（开关关=零开销零产出）；parsedItemsToOrders 映射 parseDiff/track2。**引擎内部零改动**
5. `src/types/order.ts`（补丁）：Order 增 parseDiff / track2
6. `src/features/settings/pages/ParseDiffPage.tsx`（新增）：对拍差异页——订单头+逐条差异（字段名/老值/新值/原因，amber 组），顶部总开关滑块
7. `src/features/settings/pages/SettingsPage.tsx`（补丁）：菜单「对拍差异」条目（角标=差异单数）+ 跳转
8. `src/routes/index.tsx`（补丁）：/settings/parse-diff 路由注册（静态 import，与 P0-301 全量打包同口径）
9. `src/constants/releaseNotes.ts`（补丁）：头部插入更新说明

## 红线自查
- 引擎内部（parseBlock 及所有 engine）零改动，业务永远用老轨值 ✓
- 真实订单/客户数据零接触，验证全部脱敏假数据（王某某/13800000000 系）✓
- 老轨零漂移：对拍全程只读老轨结果，不回写 ✓

## Build 三连（/tmp 全新拷贝）
前置检查 ✓ → tsc --noEmit ✓ → vite build ✓（precache 7 项）→ 后置检查 ✓

## 对拍记录（esbuild 实跑真 parser）
| 样例 | 老轨单号 | 差异条数 | 老轨漂移 |
|---|---|---|---|
| 比亚迪流式 | 空（老轨本不提号） | 2 | 无 |
| 欧拉ORA | ORA25A1B2C3D4E5F6INS | 2 | 无 |
| 万联（含VIN） | CGN20251210001 | 2 | 无 |
| 粘连块 | 空 | 1 | 无 |
| tab表单 | 空 | 3 | 无 |

- 不一致构造样例（备注藏单号、老轨漏提）：差异正确落在 orderNo（老值空/新值ORA…F7INS）✓
- 开关关闭：零 track2、零 diff、零开销 ✓
- 开关开启：五形态全出 track2 ✓

## 三件套
- [x] 分支推送：task/2026-12-22-P0-305-feature-spec-dualtrack@671847b7abae4f55cf44607c757d061823fa3a27
- [x] delivery.md：本文件
- [ ] 面板翻牌：已交付待验（直达 main，施工队翻牌中）

## 附：302 分支处置
task/2026-12-21-P0-302-completion-sort（重复分支）已按甲方令删除（API 204）。
