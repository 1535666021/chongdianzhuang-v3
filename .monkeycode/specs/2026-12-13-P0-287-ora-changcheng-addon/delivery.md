# P0-287 交付书：欧拉/坦克/长城单候选=长城增项表（图一21项）
任务书：口头令（甲方 2026-12-13"将图一客户增项表添加进去，图二这个平台这个品牌的"）
## 实证前置
图一 21 项经逐项 grep 核对**全部已存在**于 addonMaterialData_batch13_长城_西安领充_part1/2.ts——数据无需新录，病灶=品牌过滤：表 brand=长城，欧拉单按品牌取不到。
## 载荷（恰4文件）
- src/constants/addonPrice_changcheng.ts（新建 isChangchengOrder：欧拉/坦克/长城→true）
- src/features/order/components/MaterialPicker.tsx（Props+解构+catalog 过滤链+添加面板 brandName 四处）
- src/features/order/hooks/useCompletion.ts（findAddonMaterial target 链+import）
- src/features/order/pages/OrderComplete.tsx（import+showChangchengTemplate 传参）
## 机制（与挚达/五菱专用候选同款）
欧拉/坦克/长城单点"添加材料"→候选一键切到长城表（图一 21 项：电缆三规格40/50/60、电缆升级300/600、四种路面开挖、铺砖、墙体开孔、桥架、断路器2P/4P、单相电表、立柱、高空作业、额外上门等）；完工页按表价预填（P0-284-R1 同源）。
## 自查实证
1. 结构对照：四处改动与 showZhidaTemplate 机制逐行同构。
2. 修复记录：施工笔误把 OrderComplete 原 prop 名改错（showZhidaWulingTemplate），build TS2322 拦下已改回——以 build 三连为闸。
3. tsc 0 错误 / vite ✓ / build-check 前置+后置通过。
4. 越界自查：挚达/万帮/京东模板与全量路径零改动。
