# P0-299 地址缺区补全（零填写自动学习+静默标黄）· delivery

施工队窗口 交付 2026-12-20 ｜ 依据：specs/2026-12-20-P0-299/TASK.md（基线 main@eaf4d841，接单翻牌 7c94b0f 施工中后交付）｜ 分支 task/2026-12-20-P0-299-address-area

## 更新说明
地址缺区自动补全：系统从历史订单自动学习「小区→区」映射（零填写），新单地址「市后无区」且命中映射自动插区（安庆市凤凰山庄→安庆市宜秀区凤凰山庄）；学错的可在设置-小区区划里纠错（纠错优先于学习）；补不上的订单列表/详情静默标黄「地址缺区」，不弹窗不拦截。

## 载荷（恰 9 文件；红线全守：parser-engines L249 未碰/对账统计导出口径零动/无联网地理 API）
1. addressArea.ts（新）：纯函数唯一出口——extractAreaTriple/isAddressMissingArea/completeAreaWithHints（双入口同一出口）
2. addressAreaStore.ts（新）：localStorage 学习表（learnFromOrders 冲突取最近 createdAt / correct 纠错 / mergedHints 合并视图）+ completeAddressArea 便捷口
3. parser.ts：批量导入转换点过 completeAddressArea（解析入口）
4. useOrderForm.ts：submit 新建+编辑双分支过同一出口（表单入口）
5. App.tsx：启动 learnFromOrders（零填写自动学习触发点）
6. OrderCard.tsx：列表地址缺区静默标黄（黄底，无弹窗）
7. OrderDetail.tsx：详情地址缺区标黄+「地址缺区」字样
8. SettingsPage.tsx：菜单「小区区划」+ 只读列表 + 纠错输入块（不要求录入）
9. releaseNotes.ts：头插 P0-299

## 验收实证（runner esbuild+node，脱敏样例，13/13 全过）
1. 假映射样例：「测试市阳光小区」（无区）→ 自动补「测试区」，其余字符逐字不动 ✓
2. 已有完整区零变化：宜秀区/朝阳区/大观区多形态全不动 ✓
3. 补不上→标黄判定成立且流程不中断（不硬补）✓
4. 自动学习：3 条脱敏历史单（同小区两区冲突）→ 取最近一单「乙区」；新缺区单即补；设置页数据源=学习表（同 store）；纠错后 completeAddressArea 立即生效且 localStorage 持久 ✓
5. 修真 bug 两处：①store 便捷口误用 require（浏览器炸）→ 改静态 import；②缺区判定把「阳光小区」尾字"区"误判为行政区划 → 加 (小区|社区|园区|校区|街区)$ 排除。
6. build 三连过（前置→tsc 0 错→vite→后置）。

## 双断言
- 载荷恰 9 文件==任务书范围；parser-engines L249 区县补全/对账 matchLedger 剥离/统计导出口径/数据结构全零触碰。
- sha256（推送前本地，回拉可复对）：
- 5015f535ea2eed9ae1d82add2757bf7aada304db86b4487f9ce3cd1b6cb53727  src/shared/utils/addressArea.ts
- e96f131c6b2e2fc228f36e5f3bcdd33ae41fc19cb0a90c70cafc8356f8c4a801  src/stores/addressAreaStore.ts
- a428856ed7804a3e8bfd1fd85036621ec7ea1031f955f826046ad7ddf47ff0a1  src/lib/parser.ts
- b972031fd4184ab03d58f457842bbc0a716ae502b2904bc8cf157cf66cda3aab  src/features/order/hooks/useOrderForm.ts
- 9b743f234e7e9ef851a57a6a0b6a47e83f9d191939810ad1f2d64b8ff54d6002  src/App.tsx
- 3f8a9a3d27c8902ce0c50d60d4ea8a0de9041da7e9396f4faea749d594fd6608  src/features/order/components/OrderCard.tsx
- 5fc3c56809ec59e5e8165ad11ed799886d9d6d85601457cef4c0d8ae42e9f148  src/features/order/pages/OrderDetail.tsx
- 7a924bd5b39b1742ffd21fbd0cea5e6da80ca930b0dd4db430c6f0f94805e419  src/features/settings/pages/SettingsPage.tsx
- c05138608732f965aacbdc2201b3fb17b504ca2fe7b9865293391a57198fdf6d  src/constants/releaseNotes.ts

施工队窗口 · 交付完毕
