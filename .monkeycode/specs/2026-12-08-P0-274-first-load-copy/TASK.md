═══════════════════════════════════════
施工队 · 任务书
═══════════════════════════════════════

施工队接单后第一步：依次读取 .monkeycode/MEMORY.md、.monkeycode/RULES.md、.monkeycode/PLAYBOOK.md（三读，缺一不动手），确认目录规范、接口约定、红线约束与历史教训后再编码。

单号：P0-274
问题：每次发版后首次加载，点复制名字/电话号码/复制水印均无反应；刷新一次后恢复正常。

根因（监理全链对拍实证）：
1. public/sw.js：install 事件 self.skipWaiting() + activate 事件 self.clients.claim()——新 SW 安装完成立即激活并夺管当前已打开页面。
2. src/main.tsx：SW 于 window load 后注册——首次打开时页面已渲染可交互，此刻正值新 SW 下载→激活→claim 夺管的竞态窗口。
3. src/features/order/components/OrderCard.tsx L82-106 copyToClipboard：首调 navigator.clipboard.writeText 恰落在 claim 竞态窗口时失败；fallback 为 input.select() 缺 focus()（Android Chrome 下 execCommand 必需），双通道首败后仅弹错无重试。
4. claim 每版只发生一次，刷新后管道稳定故恢复——与"首次必现、刷新即好"吻合。

实现要求（锁定一处函数）：
A. OrderCard.tsx copyToClipboard 改三层兜底：
   ① write = async () => { try { await navigator.clipboard.writeText(text); return true } catch { return false } }
   ② legacy = () => { textarea（非 input）+ style 固定定位透明 + append + focus() + select() + setSelectionRange(0, len) + execCommand('copy') + remove }（补 focus 是 Android 必需）
   ③ 主败→legacy；仍败→await 400ms 后重试 write 一次（claim 竞态自愈）；终败 toast.error('复制失败，请重试')（P0-269-C 可见性保留）；成功 toast.success + hapticVibrate 不变。
   姓名点按（L171）、长按（handleLongPressEnd）、复制水印（L341）三调用点零改动。

边界与红线：
- 只改 copyToClipboard 一个函数；禁止碰长按/点按事件结构、禁止碰 SW 注册与 sw.js（claim 是 P0-099 打开即新版的设计，不动）。
- RawTextModal/SurveyModal 等其它 writeText 调用点不在本单范围（同风险后续单跟进）。
- 本地 build 通过；测试脱敏；单轮交付；任何位置不得出现令牌/密钥明文。

验收标准：
1. 本地 build（npm run build）通过。
2. 代码走查：三层兜底顺序正确；legacy 含 focus()；重试仅一次、间隔 400ms。
3. 复制成功路径 toast+震动与现状一致；失败可见性不降级。
