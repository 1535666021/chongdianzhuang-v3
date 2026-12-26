# P0-325 交付书（V5施工队一 · v4 两件：数据导出 + 导入）

- 分支：`task/2026-12-26-P0-325-export-resign`（基于 main 01db3780）
- 范围：件1 数据导出 + 件2 数据导入（件3 正式签名已划归 P0-326，本书不涉及）
- 构建：`npm run build` 全链路过（tsc 0 错 + check-invariants + vite build + 后置 check 通过）
- 载荷（5 文件，==任务书范围，零越界）：
  `src/features/settings/lib/fullSync.ts`（新增·协议组包/校验/解包）
  `src/stores/orderStore.ts`（新增 importFullSyncOrders 唯一出口）
  `src/features/settings/components/ExportDataTool.tsx`（新增·件1 UI）
  `src/features/settings/components/ImportDataTool.tsx`（新增·件2 UI）
  `src/features/settings/pages/SettingsPage.tsx`（挂两个菜单项）

## 件1 数据导出（设置页「导出数据」）

- 全量订单 JSON，云同步协议格式：`{ kind:"cdz-full-sync", schemaVersion:1, exportedAt, counts:{total,deleted,active}, orders:[...] }`
- 每单 envelope 四件套：**id / orderNo / updatedAt / deleted 软删标记**（缺失由导出时生成：id 生成 `exp_*`、updatedAt 回退 createdAt/导出时刻；deleted 判定与 `isDeletedOrder` 同源=deletedAt 或 status 回收站，含回收站单）
- 出厂自校验：导出的包必须过自家 `validateFullSyncPackage` 离线 schema 校验，不过不给出
- 可分享/下载：移动端优先系统分享面板（navigator.canShare 探测），不支持自动降级为下载；幂等可重复导
- 格式样例（脱敏单，截断）：

```json
{
  "kind": "cdz-full-sync",
  "schemaVersion": 1,
  "exportedAt": "2026-12-26T00:55:00.000Z",
  "counts": { "total": 2, "deleted": 1, "active": 1 },
  "orders": [
    { "id": "exp-1", "orderNo": "EXP20261220001", "updatedAt": 1766700000000, "deleted": false, "...": "原单字段原样随行" },
    { "id": "exp-2", "orderNo": "EXP20261221002", "updatedAt": 1766700100000, "deleted": true, "deletedAt": 1766700200000 }
  ]
}
```

## 件2 数据导入（设置页「导入数据」）

- 流程：选 JSON → `validateFullSyncPackage` 结构校验（不过拒收并给前 5 条错误）→ 预览（单数/在册/回收站/导出时间）→ 确认合并 → 报告（新增/覆盖/冲突清单）
- 合并口径：**按 id 去重、新值覆盖**；冲突=同 id 且内容有差异（已覆盖落库并逐单列清单）；envelope 的 deleted 派生字段剥离入库（禁双写口径，入库后由 isDeletedOrder 重新判定）
- **幂等**：同一文件重复导入结果不变（演练实证：二次导入 added=0、全库 JSON 逐字一致）
- 红线遵守：只走 orderStore.importFullSyncOrders 唯一出口，禁第二写入口；真实数据零经手（演练全部脱敏假数据）

## 甲方操作四步（换机/重装流程）

1. 旧设备网页版：设置页 → **导出数据** → JSON 存好（可分享发微信/QQ 或下载存网盘）——界面见 `assets/p325-export-ui.png`
2. 卸载 debug APK（正式签名≠debug 必须卸装重装）
3. 安装正式版 APK（由 P0-326 队二出包）
4. 正式版：设置页 → **导入数据** → 选第 1 步的 JSON → 确认导入 → 核对报告单数——预览与结果界面见 `assets/p325-import-preview.png` / `assets/p325-import-result.png`

## 脱敏全链演练记录（验收项：导出→模拟清库→导入→单数逐条一致）

- 夹具：2 脱敏单（1 在册待办 + 1 回收站单 deletedAt=当前时刻，防被过期清洗误删——首跑夹具 deletedAt 设为过去时刻被回收站过期清理按设计清除，已更正重跑）
- A 机导出：counts total=2 / active=1 / deleted=1，deleted 标记 [false,true] ✓
- B 机空库（模拟重装，localStorage `[]`）导入：入库 2 单，orderNo 与 deletedAt 软删标记逐条一致 ✓
- 幂等：同包二次导入，库内容 JSON 与首次后完全一致 ✓
- 环境：Playwright 移动视口 390×844，本地 dist 静态服务，全程零真实数据

## 自查实证清单

1. tsc 0 错 + build 全链过（命令输出 `[BUILD CHECK] 后置检查通过`）。
2. 双断言①：载荷 5 文件==任务书范围；与基线 diff 无越界（orderCalc 零触碰）。
3. 双断言②：9 文件推送后回拉 sha256 全 PASS。
4. 全链演练四项结果见上节（真实 Playwright 执行，非口述）。
5. PWA 构建零报错：vite-plugin-pwa 正常生成 dist/sw.js。

## 边界声明

- 导出体积=全量单数×单均体积，甲方当前单量下为 KB 级 JSON，无性能顾虑。
- 导入为全量合并语义（同 id 覆盖），不删除本机多余单；如需"以导入包为准清空重建"，甲方口令后加开关即可（当前不做，防误清空）。

V5施工队一 · 2026-12-26
