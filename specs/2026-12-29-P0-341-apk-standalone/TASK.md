# 施工书 · P0-341 APK 独立化（R10 独立化令，甲方 12-29 15:00 拍板 / 15:34 静默施工令）

## 目标
APK 独立化：业务代码全内置，拆掉热更新链（下载/校验/回滚/换版闸/更新日志）。更新=出新 APK 覆盖装（同签名数据不丢，R9 已兑现）。入口保留点版本号，点完=查新 APK→引导下载。

## 已定默认（监理定，甲方静默授权）
- 下载源双轨：Gitee raw 优先（国内）+ GitHub Release 兜底
- 版本信息源：Gitee 仓库 `brother-qian1535666021/cdz-apk` 根 `latest.json`（国内可读； gh-pages 墙内不可达，弃用作检查源）
- 网页版暂不动；电脑大屏需求=模拟器跑 APK（缓议）

## 已完成（12-29 15:40 静默施工第一批）
- Gitee 仓库 cdz-apk + v1.0.52 同步（raw+Release 双份）+ latest.json 数据源 ✅
- v5 workflow 自动同步步骤（出包即推 Gitee APK+latest.json，GITEE_TOKEN 已存 v5 secrets）✅ commit ecdc8dc1ed
- 记忆正典 R10 段（convention/app-update-chain.md v0000000000d9）✅
- ⚠️ Gitee raw 匿名下载被海外 IP 403（Access denied 风控）——甲方手机国内实测结果未回传；若手机也 403，双源改云 OSS 方案（另议）

## 待施工（下批，按序）
1. ~~**v3 更新入口改造**：~~ ✅ 12-29 16:00 done（commit 3170958c27/60d5ecf8bb，deploy 60d5ecf 线上）useVersionCheck.ts 检查源 REMOTE_VERSION_URL(version.json@gh-pages) → latest.json@Gitee（GitHub 兜底，30s 超时保留）；hasUpdate=true 时 UI 不再走下载/确认换版相位，改「发现新版本 vX.X.X → 点此下载安装」→ window.open(latest.gitee)，onerror 回落 latest.github；已最新 toast 不变。拆除 UpdatePhase 的 downloading/ready/failed 相位与进度条 UI（MinePage.tsx + useVersionCheck.ts）。
2. ~~**v5 壳瘦身**：~~ ✅ 12-29 16:00 done 最小安全集（SwapWebViewClient 短路+看门狗拆除 d073d470ec；UpdateManager 死代码保留无害；run53 验签三项全过交付）SwapWebViewClient 删 updates 拦截（永远回退 assets）；UpdateManager 删 download/verify/rollback/apply/respond 热更面（保留 log 或全删）；CdzUpdaterPlugin 删 download/apply 方法（check 改读 Gitee latest.json）；MainActivity 删 INJECT 桥自愈注入（P0-336-R2 段）与 8s 探针；capacitor webDir 指向全量构建产物。
3. **回归清单（验货强制门）**：①②甲方覆盖装 run53 实测（待回传）①新壳装上能开（飞行模式可开=纯内置实证）②点版本号→模拟 latest.json 高版本→弹引导→点击能跳浏览器 ③点版本号→低版本→toast 已最新 ④复制功能正常 ⑤订单数据（造 3 条假单）装前装后覆盖装在 ⑥各 Tab 跳转正常 ⑦验货清单第 3/6 项签名对拍。
4. **交付**：run53 新壳 APK 覆盖装（甲方数据不丢），告知更新方式变更。

## P0-342 兜底施工（12-29 16:19 甲方手机实证后追加，12-30 00:30 完成）

- **Gitee raw 全废铁证**：甲方国内手机 5G 实测 raw 链接 404「你所访问的页面不存在」（16:19 截图）+ 海外 IP 403「Access denied」（16:11）——匿名 raw 通道被风控双端拦截，下载+检查双路作废，仓库/同步步骤保留=次源留口
- **检查源双源化** ✅ v3 `b1b56b1607`（deploy run1033 线上）：REMOTE_VERSION_URLS 轮询=①GitHub releases/latest/download/latest.json 主源 ②Gitee 次源；单源挂自动切换
- **失败诚实化** ✅ 修坑：旧逻辑检查失败 return false 被 MinePage 当「无新版」发「已最新」toast=误报；新逻辑全源失败 phase='failed'（行内「检查失败，点重试」）+错误 toast+return true（语义=已就地反馈失败态，调用端勿再发已最新）
- **ready 跳转 flip**：latest.github || latest.gitee（GitHub 优先）
- **v5-latest 固定 tag** ✅ `28a574b2bd`：每次 debug 出包双 release（历史 run tag + v5-latest 先删后建带 latest.json），latest.json 生成步骤前置共用
- **run54 验收全过**：指纹==基准 / keystore sha256 两处 51659a91 / payload=b1b56b1 对拍 / 匿名 200
- **在途**：甲方装 run54 实测（预期=点版本号提示发现新版→跳浏览器）+ 云账号注册（终局下载切国内 OSS）

### R2 增补（12-30 00:28 甲方真机实证后施工，06:45 完成）

- **CORS 根因**：GitHub `releases/latest/download` 链无 Access-Control-Allow-Origin 头，APP 内 fetch 被 WebView 拦截=检查结构性不通（红条=诚实报错生效，非网络问题）
- **三源终版** ✅ v3 `2860da348e`：jsDelivr `@check` 置顶（国内 CDN+CORS，甲方 06:42 手机实测秒开）→ GitHub 链 → Gitee 留口；失败文案去「网络受限」
- **check 分支机制** ✅ v5 `a11be2ce`：workflow 每包 force push latest.json 到 check 分支 + purge.jsdelivr 刷新
- **run55 交付**：指纹==基准 / payload=2860da3 对拍 / 4,441,508B；甲方装后点版本号应显示「版本 v1.0.55」

## 红线
- 不动业务功能/数据存储结构（订单数据格式零变化）
- 拆保命层前先读本文件回归清单，逐项验过才交付
- 真机实证优先：我的模拟环境对 Gitee/GitHub 的访问≠甲方手机国内环境，涉及下载的验证必须甲方手机实测

## 凭证
- Gitee login: brother-qian1535666021 / 仓库 cdz-apk（公开）
- v5 secrets: GITEE_TOKEN（甲方 12-29 发，禁明文输出；甲方可随时吊销）
