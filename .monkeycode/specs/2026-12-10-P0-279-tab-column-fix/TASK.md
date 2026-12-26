═══════════════════════════════════════
施工队 · 任务书
═══════════════════════════════════════

施工队接单后第一步：依次读取 .monkeycode/MEMORY.md、.monkeycode/RULES.md、.monkeycode/PLAYBOOK.md（三读，缺一不动手），确认目录规范、接口约定、红线约束与历史教训后再编码。

单号：P0-279
问题：粗放粘贴（tab 分隔单行）导入时字段全错位。两条脱敏样本实证（tsx 实跑 parseOrderTextDetailed）：
- 陈尚节单：vehicleModel="地面"（错填）、brandName 空、pileName 空、installMode 空、platformName="挚达"（被平台抢走）；
- 潘昭单：customerName="晶要"（真名"潘昭"就在第2列）、vehicleModel="801"（日期尾巴当车型）、address 被 tab 内容污染、vin="MP253215294407369"（20 位苏宁工单号被当 VIN 截 17 位）。

根因（三级对拍实证）：
1. 分发层：tab 单行 → parseStreamTableRow（parser-stream.ts），其用 STREAM_TOKEN_SPLIT_RE 空白切词，无列语义——列全错位；
2. 识别层：姓名字段靠 NAME_EXCLUDE_RE 排除词表，词表外即漏（"晶要"）；车型接受纯数字 token（"801"）；VIN_SEARCH_RE 在 20 位合法字符串中命中 17 位子串；
3. 词表层：备注关键词无认领通道——地面/壁挂不填 installMode；"挚达"被 P0195_GLUED_PLATFORM_RE 抢为平台（parser-core L115）；BRAND_MAP 无"广丰"。

实现要求（锁定三文件，只增不改守卫，禁误杀既有格式）：
A. parser-stream.ts 入口前置分列守卫（最高优先级，只增不改）：
   block 含 	 时 → split('	')：第1列→orderNo、第2列→customerName（trim）、第3列→phone（extractPhone 校验）、第4列→address（cleanAddressText）；第5列起 join(' ') 得 remarkText 走 B 关键词扫描；原空白切词路径对无 	 块零影响。
B. remarkText 关键词扫描（parser-stream.ts 新增纯函数，只增不改）：
   ① installMode：含"壁挂"→'壁挂'；否则含"地面"→'地面'（词命中即填，且这些词从此不得进车型候选——车型防污染一并生效）；
   ② 桩品牌/型号：PILE_BRAND_KEYWORDS 扫 remarkText（"挚达"命中→桩品牌挚达）；"挚达"命中且含"D款"→pileName='挚达D款'（D款命中但无品牌前缀→仅记 remark，不猜品牌）；
   ③ 车辆品牌补充：remarkText 含"广丰"且 brandName 空→'丰田'；
   ④ meterStatus：P0195_METER_RE 现有口径对 remarkText 复用（已安装 ✓ 不动）。
C. parser-core.ts 两处只增不改：
   ① VIN_SEARCH_RE 加边界：`(?<![A-HJ-NPR-Z0-9])` 前缀 + `(?![A-HJ-NPR-Z0-9])` 后缀——20 位 MP 编号不再被截 17 位（17 位真 VIN 前后紧邻合法字符时不再误命中）；
   ② BRAND_MAP（constants/brands.ts）加键 '广丰': '丰田'。

边界与红线：
- 只增不改：A/B 为新增守卫与纯函数，无 	 块/既有 KV/万帮/万联/流式路径行为零变化（P0-219 只增不改铁律）；C① 为边界增强，既有 17 位 VIN 样例回归不得退化。
- 禁猜：D款单独出现（无挚达）不推品牌；双安装词按壁挂优先；功率/米数无数据不编。
- 交付物：两条样本的解析输出打印（tsx 实跑）附 delivery；本地 build 通过；单轮交付；任何位置不得出现令牌/密钥明文；不含部署。

验收标准（两条样本逐字段）：
1. 陈尚节单：orderNo=2061350621306298370、customerName=陈尚节、phone=15555699600、address=安徽省安庆市潜山市黄柏镇袁桂村陈屋组、vin=LVGFC1E73TG008308、brandName=丰田（广丰归正）、pileName=挚达D款、installMode=壁挂、meterStatus=已安装、vehicleModel 不得为"地面"（空或备注内真实车型）。
2. 潘昭单：customerName=潘昭、phone=15755131801、address=…38号、brandName=奇瑞、vehicleModel=QQ、platformName=苏宁、installMode=壁挂、vin 空（MP 编号归 remark）、meterStatus=已安装。
3. 本地 build（npm run build）通过；无 	 历史样例（走原路径）解析结果零变化（取 2 条既有格式样本回归对照）。
═══════════════════════════════════════
