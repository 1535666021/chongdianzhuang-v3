# P0-316 · delivery（话术自布线口径：变量层+默认模板+存量迁移三件套）

分支：task/2026-12-24-P0-316-self-wiring-script @b4232b25c055（基线=最新 main 7d90b06ba4，单 commit）
diff 范围=3 文件：features/order/hooks/useScript.ts + constants/scripts.ts + shared/storage/scriptStorage.ts，0 越界

## 三件套
1. **变量层**：`cableDistanceText`（勘测/布线距离语境）与 `actualCableText`（完工语境）——`survey.wiringParty==='客户自布线'` 时输出「客户自布线」；否则与非自布线渲染**逐字一致**（无 survey 老单 cableDistance 空串行为亦逐字保留）。
2. **默认模板**：书载 7 处+实扫新增 3 处（L46 布线距离空格句/L115-116/L167/220/267），共 **10 处**旧米数句式全升级走新变量（漏一处=打回红线守住）。
3. **存量迁移**：`upgradeLegacyWiringTemplates` 五正则（使用电缆/线缆/电缆米/布线距离空格+无空格变体）挂 readAll——存量用户 localStorage 模板启动自愈升级，有旧句式才写回+console 留痕，**幂等**（二次读取零改写实证）。

## 三单样本话术对拍（13 项 node 测试全过）
① **客户自布线单**（勘测+完工两套）：变量=「客户自布线」；完工话术含「安装详情：线缆 客户自布线」零「线缆 0 米」残句；勘测话术「材料预估：…电缆客户自布线」「布线客户自布线，超出套餐…」零残句。
② **我方布线单**（cableDistance=25）：渲染「安装详情：线缆 25 米」与旧句式逐字相同。
③ **无 survey 老单**：新旧模板渲染对拍「安装详情：线缆  米」完全一致（空串既有行为零变化）。
④ **存量迁移**：4 类旧句式模板全部升级；二次 getAll 零改写（幂等实证）。

## build 三连
`npm run build` exit=0，invariants 7/7，[BUILD CHECK] 后置通过。

## 双断言
① diff=3 文件全在书内（useScript 变量层/scripts 模板+变量表/scriptStorage 迁移）；② 回拉 sha256==本地 3/3。

## 红线自守
wiringParty 字段定义与 OrderDetailInfoSections 渲染零触碰；费用/米数计算逻辑零触碰；单 commit 含书号；无真实数据；未动 main/未合并/禁部署，等核验。
