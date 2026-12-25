《施工队 · 任务书 P0-326》V5 重建总纲书（对标美团级 APP 体验）

【首令】①读 MEMORY.md ②读 RULES.md ③读 PLAYBOOK.md ④读 .monkeycode/WINDOW-SYNC.md 面板找本行 ⑤读本 TASK.md。禁凭记忆施工；动仓前查实况；网络三级自证首单必做。
【仓库】v3=github.com/1535666021/chongdianzhuang-v3（main）；v5=github.com/1535666021/chongdianzhuang-v5（监理已建，同令牌可写）。均走 Contents API，禁直连 raw。

一、需求（甲方 12-26 07:52 三连令：体验全要/323 并入/正式签名+CI 归本）
对照美团等大型 APP，把 V5 重建成正式 APP 工程，UI 一并对标美化。

二、总纲分期（严格按序）
【第一程·v3 仓】（等 P0-324 合并后开工）：
  件1 体验 8 项（全部在 src 施工，PWA 同步生效=同源双端同美，明示条款）：
    1 启动速度冷启秒开（骨架屏 SLA 优化）；
    2 启动屏品牌化（新 logo 屏替换灰底转圈，与件3 图标联动）；
    3 沉浸式状态栏（页面顶到刘海，去灰条）；
    4 页面转场动画（Tab 切换/进出滑动过渡）；
    5 卡片视觉升级（阴影/圆角/排版收紧）；
    6 全局字体排版层级统一；
    7 下拉刷新+长按快捷手势；
    8 图标设计件：AI 生成 3 版候选（蓝底白图/桩+扳手双元素）→甲方挑 1 版→SVG 重绘→1024/512/192/144/72 全套进包；K3 出图方向由监理补发。
  件2 v3 撤壳：删 android/、capacitor 配置、package.json 壳依赖；__APP_SHELL__ 开关留 src（PWA 零影响）。
【第二程·v5 仓】：
  件3 v5 建仓：android/ 壳迁入、capacitor.config（appId 不变）。
  件4 CI 一键出包：GitHub Actions=拉 v3 main→build（注入 __APP_SHELL__=true）→cap sync→APK 挂 Release。
  件5 正式签名（原 325 件3 划归本书）：keytool 正式 keystore，密码随机、文件挂 Release 附件、密码单独通道给甲方，禁入任何仓。正式包必须含 324（删树+地址）+325（导出+导入）全部成果。

三、根因
APK=debug 签名手工包、壳与 PWA 同仓、UI 网页感重（P0-319 应急产物）；V5 空仓待用。

四、红线
①v5 禁拷 v3 任何业务源码；②体验件全在 src，禁用 __APP_SHELL__ 做双端分样式（双端同美）；③正式包禁在 324 合并前构建；④keystore/密码令牌安全铁律；⑤324/325 在途未合并前，本书只做件8 图标设计件（不依赖）；⑥施工期增补=同一动作刷新面板行内文本。

五、交付三件套+验收
分支 task/2026-12-26-P0-326-v5-rebuild（v3）+ v5 仓 main 直建（附 workflow）；delivery.md（8 项体验逐项前后对照截图+图标 3 版候选图+正式包 jarsigner 验证+四步导数据演练）。
验收：8 项体验逐条甲方肉眼过；PWA 构建零报错且行为无回归；v5 CI 一键出包成功；正式包签名=正式 keystore；飞行模式冷启正常。

监理窗口 · 签发完毕