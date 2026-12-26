# P0-279-R1 补充：守卫增强（新样本李友来驱动）
打回令：return-R1.md；补充动因：甲方真机样本（D头单号 tab 粘贴，线上旧版红一片）
## 增量（仍恰1文件 parser-engines.ts）
- import BRAND_MAP；item.powerKw=POWER_RE 抓备注功率（7KW→7）；
- 备注品牌词扫描由"广丰/奇瑞两条特例"升级为 BRAND_MAP 全键扫描（五菱/奇瑞/广丰→丰田 等统一覆盖）。
## 三样本回归自证（tsx 实跑，全对）
1. 李友来：brand=五菱 / pile=挚达 / kw=7 / mode=壁挂 / vin=LK6ADAE32TB326188 / meter=已安装；meters 空=原文无米数（缺米数红为真实缺数据，不属识别缺陷）。
2. 陈尚节：丰田/挚达D款/壁挂/VIN ✓ 零退化。
3. 潘昭：奇瑞/QQ/苏宁/vin 空 ✓ 零退化。
4. tsc 0 错误 / vite ✓ / build-check 后置通过。
