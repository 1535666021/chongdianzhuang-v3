# P0-326 件8 挑版后收官操作单（V5施工队一 预置）

> 触发条件：甲方挑版口令（"定 X"或"按 X 深化"）。预计耗时：一轮内完成。

## 步骤（严格按序）

1. **精修**：按甲方意见改 `assets/svg-draft/icon-{X}.svg`（viewBox 1024，品牌蓝 #2563eb，白图，双元素=充电桩+扳手；禁区：无文字、48px 可辨）。
2. **48px 自验**：渲染 256/48 预览图肉眼过（参考 `render-all-48.png` 做法）。
3. **全套尺寸**：跑出图脚本（本窗环境已实测通过）：
   `python3 gen-icon-sizes.py icon-{X}.svg <outdir>` → icon-1024/512/192/144/72.png
   （脚本模板见本窗备份；若丢失，用 Playwright 打开 SVG 截图 1024 后 PIL 重采样其余四档）
4. **进包**：五档 PNG 落 `public/`（命名 icon-192.png / icon-512.png 覆盖现有 PWA 图标，新增 icon-1024/144/72）；`public/manifest.json` 的 icons 数组补 144/72 条目。
5. **启动屏联动**：`index.html` 的 `#cdz-splash` 内、`cdz-splash-logo` 上方嵌入 `splash-logo.svg` 精修稿（蓝底启动屏用白稿，高 96px 居中）。
6. **构建**：`npm run build` 全链路过（tsc 0 错）。
7. **交付**：更新 delivery.md 件8 节（定稿版+全套尺寸+进包清单），面板行内同步「件8已定稿进包@SHA」，等监理/甲方令合并。

## 候选档案

| 版 | 语义 | 矢量稿 | 渲染图 |
|---|---|---|---|
| A 主体叠加 | 桩+斜扳手+插头（信息全） | `icon-A.svg` | `render-A.png` |
| C 房屋+桩 | 上门语义直给 | `icon-C.svg` | `render-C.png` |
| D 负形极简 | 白桩+镂空扳手（推荐，大厂气质） | `icon-D.svg`（含充电枪精修） | `render-D.png` / `render-D-48.png` |

- 启动屏联动白稿：`splash-logo.svg`（蓝底合成验证图 `render-splash-logo-blue.png`）
- AI 原始候选（有水印/透黑，仅存档）：`../icon-A-zhutidiejia.png` `../icon-C-fangwu.png` `../icon-D-fuxing.png`
