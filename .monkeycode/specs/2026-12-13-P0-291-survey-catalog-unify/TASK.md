# P0-291 勘测计费与候选同源（定向选表唯一出口）

签发：监理窗（兼施工）　日期：2026-12-13　单号：P0-291
甲方口径：17:12 报障（勘测报告"线缆13米×¥30=¥520"，13×40=520 双源错位）+17:17"计算出口到底有多少个"+18:07"修呀"。

## 背景（读码实证）
勘测页两条链各选各表：候选=brandAddons 定向链（287-290 已接）；计费=mergedAddonCatalog（getBrandAddonsWithOverrides（effectiveBrand，全集））——全集 find 同名材料命中排前的挚达五菱旧表（线缆 sp=40），候选显示电商表 30→"显示30算40"。

## 实现要求（锁定 useSurvey.ts 一处）
提取 addonSource useMemo（京东/万帮/电商/ZW/长城五档判定一次算定），mergedAddonCatalog 与 brandAddons 的 source 同吃 addonSource；默认分支（全集行为）零变化。

## 验收标准
1. build 三连过。
2. 金先生单 catalog 线缆=电商表 30→13×30=390（原 520）；宋连宇单（欧拉）catalog=长城表 23 项；比亚迪默认全集 619 项零变化。
3. 完工页/useScript/reconcile/orderCalc 零改动。

## 红线
禁碰 getBrandAddonsWithOverrides 内部/品牌判定函数本身/SurveyModal 渲染。
