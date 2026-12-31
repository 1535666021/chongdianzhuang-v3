# 《施工队 · 任务书》P0-345 云端价目表同步（数据类更新免下载 APK）

施工队接单后第一步：依次读取 .monkeycode/MEMORY.md、.monkeycode/RULES.md、.monkeycode/PLAYBOOK.md、.monkeycode/WINDOW-SYNC.md 面板全行+本 TASK.md 全文（四读缺一不动手）。

- 仓库（双仓）：v3=github.com/1535666021/chongdianzhuang-v3（同步消费端+workflow 生成）；v5=github.com/1535666021/chongdianzhuang-v5（pricelists.json 载体仓，仅改 workflow 同步段）
- 访问姿势：GitHub Contents API，令牌=甲方签发 PAT（mask：ghp_…iFxc，向甲方索取）
- 基线：v3 main@cc959e8d57、v5 main@a11be2ce93（开工前 GET ref 复核）
- 分支：v3=task/2027-01-01-P0-345-cloud-pricelist-sync；v5=同名

## 需求（甲方 2027-01-01 06:43 令「都做」之第二项）

价目表=数据类，更新不该重下 APK（甲方原话："加了一个客户增项表就要重新下载，不能把部分资源下载下来直接装在APP里面吗"——能，数据走云端同步，代码才走 APK）。本单：价目表 JSON 上 jsDelivr 国内 CDN，APP 设置页一键同步，同步后增项入口立即用新表。

## 施工前必读实证

1. P0-343 刚落地（specs/2026-12-30-P0-343-suning-nissan-pricelist/delivery.md 必读）：内置价表 src/constants/addonPrice_suning_nissan.ts（31条唯一真相源）；唯一出口 src/shared/utils/channelPricelist.ts（isSuningNissanOrder/getChannelAddonMaterials/localStorage key=cdz_channel_pricelist_v1/load/save/clear）；设置页入口 src/features/settings/components/ChannelPricelistTool.tsx。
2. 检查源三源机制（src/shared/hooks/useVersionCheck.ts 2860da348e）：jsDelivr `cdn.jsdelivr.net/gh/1535666021/chongdianzhuang-v5@check/...` 主源已实证国内秒开+CORS 通过——本单载体放同分支同域。
3. v5 workflow 同步段现状（.github/workflows/build-apk.yml）：latest.json 生成+push check 分支+purge jsDelivr 的定式照抄。

## 实现要求

### v3 侧
A. **同源导出**：新增 npm script `export:pricelists`（node 脚本，禁引依赖）：从 src/constants/addonPrice_suning_nissan.ts 提取 31 条（import 或正则解析其一，脚本内注释说明），输出 specs/pricelists.json（或 build 旁路路径，施工自定但**必须进 git**）：`{"updatedAt":"<生成时ISO>","tables":{"苏宁日产":{"updatedAt":"...","items":[...31条同结构...]}}}`。
B. **同步消费**：channelPricelist.ts 加 `syncPricelistsFromCloud(): Promise<{ok:boolean; synced:string[]; message:string}>`：
   - fetch `https://cdn.jsdelivr.net/gh/1535666021/chongdianzhuang-v5@check/pricelists.json?ts=`+Date.now()（10s 超时，cache:no-store）；
   - 远端 tables 逐表与本地 cdz_channel_pricelist_v1 比对 updatedAt：远端新→覆盖写本地；本地没有但远端有→新增；全部处理完 save；
   - 远端条目结构校验（每项 name/unit/price 必填，price 数字>0），坏条目整表拒收并报 message；
   - 网络失败/解析失败→{ok:false,message:'同步失败，请稍后重试'}（诚实，禁静默成功）。
C. **UI**：ChannelPricelistTool.tsx 顶部加「从云端同步」按钮：点击→按钮转圈→结果显示 toast（成功=「已同步 N 张价目表」/失败=message）；同步后页面列表即时刷新。
D. **不自动后台同步**（手动按钮=可控可预期，甲方点头口径）；releaseNotes.ts 头部+1 条。

### v5 侧（仅 workflow）
E. build-apk.yml 在 latest.json 同步段后追加：跑 `npm run export:pricelists`（working-directory: app）→ 生成的 pricelists.json 走与 latest.json 相同的「commit push check 分支 + purge.jsdelivr.net」定式（purge URL=.../pricelists.json）。

## 验收标准（脱敏假数据）

1. `npm run export:pricelists` 产物与内置 31 条**逐条对拍 PASS**（name/unit/price 全同，写断言进 delivery）。
2. 改内置表一条价→重跑导出→JSON 变（同源实证）；改远端 JSON updatedAt→APP 点同步→localStorage 变→假单（预排含苏宁+日产）增项列表用新价。
3. 断网/坏 JSON 点同步→诚实失败提示，本地表不被污染。
4. 未命中单回归集零回归（P0-255/P0-343 假单 B/C）；npm run build 绿；v5 workflow YAML 语法校验过（actionlint 或肉眼三段式）。
5. delivery.md 落 specs/2027-01-01-P0-345-cloud-pricelist-sync/（含对拍断言输出+同步时序说明）。

## 红线

- 远端 JSON=唯一云端真相，但**内置 TS 表仍是离线兜底**；同步失败禁清空本地。
- 数字仍以 v3 内置表为源（防两源漂移：导出脚本=唯一生成口，禁手编 pricelists.json）。
- 真实订单/客户数据禁入仓；禁 force push main；部署归核验窗。

监理窗口 · 签发完毕@01-01 06:47