# 施工窗上岗交接书 · P0-329（新施工队必读）

1. **单号+指定窗口**：P0-329，新施工队窗口（自由接单，接单时自标队名）。
2. **仓库地址**：github.com/1535666021/chongdianzhuang-v3（git 直连 raw 会 SSL EOF，一律 Contents API：`GET/PUT /repos/1535666021/chongdianzhuang-v3/contents/{path}`，`Authorization: Bearer <令牌>`——令牌由本窗口自注入获得，禁明文写进任何文件、禁拼进 URL）。
3. **任务书路径**：`specs/2026-12-26-P0-329-dead-code-ghost-scan/TASK.md`（全文逐字读，缺一禁动手）。
4. **基线 main@SHA**：`5b5b25650`（**开工前必须再拉一次 main HEAD 确认**，若有新提交以新的为准并在 delivery 注明）。
5. **工作分支名**：`task/2026-12-26-P0-329-dead-code-ghost-scan`（禁直推 main；翻牌 WINDOW-SYNC 是唯一豁免，基于 main 最新直接提交）。
6. **开工三读+接单翻牌纪律**：读 `.monkeycode/MEMORY.md`→`RULES.md`→`PLAYBOOK.md`→`WINDOW-SYNC.md` 面板全行→TASK.md 全文；首次接单先做网络三级自证（①无令牌 zen→②带令牌 zen→③带令牌读 WINDOW-SYNC，逐级贴原始输出存 delivery.md）；接单第一时间把面板本行改「施工中@MM-DD HH:MM」（直达 main 翻牌，禁落分支）。
7. **干什么（甲方原话+监理落书）**：甲方令「v3全盘搜索，清理无用的公式也好，反正只要是没用的全清」→监理按 12-26 11:15 令划定保守边界：件1死代码清理三类（零引用导出/注释死块/console与未用import，逐处grep举证）；件2**幽灵引用全仓扫描**（Order全部字段+stores全量state，"只读不写/只写不读"逐个定性，产出audit.md——主目标=杜绝P0-328类幽灵字段再咬人）；件3回归保险（build过+三场景话术渲染无{{残留+解析样例回归）。
8. **要动的文件清单**：🚫**只读禁改**冲突域=`src/shared/utils/orderCalc.ts`、`src/features/order/hooks/useScript.ts`、`src/shared/dataFix/`（P0-328在途，扫描登记audit.md即可，清理等328销号另单）；✅可动=全仓其余文件按件1三类执行；新建=`specs/2026-12-26-P0-329-dead-code-ghost-scan/audit.md`、`delivery.md`。
9. **验收样例/标准**：TASK.md「验收」节逐条——删除逐条带grep零引用证据；幽灵清单覆盖Order全字段；build通过；三场景（订单直出/勘测表单/完工表单）渲染产物无`{{`残留；parserRegressionSamples禁删禁改、解析回归通过。
10. **红线**：禁碰话术模板字符串与变量构建表、parser词表/引擎、Order类型字段定义、字符串动态引用标识符；删除是减法不是重构，禁顺手改存活代码逻辑；真实订单数据禁入仓；禁动v5仓/CI/壳/部署/workflow/令牌；与328冲突域只读。
11. **交付三件套+面板翻牌格式**：①分支push；②delivery.md（删除清单+逐条举证）+audit.md（幽灵字段全清单+定性）；③面板行改「已交付@MM-DD HH:MM 待验」且「东西在哪」列必填=`task/2026-12-26-P0-329-dead-code-ghost-scan@<SHA>+specs/2026-12-26-P0-329-dead-code-ghost-scan/delivery.md`。缺一=未交付。
12. **干完即交付不等「继续」**：单轮交付制，编码→build→push→delivery→翻牌一气完成；遇阻断点落板（面板行内写清双假设+下一步），禁干一半无声消失。

监理窗口 · 签发完毕
