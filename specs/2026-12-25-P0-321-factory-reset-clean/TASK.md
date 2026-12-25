# 施工队 · 任务书 P0-321 恢复出厂设置删不净根治

> **首令（甲方 12-24 22:09 令）：先读记忆指令，读完再动手。** 本窗为施工窗——第一步依次读 `.monkeycode/MEMORY.md` → `RULES.md` → `PLAYBOOK.md` → `WINDOW-SYNC.md` 当前任务面板全行 → 本 TASK.md 全文，并读交接纪律（记忆 window-handshake「施工队固定动作清单」节），确认自己名下面板行后再动手；首单先做网络三级自证（细节=WINDOW-SYNC 双窗纪律⑤，仅首次）。
> **仓库地址与访问姿势**：仓库=github.com/1535666021/chongdianzhuang-v3（main）；访问姿势=GitHub contents API（禁直连 raw）；令牌=甲方在任务消息下附「令牌，可重复使用」，env 注入即用、禁明文回显、用后不留痕；环境上下文统一读 `.monkeycode/CONTEXT.md`。基线=发书时点 main HEAD（实况 29e9788b0）。

## 一、需求（甲方 12-25 08:29 真机报障）
恢复出厂设置（"删除全部"）后，预约页和已完成页总会漏一批"删不掉"的单——**删了又来**。

## 二、根因（监理已全链实证，施工逐步复核）
1. **演示单重生（主因）**：`RestoreFactory.tsx` 只删 `cdz_v3_` 前缀键 → 页面重载 → `orderStore.ts:36-47` `loadInitialOrders` 发现 `cdz_v3_orders_list` 为空 → **自动生成演示订单并持久化**（代码注释原文："首次（无历史数据）时生成演示订单并持久化，避免空列表无法体验筛选功能"）→ `seedOrders.ts:131` 演示单覆盖 `['待办','已预约','已完成']` 三状态（id 前缀 `seed_`）→ 三页出现"漏网单"，单个删得掉，但每次出厂后自动重生
2. **清除范围漏网（次因）**：`RestoreFactory.tsx` 前缀 `cdz_v3_` 漏掉 40+ 个 `cdz_` 系键：迁移锁 `cdz_data_version`、旧库 `cdz_orders`、旧版 15 个历史键（`orders`/`appointmentOrders`/`completedOrders`…`legacyReader.ts:13-29`）、脚本 `cdz_scripts_v1`、成本表 `cdz_cost_mapping_v1`、查更状态 `cdz_update_state_v1` 等——出厂不彻底，老数据/旧锁全残留

## 三、修复件
1. **出厂后禁再生演示单**：修法自定（如 factory-reset 标记键让 `loadInitialOrders` 返回空数组，或 seed 改为一次性安装门禁且出厂时清该门禁）——红线=正常首次安装的空库引导文案/空态不动，只杀"出厂后重生"
2. **清除范围补全**：出厂清除 = `cdz_`（含 `cdz_v3_`）全量 + 无 `cdz` 前缀的本仓历史键（legacyReader 15 键）或明确白名单（如 `cdz-v3-backup` 备份键由甲方裁定留/清）；二次确认文案如实更新

## 四、红线
- 禁动订单正常增删改/导入流；禁动 `.github/workflows`
- 真实订单数据禁测试，脱敏假数据；单分支交付；本地 build 通过
- 此 bug 浏览器 V3 同源码共存——属数据层 bug 修正，两头生效（甲方已知情）

## 五、交付三件套 + 验收
- task 分支 push + 分支内 delivery.md + 看板翻牌「已交付待验」
- delivery 必附断言：①出厂一次后三页（首页/已预约/已完成）订单数=0 且 seed 前缀单不存在 ②连续出厂两次结果一致（不重生）③清除后 localStorage 键清单对拍=白名单外零残留 ④正常新增/导入/删除/回收站流零影响（回归）⑤build 三连过
—— 监理窗口 · 签发完毕