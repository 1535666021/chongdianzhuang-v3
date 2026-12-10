═══════════════════════════════════════
施工队 · 任务书
═══════════════════════════════════════

施工队接单后第一步：依次读取 .monkeycode/MEMORY.md、.monkeycode/RULES.md、.monkeycode/PLAYBOOK.md（三读，缺一不动手），确认目录规范、接口约定、红线约束与历史教训后再编码。

单号：P0-281
问题：保存（勘测/完工）后点击订单卡片姓名行复制无反应，必须刷新页面才恢复。

根因（监理全链对拍实证）：
1. 列表超 100 单启用虚拟滚动（P0-146，VIRTUAL_THRESHOLD=100）；保存后卡片高度变化（完工小字区 1行→2行 P0-273、勘测信息行），useVirtualRows 重算各卡 top；
2. useVirtualRows.ts 无滚动锚定——行高变化重排后，window.scrollY 未补偿，视口内容与绝对定位卡片错位（点击坐标落空在空隙/它卡），完全无反应；
3. 刷新后全量重测+滚动归位即恢复。单量过阈值前（<100）不启用窗口化，故"以前好好的"。

实现要求（锁定一处 hook，只增不改）：
A. src/features/order/hooks/useVirtualRows.ts 加滚动锚定：
   ① 新增 anchorRef 与 rowsRef（rows 最新快照，供 measure 同步读取，避免闭包陈旧）；
   ② measure 检测到行高变化（>1px）回写前：若未锚定，捕获视口第一可视行（key/top/当前 scrollY）存入 anchorRef；
   ③ 新增 useLayoutEffect（依赖 rows）：若 anchorRef 有值，找到该行新 top，delta = 新top-旧top，|delta|>0.5 时 window.scrollTo(0, 原scrollY+delta)，随后清除锚点。
   渲染结构/DOM/窗口化逻辑一行不动。

边界与红线：
- 只改 useVirtualRows.ts；禁止碰 OrderCard/OrderList 渲染、虚拟阈值、P0-269 长按逻辑。
- 本地 build 通过；测试脱敏；单轮交付；任何位置不得出现令牌/密钥明文；不含部署。

验收标准：
1. 本地 build（npm run build）通过。
2. 代码走查：锚定捕获在 setVersion 之前；补偿在 useLayoutEffect（DOM 提交后同步执行，无闪烁）；锚点一次性消费。
3. 行高不变时锚点不触发（无多余滚动）；行高变化时视口首行内容保持不动。
4. 低于阈值（<100 单）全渲染路径零变化。
