# P0-279 交付书：tab 粘贴分列守卫+备注关键词扫描（导入识别修复）
任务书：.monkeycode/specs/2026-12-10-P0-279-tab-column-fix/TASK.md
## 路径勘误说明
任务书 A 条落点写 parser-stream.ts，实锤勘误：两样本单号为纯数字，isStreamTableRow 要求 D/HW 头 → 实际走 parseBlock→parseFlowBlock；守卫已按实况落在 parseBlock 最上游（parser-engines.ts），方案精神与验收不变。
## 载荷（与任务书范围一致，恰2代码文件）
- src/lib/parser-engines.ts（tryTabColumnParse 守卫+parseBlock 接入+vinG 边界，+63/-2）
- src/constants/brands.ts（BRAND_MAP 加 '广丰':'丰田'，+1）
## 自查实证清单
1. 两样本逐字段（tsx 实跑）：
   - 陈尚节单：orderNo/姓名/电话/地址全对；品牌=丰田（广丰归正）；pileName=挚达D款；installMode=壁挂；平台=空（挚达不再被抢）；VIN=LVGFC1E73TG008308（17位带边界）；meterStatus=已安装；vehicleModel 空（不再"地面"）。
   - 潘昭单：姓名=潘昭（不再"晶要"）；电话/地址无 tab 污染；品牌=奇瑞；车型=QQ（不再"801"）；平台=苏宁；VIN=空（20位 MP 编号不再截）；壁挂/电表已安装。
2. 零误杀回归：3 条无 \t 历史格式样本（KV/纯文本/D头），新旧 parseBlock 输出 3/3 IDENTICAL（守卫列语义校验严格，不过即落原路径）。
3. tsc 0 错误 / vite ✓ / build-check 前置+后置通过；precache 27 项+dist/sw.js 生成正常。
4. 越界自查：parseBlockLegacy/parseFlowBlock/KV/万帮/万联各引擎零改动；无新目录；测试残留（t2-t5.ts/old-engines）已清理未入提交。
## 复验要点
① 两条样本按任务书验收逐字段对（上方第1条）；② 无 tab 历史样本零变化（第2条）；③ build 三连。
