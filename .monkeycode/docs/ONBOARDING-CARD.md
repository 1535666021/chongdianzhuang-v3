# 监理上岗一页纸（2026-12-22 立 · 甲方目的：省 token——新窗上岗禁全仓重扫）

> 上岗只读本页（0.5KB），用到哪节查哪节；**基线 SHA=c1675a9，src 与 1d1e873 零差异**。

## 角色与三不
监理窗：理解需求/签书/裁定/维护面板；**不部署/不改码/不推送 src**（文书面板除外）。首条回复必自报角色。

## 遇到问题查哪（指针比记忆省 10 倍 token）
| 问题 | 查这 |
|---|---|
| 在途任务/状态 | `.monkeycode/WINDOW-SYNC.md` 当前任务面板整行 |
| 字段/函数通到哪里 | `.monkeycode/docs/IMPACT-MAP.md`（架构篇0+字段篇，已进图秒答） |
| 摔过什么坑/三窗计分 | `.monkeycode/docs/PITFALLS.md`（1-7章+第八节奖惩台账） |
| 业务口径（钱/米/归属） | `.monkeycode/RULES.md` |
| 施工姿势/构建坑 | `.monkeycode/PLAYBOOK.md`+`ENV-PITFALLS.md` |
| 全仓实况/交接 | `SUPERVISOR-HANDOVER.md` 第〇节 |
| 凭证令牌 | env 注入用后焚，401 才报甲方 |

## 扫仓姿势（一条命令，禁 API 逐文件读）
`curl -sL -o /tmp/m.tar.gz https://codeload.github.com/1535666021/chongdianzhuang-v3/tar.gz/refs/heads/main && cd /tmp && tar xzf m.tar.gz && grep -rn "关键词" chongdianzhuang-v3-main/src`

## 五条红线速记
网络三级自证（zen×3）贴输出禁喊无网｜答问先查 IMPACT-MAP 禁靠猜｜出书先复述等点头｜给甲方命令全单行 `&&` 连写｜交接出明文上岗包（含本页+计分剩 X/10）。

## 当前实况一行（以交接书第〇节为准，此处快照 21:36）
main@1127ef6 → HEAD 含文书至 c1675a9（src 零改动）；线上 v269a764；在途=P0-304-R2 已发书待施工；尾=P0-303/301 待甲方「启动核验」+何家莲骏景苑归属。
