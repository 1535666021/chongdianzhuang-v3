# P0-308 · delivery（业务不变量断言——构建时拦截结构性短路）

基线：main@f3507150b9（发书后零推进，载荷零冲突）；分支：task/2026-12-22-P0-308-business-invariants（基于 main 最新建）
实证日期：2026-12-23 06:30

## 干了什么（对应任务书 4 条）
1. **新增 `src/shared/utils/orderInvariants.ts`**：5 不变量纯函数清单（输入脱敏样例，返回 violated[]），逐条 P0 溯源注释：
   - I1 比亚迪导入全链=均胜（**含预处理**——本单核心：断言必须覆盖导入全链，否则重蹈 304-R2"三证只验本环带病 12 天"）；
   - I2 识别值优先（比亚迪+京东=京东）；
   - I3 金额出口无 NaN/Infinity（orderCalc 六出口递归有限性检查，完工脱敏样例）；
   - I4 预约排序口径（今日最顶/未来升序/过去沉底/无预约最尾，P0-277-R1）；
   - I5 卡片槽位（'均胜'=有槽/'其他'=缺槽，P0-210 G5）。
2. **新增 `scripts/check-invariants.mjs`**：I1/I2 导入全链管线=**真源码文本提取 useBatchParser.ts 预处理段执行**（R2 实证同款姿势）——useBatchParser 未来再被改，断言自动跟随测真链路；violated 非空 exit 1 打印明细；通过打印 `invariants: N/N pass`。esbuild 现场打包，复用已装 devDependencies，**禁装新框架** ✓。
3. **挂构建**：package.json build 串=build-check→tsc→**check-invariants**→vite→build-check（三连语义保持）。
4. **回归样例追加 2 条**（不变量 I1/I2 同款脱敏文本，总 27 条；旧样例零删零改）。

## 拦截力实证（书验收两项，逐项输出存档）
| 实证 | 操作 | 结果 |
|---|---|---|
| ① 断言期望错值 | I1 期望 '均胜'→'均胜XXX' | `✘ invariants: 4/5 pass  I1：platformName="均胜"（期望"均胜XXX"）` rc=1 → 恢复 → 5/5 pass |
| ② 复刻 304-R2 根因 | useBatchParser.ts:87 临时改回旧版 `!platformName→'其他'`（绕过比亚迪感知） | `✘ 4/5 pass  I1：platformName="其他"（期望"均胜"）` rc=1 ——**正是 12 天前真机「缺 平台」现场被构建闸当场捕获** → 恢复 → 5/5 pass |

## 施工中发现并已修的真问题
- **I4 相对时间坑（自修）**：首版样例日期写死 2026-12-22 当"今天"，隔夜 06-23 运行 I4 红（过去/未来分组整体漂移）——与面板 22:48 撤销记录"R3 相对时间换算"同款教训。已修：样例日期改 `todayLocal()` 相对构造（today=运行日/future=+5/past=-3），任何一天构建皆稳。

## 自查实证清单
| # | 验收项 | 证据 |
|---|---|---|
| 1 | invariants 5/5 | node scripts/check-invariants.mjs → `invariants: 5/5 pass` rc=0 |
| 2 | 拦截力① | 改错期望→rc=1 I1 红→恢复→5/5（输出存档上表） |
| 3 | 拦截力② | 复刻根因→rc=1 I1 抓到"其他"→恢复→5/5（输出存档上表） |
| 4 | 挂构建生效 | npm run build rc=0，构建输出含 `invariants: 5/5 pass` 行（tsc 后 vite 前） |
| 5 | build 三连 | 前置 build-check PASS → tsc 0 错 → invariants 5/5 → vite build（1829 模块）→ 后置 build-check PASS |
| 6 | 回归零恶化 | 27 条对拍：25 PASS，2 FAIL=P0-141/P0-227 历史遗留（基线同款，R1/R2/308 三单连续实证），零新增 |
| 7 | 载荷==书范围 | diff=纯新增 2 文件（orderInvariants.ts/check-invariants.mjs）+ package.json 1 行 + regressionSamples 追加 2 样例 + releaseNotes 1 行 + delivery |
| 8 | 红线 | useBatchParser.ts/backfillBydJunsheng.ts（R2 载荷）只读提取未改一字；src 其余零改动；脱敏样例零真实数据 |

## 更新说明
底层质量闸：构建新增业务不变量检查（比亚迪导入全链=均胜/识别值优先/金额无NaN/预约排序口径/卡片槽位），结构性短路构建时即红，不再带病上线
