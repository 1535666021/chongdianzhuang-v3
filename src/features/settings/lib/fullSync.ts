import type { Order } from '@/types'
import { isDeletedOrder } from '@/features/order/utils/recycleBin'

/**
 * P0-325 全量数据导出/导入——云同步协议格式
 * 每单 envelope：id / orderNo / updatedAt / deleted 软删标记（缺失由导出时生成），其余字段原样随行。
 * 导入侧按 id 去重、新值覆盖、幂等（重复导入结果不变）。
 */

export const FULL_SYNC_KIND = 'cdz-full-sync'
export const FULL_SYNC_SCHEMA_VERSION = 1

export interface FullSyncPackage {
  kind: typeof FULL_SYNC_KIND
  schemaVersion: number
  exportedAt: string
  counts: { total: number; deleted: number; active: number }
  orders: Record<string, unknown>[]
}

/** 组包：全量订单 → 云同步协议（deleted 标记=isDeletedOrder 同源判定，envelope 字段缺失即生成） */
export function buildFullSyncPackage(orders: Order[], exportedAt = new Date().toISOString()): FullSyncPackage {
  let deleted = 0
  const list = orders.map((o, index) => {
    const raw = o as unknown as Record<string, unknown>
    const isDeleted = isDeletedOrder(o)
    if (isDeleted) deleted++
    return {
      ...raw,
      id: raw.id ?? `exp_${raw.orderNo ?? index}_${Date.now()}`,
      orderNo: raw.orderNo ?? '',
      updatedAt: raw.updatedAt ?? (typeof raw.createdAt === 'string' ? Date.parse(String(raw.createdAt).replace(' ', 'T')) || Date.now() : Date.now()),
      deleted: isDeleted,
    }
  })
  return {
    kind: FULL_SYNC_KIND,
    schemaVersion: FULL_SYNC_SCHEMA_VERSION,
    exportedAt,
    counts: { total: list.length, deleted, active: list.length - deleted },
    orders: list,
  }
}

/** 离线 schema 校验：结构不合规即拒绝（导入前置闸） */
export function validateFullSyncPackage(input: unknown): { ok: boolean; errors: string[] } {
  const errors: string[] = []
  if (typeof input !== 'object' || input === null) {
    return { ok: false, errors: ['顶层必须是 JSON 对象'] }
  }
  const pkg = input as Record<string, unknown>
  if (pkg.kind !== FULL_SYNC_KIND) errors.push(`kind 必须是 "${FULL_SYNC_KIND}"`)
  if (!Array.isArray(pkg.orders)) {
    errors.push('orders 必须是数组')
    return { ok: false, errors }
  }
  pkg.orders.forEach((item, i) => {
    if (typeof item !== 'object' || item === null) {
      errors.push(`第 ${i + 1} 条不是对象`)
      return
    }
    const o = item as Record<string, unknown>
    if (o.id === undefined || o.id === null || String(o.id) === '') errors.push(`第 ${i + 1} 条缺 id`)
    if (o.orderNo === undefined) errors.push(`第 ${i + 1} 条缺 orderNo`)
    if (o.updatedAt === undefined) errors.push(`第 ${i + 1} 条缺 updatedAt`)
  })
  return { ok: errors.length === 0, errors }
}

/** 解包：剥离 envelope 的 deleted 派生字段（入库后由 isDeletedOrder 重新判定，禁双写口径） */
export function unwrapFullSyncOrders(pkg: FullSyncPackage): Order[] {
  return pkg.orders.map((item) => {
    const { deleted: _envelopeDeleted, ...order } = item
    return order as unknown as Order
  })
}
