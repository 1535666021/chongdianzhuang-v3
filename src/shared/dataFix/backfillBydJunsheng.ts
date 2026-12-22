/* ============================================================
 * P0-304-R1：比亚迪=均胜平台默认 存量回填（2026-12-22 甲方口径）
 * 口径：brandName=比亚迪 且 platformName 为空 → 以 order.rawText 重解析：
 *       识别出其他平台值 → 填识别值（不覆盖原则指不覆盖已有值）；
 *       识别不出 → 填「均胜」。幂等：二次启动无可填对象，零写入。
 * ============================================================ */

import type { Order } from '@/types'
import { parseOrderTextDetailed } from '@/lib/parser'
import { useOrderStore } from '@/stores/orderStore'
import { toast } from '@/shared/hooks/useToast'

export interface BydPlatformDetail { orderId: string; oldPlatform: string; newPlatform: string; source: 'parsed' | 'default' }
export interface BydPlatformResult { updated: number; details: BydPlatformDetail[] }

/** 计算待回填明细（纯函数，不写库）：非比亚迪/已有平台值跳过，单单异常隔离 */
export function planBydPlatformBackfill(orders: Order[]): BydPlatformDetail[] {
  const details: BydPlatformDetail[] = []
  for (const order of orders) {
    try {
      if ((order.brandName || '') !== '比亚迪') continue
      const curPlatform = (order.platformName || '').trim()
      if (curPlatform && curPlatform !== '其他') continue // P0-304-R2：'其他'=缺槽（预处理历史遗留）纳入回填；真平台值仍跳过
      const raw = order.rawText || ''
      let parsedPlatform = ''
      if (raw.trim()) {
        parsedPlatform = parseOrderTextDetailed(raw).items[0]?.platformName || ''
      }
      const target = parsedPlatform || '均胜'
      details.push({ orderId: order.id, oldPlatform: '', newPlatform: target, source: parsedPlatform ? 'parsed' : 'default' })
    } catch (error) {
      console.warn('[比亚迪均胜回填] 单条失败已跳过', order.id, error)
    }
  }
  return details
}

/** 执行回填：仅补 platformName，其他字段一律不动（批量一次序列化） */
export function backfillBydPlatform(orders: Order[]): BydPlatformResult {
  const details = planBydPlatformBackfill(orders)
  if (details.length > 0) {
    try {
      const allOrders = useOrderStore.getState().orders
      const patch = new Map(details.map((d) => [d.orderId, { platformName: d.newPlatform } as const]))
      useOrderStore.getState().setOrders(allOrders.map((o) => (patch.has(o.id) ? { ...o, ...patch.get(o.id)! } : o)))
    } catch (error) {
      console.warn('[比亚迪均胜回填] 批量写回失败', error)
    }
  }
  if (details.length > 0) console.log('[比亚迪均胜回填] 明细', details)
  return { updated: details.length, details }
}

function toastResult(updated: number) {
  if (updated > 0) toast.success(`比亚迪平台回填完成：${updated}单（识别值优先，缺省均胜）`)
}

/** 启动链幂等入口：每次启动扫一遍，已填单自然跳过 */
export function runBydPlatformBackfill(): number {
  try {
    const { updated } = backfillBydPlatform(useOrderStore.getState().orders)
    toastResult(updated)
    return updated
  } catch (error) {
    console.warn('[比亚迪均胜回填] 启动回填失败', error)
    return 0
  }
}

/** 设置页手动入口：可重复执行，幂等 */
export function runBydPlatformBackfillManual(): void {
  runBydPlatformBackfill()
}
