# 《施工队 · 交付书》P0-269 长按复制手势激活失效

- 仓库：1535666021/chongdianzhuang-v3
- 交付分支：task/P0-269-longpress-copy（基线=main 现 HEAD；核验窗合并/部署）
- 交付引用：.monkeycode/specs/2026-11-28-P0-269-longpress-copy/TASK.md（含 11-29 增补）

## 载荷（3 文件）
| 文件 | 动作 |
| --- | --- |
| src/features/order/components/OrderCard.tsx | 五补丁：①`pendingCopyTextRef` 新增；②**B** 定时器只置位（fired+500ms 震动），复制挪 `handleLongPressEnd`（touchend/mouseup）执行，全部热点 end handler 换用（0 残留 `clearLongPressTimer` 实证）；③**C** `copyToClipboard` 双通道皆败弹 `toast.error('复制失败，请重试')`，成功才 toast+震；④**增补** 主联系人电话/单一电话/地址高德/复制水印按钮 click 全加 `longPressFiredRef` 消费守卫（头部原有）；⑤**D** 震感保留成功路径 |
| src/constants/releaseNotes.ts | 头部 1 条 |
| 本书 | — |

## 自查实证（对应 269+增补验收逐条）
1. 长按激活：按压 500ms 震动反馈，松手才复制（代码面：copy 唯一调用点在 handleLongPressEnd+copyToClipboard，grep 实证无第二处）
2. 失败可见：execCommand+clipboard 双败路径弹红条，不再静默（copyToClipboard 重构全展示）
3. 不误触：四热点 click 守卫 pattern 与头部既有 P0-101 一致；守卫先消费后放行
4. 其他长按区（手机/地址/联系人/水印）全部核验过：均有 start/end/守卫三件套（逐热点 grep 行号实证）
5. build：tsc 0 + vite + `[BUILD CHECK] 后置检查通过`
6. 边界：复制内容/水印格式/其余组件零改动；navigator.clipboard 优先、execCommand 兜底顺序保持

## 复验指引（脱敏冒烟）
- 长按单号 500ms 松手：震动→toast「已复制：CDZ-xxx」；复制板有值
- 长按后立即松手（未 500ms）：无复制无 toast（未激活）
- 长按电话后松手：复制电话，**不跳拨号盘**（守卫消费）
- DevTools 断网+禁 clipboard 模拟失败：toast 红条「复制失败，请重试」

## 教训/避坑
- 「定时器内做副作用」是手势类 bug 高发源——置位与执行分离（B 模式）可复用到一切长按交互
- /tmp 跨轮被卷致补丁两次重放——单轮内完成「改→build→推」铁律再证
