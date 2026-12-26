import { create } from 'zustand'
import type { Order, OrderFilter } from '@/types'
import { LocalStorageAdapter } from '@/shared/storage'
import { initMaterialFrequency, registerFrequencyOrdersProvider } from '@/features/material/hooks/useMaterialFrequency'
import { generateSeedOrders } from '@/features/order/seed/seedOrders'
import { todayLocal } from '@/constants/availableWindow' // P0-228：完成日期本地时区口径

/** 金额字段清单：补全更新时只动这些字段，其他字段一律不覆盖 */
const MONEY_KEYS = ['materialCost', 'laborCost', 'platformFee', 'actualProfit', 'customerPrice'] as const

interface OrderState {
  orders: Order[]
  filter: OrderFilter
  setOrders: (orders: Order[]) => void
  addOrder: (order: Order) => void
  updateOrder: (id: string, updates: Partial<Order>) => void
  completeOrder: (id: string, updates: Omit<Partial<Order>, 'status' | 'completeDate'>) => void
  deleteOrder: (id: string) => void
  /** P0-139-R1：软删除进回收站（deletedAt=当前时间戳） */
  softDeleteOrder: (id: string) => void
  /** P0-139-R1：从回收站恢复（清 deletedAt，原 status 不动→回原Tab） */
  restoreOrder: (id: string) => void
  /** P0-139-R1：彻底删除（真删，不可恢复） */
  purgeOrder: (id: string) => void
  /** P0-139-R1：清空回收站（仅回收单真删） */
  emptyRecycleBin: () => void
  setFilter: (filter: OrderFilter) => void
  importOrders: (orders: Order[]) => { added: number; skipped: number; updated: number }
  /** P0-325 全量导入：按 id 去重、新值覆盖、幂等；冲突清单=同 id 且内容有差异（已按新值覆盖落库） */
  importFullSyncOrders: (orders: Order[]) => { added: number; overwritten: number; conflicts: { id: string; orderNo: string }[] }
  importFromLegacy: (legacyOrders: any[]) => void
}

const storage = new LocalStorageAdapter<Order[]>('cdz_v3_orders_')

/** 首次（无历史数据）时生成演示订单并持久化，避免空列表无法体验筛选功能。
 *  兼容旧版 seed：若列表全为 seed 订单且都缺 restockStatus（旧版生成），重新生成覆盖。 */
function loadInitialOrders(): Order[] {
  const stored = storage.get('list')
  if (stored !== null) {
    const isStaleSeed =
      stored.length > 0 &&
      stored.every((o) => String(o.id).startsWith('seed_')) &&
      stored.every((o) => o.restockStatus === undefined)
    if (!isStaleSeed) return stored
  }
  const seed = generateSeedOrders()
  storage.set('list', seed)
  return seed
}

export const useOrderStore = create<OrderState>((set, get) => ({
  orders: loadInitialOrders(),
  filter: {},
  setOrders: (orders) => {
    storage.set('list', orders)
    set({ orders })
  },
  addOrder: (order) => {
    const newOrders = [...get().orders, order]
    storage.set('list', newOrders)
    set({ orders: newOrders })
  },
  updateOrder: (id, updates) => {
    const newOrders = get().orders.map((o) => (o as any).id === id ? { ...o, ...updates, updatedAt: Date.now() } : o)
    storage.set('list', newOrders)
    set({ orders: newOrders })
  },
  completeOrder: (id, updates) => {
    const newOrders = get().orders.map((o) => (o as any).id === id ? {
      ...o,
      ...updates,
      status: '已完成' as const,
      completeDate: todayLocal(), // P0-228：本地时区落库，消灭 UTC 跨日偏差（北京16:00前完成被记前一天）
      // P0-302：点完工时刻（本地时区 YYYY-MM-DD HH:mm），已完成页同天倒序+卡片展示用
      completionDateTime: (() => { const n = new Date(); const p = (x: number) => String(x).padStart(2, '0'); return `${n.getFullYear()}-${p(n.getMonth() + 1)}-${p(n.getDate())} ${p(n.getHours())}:${p(n.getMinutes())}` })(),
      updatedAt: Date.now(),
    } : o)
    storage.set('list', newOrders)
    set({ orders: newOrders })
  },
  deleteOrder: (id) => {
    const newOrders = get().orders.filter((o) => (o as any).id !== id)
    storage.set('list', newOrders)
    set({ orders: newOrders })
  },
  softDeleteOrder: (id) => {
    set((state) => ({ orders: state.orders.map((o) => (o.id === id ? { ...o, deletedAt: Date.now() } : o)) }))
  },
  restoreOrder: (id) => {
    set((state) => ({ orders: state.orders.map((o) => {
      if (o.id !== id) return o
      const next = { ...o }
      delete next.deletedAt
      return next
    }) }))
  },
  purgeOrder: (id) => {
    set((state) => ({ orders: state.orders.filter((o) => o.id !== id) }))
  },
  emptyRecycleBin: () => {
    // 判定逻辑与 utils/recycleBin.isDeletedOrder 同源（内联避免 store↔utils 循环依赖）
    set((state) => ({ orders: state.orders.filter((o) => !o.deletedAt && o.status !== '回收站') }))
  },
  setFilter: (filter) => set({ filter }),
  /**
   * 导入（含金额对齐更新 + 状态单方向放行）：
   * - 新id → 直接追加（added）
   * - 已存在id 且新数据金额有值 → 5个金额字段以老备份快照为准直接覆盖
   *   + completeDate缺失时补齐（updated）；
   * - 状态单方向放行：仅 待办→已预约 允许导入翻正，其他状态一律不动；
   *   姓名/备注/回款标记等其他字段一律不动，保护用户在v3里的后续操作
   * - 其余已存在 → 跳过（skipped）
   */
  importOrders: (incoming) => {
    const existing = get().orders
    const existingIds = new Set(existing.map((o) => (o as any).id))
    const merged = [...existing]
    let added = 0
    let skipped = 0
    let updated = 0
    for (const order of incoming) {
      const oid = (order as any).id
      if (!existingIds.has(oid)) {
        merged.push(order)
        existingIds.add(oid)
        added++
        continue
      }
      const idx = merged.findIndex((o) => (o as any).id === oid)
      const oldOrder = merged[idx] as any
      const newHasValue = MONEY_KEYS.some((k) => Number((order as any)[k]))
      if (newHasValue) {
        merged[idx] = {
          ...oldOrder,
          materialCost: (order as any).materialCost,
          laborCost: (order as any).laborCost,
          platformFee: (order as any).platformFee,
          actualProfit: (order as any).actualProfit,
          customerPrice: (order as any).customerPrice ?? oldOrder.customerPrice,
          completeDate: oldOrder.completeDate ?? (order as any).completeDate,
          // 状态单方向放行：待办→已预约（导入翻正），其他状态一律不动
          status: (oldOrder.status === '待办' && (order as any).status === '已预约') ? '已预约' : oldOrder.status,
          appointmentDate: oldOrder.appointmentDate ?? (order as any).appointmentDate,
          appointmentTime: oldOrder.appointmentTime ?? (order as any).appointmentTime,
          // P0-008-R1：合并13个缺失字段
          // P0-202-R3 G1：合并方向翻转 old||new——库内已存优先，新解析只补空缺（对齐 RULES §12.2）
          rawText: oldOrder.rawText || (order as any).rawText || undefined,
          brandName: oldOrder.brandName || (order as any).brandName || undefined,
          platformName: oldOrder.platformName || (order as any).platformName || undefined,
          orderNo: oldOrder.orderNo || (order as any).orderNo || undefined,
          vin: oldOrder.vin || (order as any).vin || undefined,
          powerKw: oldOrder.powerKw || (order as any).powerKw || undefined,
          packageMeters: oldOrder.packageMeters || (order as any).packageMeters || undefined,
          serviceType: oldOrder.serviceType || (order as any).serviceType || undefined,
          installType: oldOrder.installType || (order as any).installType || undefined,
          remark: oldOrder.remark || (order as any).remark || undefined,
          installer: oldOrder.installer || (order as any).installer || undefined,
          materials: oldOrder.materials || (order as any).materials || undefined,
          survey: oldOrder.survey || (order as any).survey || undefined,
          updatedAt: Date.now(),
        }
        updated++
      } else {
        skipped++
      }
    }
    storage.set('list', merged)
    set({ orders: merged })
    initMaterialFrequency(merged)
    registerFrequencyOrdersProvider(() => merged)
    return { added, skipped, updated }
  },
  // P0-325 全量导入：按 id 去重、新值覆盖、幂等（重复导入结果不变）；冲突=同 id 且内容差异（已覆盖，留痕报告）
  importFullSyncOrders: (incoming) => {
    const existing = get().orders
    const merged = [...existing]
    const indexById = new Map(merged.map((o, i) => [String((o as any).id), i]))
    let added = 0
    let overwritten = 0
    const conflicts: { id: string; orderNo: string }[] = []
    for (const order of incoming) {
      const oid = String((order as any).id ?? '')
      if (!oid) continue // 无 id 条目拒收（导出端必生成，异常包防御）
      const idx = indexById.get(oid)
      if (idx === undefined) {
        merged.push(order)
        indexById.set(oid, merged.length - 1)
        added++
        continue
      }
      const current = merged[idx] as any
      const next = { ...current, ...(order as any) }
      if (JSON.stringify(current) !== JSON.stringify(next)) {
        conflicts.push({ id: oid, orderNo: String((order as any).orderNo ?? current.orderNo ?? '') })
      }
      merged[idx] = next
      overwritten++
    }
    storage.set('list', merged)
    set({ orders: merged })
    return { added, overwritten, conflicts }
  },
  importFromLegacy: (legacyOrders) => {
    console.log('Import legacy orders:', legacyOrders.length)
  },
}))
