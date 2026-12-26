# P0-288 交付书：挚达电商 0 米套包增项表（29 项）+候选分流
任务来源：甲方 2026-12-13"第一个是订单（金先生 挚达电商 0米套包），第二个是他的价格表（挚达官方安装增项收费标准明细）"——后确认"这个是挚达的，0米套包的价格表"。
## 实证前置
既有 addonPrice_zhida_wuling.ts（挚达/五菱表）价格体系不同（zw-01 线缆40/米 vs 本表30/米）——确属新表，照图誊录。
## 载荷（恰5文件）
- src/constants/addonPrice_zhida_ecommerce.ts（新建：29 项 AddonPriceItem + isZhidaEcommerceOrder 判定 平台挚达+米数0）
- src/constants/materialData.ts（候选聚合）
- src/features/order/hooks/useCompletion.ts（findAddonMaterialBrandKey 分流+两处调用点）
- src/features/order/components/MaterialPicker.tsx（zhidaEcommerce prop+候选分流+面板品牌名）
- src/features/order/pages/OrderComplete.tsx（传参）
## 数据（照图二三，含税价=客户价，costPrice 暂 0 待甲方补）
线缆 3*6/10/16mm²=30/48/65；5*6/10/16mm²=48/70/115（米）；漏保单相7KW/三相11/21KW=70/100/150（个）；套管升级 JDG025/032=7/13（米）；套餐内升级 3*6升3*10=18、5*6升5*10=22（米）；桥架 45（米）；立柱/保护箱安装费 50（项）；立柱混凝土基础 250（个）；土路/水泥/承重水泥/砖面/沥青开挖=40/100/150/100/250（米）；开孔 100（个）；开槽 50（米）；吊筋 20（根）；接地 150（次）；高空 40（米）；更换漏保单相/三相=300/450（个）；特殊地点 0（面议）。
## 自查实证
1. 命名红线：线缆类用"线缆"避开 电缆/PVC/YJV 关键词（防 isFreeQuotaMaterial 误判），与 zw 表同规。
2. 分流：挚达+0米单→候选=本表 29 项按表价预填；其余挚达/五菱单→原 zw 表；非挚达单零影响。
3. 施工记录：曾被 TS 三次拦截（解构插错/interface 未闭合/声明重复）全部实证修复——build 三连为闸。
4. tsc 0 错误 / vite ✓ / build-check 前置+后置通过。
5. /tmp 工作区两次丢失，全部改动按对话记录精确重放，逐文件断言核对。
