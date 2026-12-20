/* ============================================================
 * P0-298-R1：存量订单 D款补抽 + 广汽丰田品牌补全（一次性回溯）
 * 背景：P0-298 的 D款 抽取只在解析录入时跑，老订单 subBrand 为空，
 *       发货行新逻辑永不触发；且老单 brandName 只解析出"丰田"，
 *       到不了甲方要的"挚达 广汽丰田 D款装"。
 * 口径（保守，只修这两种已知缺口，禁泛化猜测）：
 *   ① subBrand 为空 且 备注/原文命中 /带?([A-Za-z0-9]款)桩/ → 回填该词；
 *   ② brandName==="丰田" 且 原文含"广汽丰田" → 修正为"广汽丰田"。
 * 幂等：已是目标值的单 plan 阶段即跳过；MIGRATION_KEY 每版只跑一次。
 * ============================================================ */
import type { Order } from '@/types'
import { useOrderStore } from '@/stores/orderStore'
import { LocalStorageAdapter } from '@/shared/storage'

const MIGRATION_KEY = 'cdz_migration_duan_kuan_backfill_v1'
const DUAN_KUAN_RE = /带?([A-Za-z0-9]款)桩/
const BAD_BRAND = '丰田'
const TARGET_BRAND = '广汽丰田'

const migrationStorage = new LocalStorageAdapter<string>('')

export interface DuanKuanFixDetail { orderId: string; subBrand?: string; brandName?: string }
export interface DuanKuanFixResult { updated: number; details: DuanKuanFixDetail[] }

/** 纯函数计算待补明细（不写库）：幂等——已是目标值的单天然跳过；单单异常隔离 */
export function planDuanKuanBackfill(orders: Order[]): DuanKuanFixDetail[] {
  const details: DuanKuanFixDetail[] = []
  for (const order of orders) {
    try {
      const text = `${order.remark ?? ''}\n${order.rawText ?? ''}`
      const patch: DuanKuanFixDetail = { orderId: order.id }
      if (!order.subBrand) {
        const m = text.match(DUAN_KUAN_RE)
        if (m) patch.subBrand = m[1]
      }
      if ((order.brandName || '') === BAD_BRAND && (order.rawText ?? '').includes(TARGET_BRAND)) {
        patch.brandName = TARGET_BRAND
      }
      if (patch.subBrand || patch.brandName) details.push(patch)
    } catch {
      /* 单单异常隔离，不阻断批次 */
    }
  }
  return details
}

/** 应用补抽（写库走 orderStore 合并更新）；返回本次写入数 */
export function applyDuanKuanBackfill(orders: Order[]): DuanKuanFixResult {
  const details = planDuanKuanBackfill(orders)
  const store = useOrderStore.getState()
  for (const d of details) {
    const patch: Partial<Order> = {}
    if (d.subBrand) patch.subBrand = d.subBrand
    if (d.brandName) patch.brandName = d.brandName
    store.updateOrder(d.orderId, patch)
  }
  return { updated: details.length, details }
}

/** 启动巡检：每设备每版一次；已跑过直接返回 0（幂等） */
export function runDuanKuanBackfillOnce(): number {
  try {
    if (migrationStorage.get(MIGRATION_KEY)) return 0
    const result = applyDuanKuanBackfill(useOrderStore.getState().orders)
    migrationStorage.set(MIGRATION_KEY, String(result.updated))
    return result.updated
  } catch {
    return 0
  }
}
