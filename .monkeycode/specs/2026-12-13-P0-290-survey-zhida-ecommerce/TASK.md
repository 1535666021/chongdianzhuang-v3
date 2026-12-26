# P0-290 勘测页辅材候选=挚达电商表（0米套包）

签发：监理窗（兼施工）　日期：2026-12-13　单号：P0-290
甲方口径：17:03「别忘了勘测页」——P0-289（电商表）只接完工页，勘测页链同 P0-287 缺口。

## 实现要求（锁定一处）
useSurvey.brandAddons 定向链加电商档，**必须置于 isZhidaWulingOrder 档之前**（金先生单平台="挚达电商"会先命中 ZW 判定，顺序错则错出 ZW 表）：
`: isZhidaEcommerceOrder(order.brandName, order.platformName || order.platform, order.packageMeters) ? addonMaterialsData.filter((m) => m.brand === '挚达电商') : ...`
- import isZhidaEcommerceOrder（P0-289 建）；
- 京东/万帮/ZW/长城（P0-288）/默认/P0-240 兜底零改动。

## 验收标准
1. 本地 build 三连过。
2. 金先生单（挚达电商+0米）勘测候选=29 项电商表；普通挚达五菱单（非0米）勘测候选=原 zw 表零变化。
3. 欧拉/坦克勘测候选=长城表（P0-288）零变化。

## 红线
同 P0-288：禁碰完工页链/其它定向分支/兜底逻辑。
