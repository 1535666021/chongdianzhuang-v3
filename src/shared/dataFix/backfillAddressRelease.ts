/* ============================================================
 * P0-304-R1：地址待整理隔离区自动出区（任务书⑤）
 * 口径：addressIsolate=true 且 rawText 非空 → 重跑 parseBlock(rawText)，
 *       新结果通过 sanity（无 _addressIsolate 标记且地址非空）→ 出区：
 *       ① 清 addressIsolate；② 仅当原字段为空/被污染时保守修正
 *       （orderNo 原空→补；customerName 原空或命中地名后缀→补；
 *        address 原空或整段不可读→替换）。已人工整理过的字段一律不碰。
 * 幂等：出区后不再命中扫描条件；二次启动零写入。
 * ============================================================ */

import type { Order } from '@/types'
import { parseBlock } from '@/lib/parser-engines'
import { isWholeParagraphAddress } from '@/lib/parser-engines'
import { useOrderStore } from '@/stores/orderStore'
import { toast } from '@/shared/hooks/useToast'

const GEO_NAME_TAIL_RE = /^[一-龥]{2,4}(区|县|市|省)$/

export interface AddressReleaseDetail {
  orderId: string
  cleared: boolean
  fixedFields: string[]
}
export interface AddressReleaseResult { released: number; details: AddressReleaseDetail[] }

/** 计算待出区明细（纯函数，不写库） */
export function planAddressRelease(orders: Order[]): { orderId: string; patch: Record<string, unknown> }[] {
  const plans: { orderId: string; patch: Record<string, unknown> }[] = []
  for (const order of orders) {
    try {
      if (!order.addressIsolate) continue
      const raw = (order.rawText || '').trim()
      if (!raw) continue
      const reparsed = parseBlock(raw)
      if ((reparsed as { _addressIsolate?: boolean })._addressIsolate) continue // 重解析仍不过 sanity，留在隔离区
      const newAddress = (reparsed.address || '').trim()
      if (!newAddress) continue
      const patch: Record<string, unknown> = { addressIsolate: false }
      const fixed: string[] = []
      if (!order.orderNo && reparsed.orderNo) { patch.orderNo = reparsed.orderNo; fixed.push('orderNo') }
      if ((!order.customerName || GEO_NAME_TAIL_RE.test(order.customerName)) && reparsed.customerName && !GEO_NAME_TAIL_RE.test(reparsed.customerName)) {
        patch.customerName = reparsed.customerName; fixed.push('customerName')
      }
      if ((!order.address || isWholeParagraphAddress(order.address)) && newAddress && !isWholeParagraphAddress(newAddress)) {
        patch.address = newAddress; fixed.push('address')
      }
      plans.push({ orderId: order.id, patch })
    } catch (error) {
      console.warn('[隔离区出区] 单条解析失败已跳过', order.id, error)
    }
  }
  return plans
}

/** 执行出区（批量一次序列化） */
export function releaseAddressIsolatedOrders(orders: Order[]): AddressReleaseResult {
  const plans = planAddressRelease(orders)
  if (plans.length > 0) {
    try {
      const allOrders = useOrderStore.getState().orders
      const patchMap = new Map(plans.map((p) => [p.orderId, p.patch]))
      useOrderStore.getState().setOrders(allOrders.map((o) => (patchMap.has(o.id) ? { ...o, ...patchMap.get(o.id)! } : o)))
    } catch (error) {
      console.warn('[隔离区出区] 批量写回失败', error)
    }
  }
  if (plans.length > 0) console.log('[隔离区出区] 明细', plans)
  return { released: plans.length, details: plans.map((p) => ({ orderId: p.orderId, cleared: true, fixedFields: Object.keys(p.patch) })) }
}

/** 启动链幂等入口：每次启动扫一遍，无隔离单自然零写入 */
export function runAddressReleaseBackfill(): number {
  try {
    const { released } = releaseAddressIsolatedOrders(useOrderStore.getState().orders)
    if (released > 0) toast.success(`地址待整理自动出区：${released}单已回正常区`)
    return released
  } catch (error) {
    console.warn('[隔离区出区] 启动失败', error)
    return 0
  }
}

/** 设置页手动入口：可重复执行，幂等 */
export function runAddressReleaseBackfillManual(): void {
  runAddressReleaseBackfill()
}
