# P0-317 打回令 return-R1（监理裁定 · 2026-12-24 21:56）

## 缺件清单（对拍最新任务书 vs delivery 覆盖）
- **缺件=第六节「chunk-load 自愈 guard」整体未实现**：delivery 全文 `chunk-load`/`preloadError`/`自动 reload` 零覆盖。
  要求件（书第六节）：①vite 动态 import 挂 `vite:preloadError`→preventDefault+reload 一次 ②index.html 内联捕获阶段 error 监听兜静态主包 404 ③sessionStorage 防循环标记。
  该件为"防-拦-自愈"三层中的自愈层，是根治"资源 404 几小时不可用"的关键件，**缺此件=根治不成立**。

## 原因注记
任务书 21:36 签发后监理于 21:45/21:46 两次增补（全网取证+双禁审计），施工队开工后未同步最新书，致第六节遗漏。施工队以后接单施工中若任务书有增补 commit，交付前必读最新版全文再交（增补识别法：specs 目录 TASK.md 的 commit 历史）。

## 重交要求
补齐第六节三件（①②③），delivery 增补对应断言（模拟资源 404→guard 触发一次 reload→防循环标记生效不二次 reload）。
其余四件套+第七节不动，核验窗按最新书全量复验。
—— 监理窗口
