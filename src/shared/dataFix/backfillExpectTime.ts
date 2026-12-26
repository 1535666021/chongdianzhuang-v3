/* ============================================================
 * P0-304：存量回填——老订单从已存 rawText 回提 appointmentDate+rawRemark（免重传，幂等）
 * 口径：只补缺（appointmentDate/rawRemark 为空才补），二次跑结果不变；
 *       rawText 缺失的存量单→打 addressIsolate 进隔离区人工处理。
 * 模式照 P0-298-R1（backfillDuanKuan.ts）：plan/apply 分离 + MIGRATION_KEY 每版一次 + 单单异常隔离。
 * ============================================================ */
import type { Order } from '@/types'
import { useOrderStore } from '@/stores/orderStore'
import { LocalStorageAdapter } from '@/shared/storage'
import { parseOrderText } from '@/lib/parser'

const MIGRATION_KEY = 'cdz_migration_expect_time_backfill_v1'

const migrationStorage = new LocalStorageAdapter<string>('')

export interface ExpectTimeFixDetail {
  orderId: string
  appointmentDate?: string
  appointmentDateSource?: 'expect'
  rawRemark?: string
  addressIsolate?: boolean
}
export interface ExpectTimeFixResult { updated: number; details: ExpectTimeFixDetail[] }

/** 纯函数计算待补明细（不写库）：幂等——已有值/无命中天然跳过；单单异常隔离 */
export function planExpectTimeBackfill(orders: Order[]): ExpectTimeFixDetail[] {
  const details: ExpectTimeFixDetail[] = []
  for (const order of orders) {
    try {
      const raw = (order.rawText || '').trim()
      if (!raw) {
        // rawText 缺失的存量单：进隔离区人工处理（只打标一次）
        if (!order.addressIsolate && order.status !== '已完成' && order.status !== '回收站') {
          details.push({ orderId: order.id, addressIsolate: true })
        }
        continue
      }
      const items = parseOrderText(raw)
      const hit = items.find((it) => (it.orderNo && it.orderNo === order.orderNo) || (it.phone && it.phone === order.phone))
      if (!hit) continue
      const patch: ExpectTimeFixDetail = { orderId: order.id }
      if (!(order.appointmentDate ?? '').trim() && hit.appointmentDate) {
        patch.appointmentDate = hit.appointmentDate
        if (hit.appointmentDateSource) patch.appointmentDateSource = hit.appointmentDateSource
      }
      if (!(order.rawRemark ?? '').trim() && hit.rawRemark) {
        patch.rawRemark = hit.rawRemark
      }
      if (patch.appointmentDate || patch.rawRemark) details.push(patch)
    } catch {
      /* 单单异常隔离，不阻断批次 */
    }
  }
  return details
}

/** 应用回填（写库走 orderStore 合并更新）；返回本次写入数 */
export function applyExpectTimeBackfill(orders: Order[]): ExpectTimeFixResult {
  const details = planExpectTimeBackfill(orders)
  const store = useOrderStore.getState()
  for (const d of details) {
    const patch: Partial<Order> = {}
    if (d.appointmentDate) patch.appointmentDate = d.appointmentDate
    if (d.appointmentDateSource) patch.appointmentDateSource = d.appointmentDateSource
    if (d.rawRemark) patch.rawRemark = d.rawRemark
    if (d.addressIsolate) patch.addressIsolate = true
    store.updateOrder(d.orderId, patch)
  }
  return { updated: details.length, details }
}

/** 启动巡检：每设备每版一次；已跑过直接返回 0（幂等） */
export function runExpectTimeBackfillOnce(): number {
  try {
    if (migrationStorage.get(MIGRATION_KEY)) return 0
    const result = applyExpectTimeBackfill(useOrderStore.getState().orders)
    migrationStorage.set(MIGRATION_KEY, String(result.updated))
    return result.updated
  } catch {
    return 0
  }
}
