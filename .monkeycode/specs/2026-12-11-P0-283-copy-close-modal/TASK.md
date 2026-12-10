═══════════════════════════════════════
施工队 · 任务书
═══════════════════════════════════════

施工队接单后第一步：依次读取 .monkeycode/MEMORY.md、.monkeycode/RULES.md、.monkeycode/PLAYBOOK.md（三读，缺一不动手），确认目录规范、接口约定、红线约束与历史教训后再编码。

单号：P0-283
问题：原始记录弹窗点"复制原文"成功后弹窗仍开着，需再点一次关闭。甲方要求：复制成功直接关弹窗。

实证（渲染位已核对 HEAD）：src/shared/components/RawTextModal.tsx（P0-151-R1 全 App 唯一原始记录弹窗）——copy() 成功仅 toast.success，无 onClose。

实现要求（锁定一处一行）：
A. RawTextModal.tsx copy()：toast.success('原文已复制') 后追加 onClose() // P0-283。失败路径（toast.error）不关窗。onClick 冒泡/遮罩关闭逻辑零改动。

边界与红线：
- 只改这一行；本地 build 通过；单轮交付；任何位置不得出现令牌/密钥明文；不含部署。

验收标准：
1. build 通过。2. 复制成功→toast+弹窗即关；复制失败→弹窗保留+错误提示；点遮罩/X/关闭按钮行为不变。
