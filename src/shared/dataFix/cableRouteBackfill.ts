import { useOrderStore } from '@/stores/orderStore'

/**
 * P0-348 存量回溯：勘测材料行"按米敷设暗路条目"清洗——钱只走距离路。
 * 背景：batch5/7/11/14 共19条"电缆及套管/线缆敷设/超30米电缆敷设/含管材线缆"条目曾编 PVC 码（freeQuota=0），
 * 勘测弹窗将其当普通材料直收（不过套餐米数），与结算免费词表口径打架（同单弹窗450/公式0）。
 * 本条目清单与材料表改编（CABLE码+freeQuota=30）同源同名单，改表不改此单=漏网，须同步维护。
 * 动作：未完成单的 survey.estimatedMaterials 命中即整行删除——该行计费已由距离路承接：
 * 距离≤套餐=0元（套包内免费），真超米由勘测"电缆距离"字段按 (距离−套餐)×单价 计。
 * 已完成单零触碰（customerPrice 已冻结定格）。
 * 幂等双保险：行删尽即天然幂等 + MIGRATION_KEY 标记；首跑前把命中单快照写入备份键。
 */
const MIGRATION_KEY = 'cdz_cable_route_backfill_v1'
const BACKUP_KEY = 'cdz_backup_cable_route_v1'

/** A堆=按米计费的电缆敷设暗路条目（P0-348 普查18条+R2补sn-01，与材料表改编同名单） */
const A_CLASS_NAMES = new Set([
  '超30米电缆敷设 YJV 3*10mm²（含管及人工）',
  '超30米电缆敷设 YJV 3*6mm²（含PVC/镀锌管及人工）',
  'ZR-YJV3*10mm²电缆、镀锌管或PVC管、人工及四年质保',
  'ZR-YJV3*16mm²电缆、镀锌管或PVC管、人工及四年质保',
  '电缆及套管 3*6mm²',
  '电缆及套管 3*10mm²',
  '电缆及套管 3*16mm²',
  '电缆及套管 5*6mm²',
  '电缆及套管 5*10mm²',
  '电缆及套管 5*16mm²',
  '仅线缆敷设人工费（用户自购线缆和套管）',
  '线缆敷设 ZC-YJV-3*6mm²（含套管辅材人工）',
  '线缆敷设 ZC-YJV-3*10mm²（含套管辅材人工）',
  '线缆敷设 ZC-YJV-3*16mm²（含套管辅材人工）',
  '线缆敷设 ZC-YJV-5*6mm²（含套管辅材人工）',
  '线缆敷设 ZC-YJV-5*10mm²（含套管辅材人工）',
  '线缆敷设 ZC-YJV-5*16mm²（含套管辅材人工）',
  '套包外线缆敷设 ZC-YJV-3*10mm²（含线缆、套管、辅材、人工及2年质保）',
  '套包外线缆敷设 ZC-YJV-3*16mm²（含线缆、套管、辅材、人工及2年质保）',
  '含管材线缆',
])

export function runCableRouteBackfill(): number {
  try {
    if (localStorage.getItem(MIGRATION_KEY) === 'done') return 0
  } catch {
    /* 继续按条件清洗 */
  }
  const store = useOrderStore.getState()
  const patch = new Map<string, Parameters<typeof store.updateOrder>[1]>()
  const backup: unknown[] = []
  for (const o of store.orders) {
    if (o.status === '已完成') continue // 已完成单金额已冻结，零触碰
    const rows = o.survey?.estimatedMaterials
    if (!rows?.length) continue
    const removed = rows.filter((m) => A_CLASS_NAMES.has(m.name))
    if (!removed.length) continue
    backup.push({ id: o.id, customerName: o.customerName, removed })
    patch.set(o.id, {
      survey: { ...o.survey!, estimatedMaterials: rows.filter((m) => !A_CLASS_NAMES.has(m.name)) },
    })
  }
  if (patch.size > 0) {
    try {
      localStorage.setItem(BACKUP_KEY, JSON.stringify({ at: Date.now(), orders: backup }))
      store.setOrders(store.orders.map((o) => (patch.has(o.id) ? { ...o, ...patch.get(o.id)! } : o)))
    } catch (error) {
      console.warn('[P0-348] 敷设暗路行清洗写回失败（已跳过，不动数据）', error)
      return 0
    }
  }
  try {
    localStorage.setItem(MIGRATION_KEY, 'done')
  } catch {
    /* 静默 */
  }
  return patch.size
}
