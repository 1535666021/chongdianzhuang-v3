# P0-288 勘测页辅材候选=长城表（欧拉/坦克）

签发：监理窗（兼施工）　日期：2026-12-13　单号：P0-288
甲方口径：16:40 真机报障（宋连宇单勘测弹窗辅材"0种可选"）+16:46 确认"价格表（图一）就是宋连宇这单的"。

## 背景（读码实证）
勘测弹窗"（N种可选）"唯一源=useSurvey.brandAddons（L104-142）。品牌定向：京东→JD表/万帮→万帮吉利表/挚达五菱→ZW表/默认→品牌名双向匹配过滤。欧拉/坦克单走默认：表内无"欧拉"品牌项→0 项；P0-240 全量兜底要求非硬编码品牌→欧拉是硬编码品牌→兜底不触发→**0 种可选**。P0-287 只接完工页四文件，勘测页链未碰。

## 实现要求（锁定一处）
useSurvey.brandAddons 定向链加一档（isZhidaWulingOrder 分支之后、默认 IIFE 之前）：
`: isChangchengOrder(order.brandName) ? addonMaterialsData.filter((m) => m.brand === '长城') : ...`
- isChangchengOrder import 自 '@/constants/addonPrice_changcheng'（P0-287 建）；
- 京东/万帮/挚达/默认分支零改动（品牌互斥，顺序无冲突）；
- 完工页链（P0-287 四文件）零改动。

## 验收标准
1. 本地 build 三连过。
2. 欧拉/坦克/长城单勘测弹窗辅材候选=brand'长城'23 项（与完工页同源同数）。
3. 比亚迪/挚达等其它品牌勘测候选零变化。
4. diff 恰 useSurvey.ts 一处（import+分支）。

## 红线
禁碰完工页链/其它定向分支/P0-240 兜底逻辑。
