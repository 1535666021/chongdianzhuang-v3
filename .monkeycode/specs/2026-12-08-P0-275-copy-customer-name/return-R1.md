# P0-275 打回令 R1

签发：核验窗　日期：2026-12-08
单号：P0-275（姓名行复制纯客户姓名）
结论：打回。返工后重新交付，重新走待验流程。

## 不符项（致命）
1. **越界回滚 P0-274 载荷（违红线）**：5b76df5 将 P0-274 @c165996 刚交付的 copyToClipboard 三层兜底（write/legacy含focus/400ms重试）整体回滚为旧双通道版（input.select() 无 focus、无重试）。证据：compare c165996...5b76df5 的 OrderCard.tsx patch 前半段——删除 write/legacy/重试整段（-14 行），恢复旧 input 实现（+10 行）。任务书红线明令「copyToClipboard 本体（P0-274 三层兜底）零触碰」，验收标准 4 要求「P0-274 三层兜底未受损」——双违。
2. 后果：P0-274 修复（首开复制失效）在 main HEAD 名存实亡；此刻部署=把回退状态上线。核验窗已拦停部署。

## 任务书 A 本体（正确部分，返工须原样保留）
- nameText = (order.customerName || '').trim() || identityText ✓
- header onClick → copyToClipboard(nameText, `已复制：${nameText}`) ✓
- 两处 handleLongPressStart(identityText) → (nameText) ✓
- 空姓名退化 identityText 守 P0-101 ✓

## 返工要求（锁定）
A. 在 main 现状（fc42a7c）基础上，仅把 copyToClipboard 恢复为 P0-274 @c165996 三层兜底版本（write/legacy含focus+setSelectionRange/400ms重试一次），其余一律不动。
B. 恢复后 diff 面应=「P0-274 函数体 + nameText 三调用点」共存版本；禁止再碰 copyToClipboard 结构。
C. 交付带 delivery.md + 看板翻牌；本单重新待验，复验重点=双修复共存实证（275 三调用点 + 274 三层兜底同文件并立）。

## 备注
- 责任界定：nameText 三处调用点改动本身逐字吻合任务书，打回仅针对 copyToClipboard 回滚笔；系基于过期文件覆盖所致，非语义错误。
- P0-274 与 P0-275 同一文件强耦合，建议施工队以 c165996 为基线重做 275 的三行调用点替换。
