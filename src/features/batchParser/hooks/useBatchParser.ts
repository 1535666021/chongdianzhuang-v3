import { useState, useCallback } from 'react'
import type { Order } from '@/types'
import { useOrderStore } from '@/stores/orderStore'
import { addKnownPlatform } from '@/shared/storage/platformStorage'
import { getBrandLabel } from '@/constants/brands'
import { getPlatformLabel } from '@/constants/platforms'
import { getPowerLabel } from '@/constants/power'
import {
  parseOrderTextDetailed,
  parsedItemsToOrders,
  type ParsedOrderItem,
} from '@/lib/parser'
import {
  matchExistingDuplicate,
  findBatchDuplicates,
  type ExistingDupMatch,
  type BatchDupMatch,
} from './batchDedupe'
import { orderExists } from '@/features/order/utils/orderGuard'
import { stableOrderId } from '../utils/stableOrderId'

type ParsedOrderWithNature = ParsedOrderItem & { nature?: string }

/** 导入结果条目：订单 + 判重结论（新增 / 库内重复 / 批内重复），只读回显 */
export interface PreviewEntry {
  order: Order
  status: 'new' | 'existing-dup' | 'batch-dup' | 'blocked' | 'phone-dup'
  existingMatch?: ExistingDupMatch
  batchMatch?: BatchDupMatch
  /** P0-196-R2：拦截/疑重提示文案 */
  guardNote?: string
  /** P0-196-R2：phone-dup 用户确认后可录入 */
  confirmed?: boolean
}

/** P0-106 一键解析+入库结果汇总 */
export interface ParseOutcome {
  /** 解析识别出的订单总数 */
  total: number
  /** 实际入库新增 */
  added: number
  /** 同id金额对齐更新 */
  updated: number
  /** 重复跳过总数（批内重复 + 库内重复 + 库内同id跳过） */
  skipped: number
  blockCount: number
  duplicates: number // P0-219 任务二
  /** P0-199-R1：静默隔离条数（重复单已入库但 dupQuarantine=true 不进主页） */
  quarantined: number
}

export function useBatchParser() {
  const [rawText, setRawText] = useState('')
  const [previewEntries, setPreviewEntries] = useState<PreviewEntry[]>([])

  // P0-196-R2：phone-dup 软确认（用户点确认后可录入）
  const confirmPhoneDup = useCallback((index: number) => {
    setPreviewEntries((prev) => prev.map((e, i) => (i === index && e.status === 'phone-dup' ? { ...e, confirmed: true } : e)))
  }, [])
  const [blockCount, setBlockCount] = useState(0)
  const [duplicates, setDuplicates] = useState(0) // P0-219 任务二
  const [isParsing, setIsParsing] = useState(false)
  const existingOrders = useOrderStore((state) => state.orders)
  const importOrders = useOrderStore((state) => state.importOrders)

  /**
   * P0-106 一键流程：解析 → 去重（P0-093全部规则原样）→ 新单自动入库。
   * 全程单次点击，无需二次确认；返回汇总供页面 toast；空文本返回 null。
   */
  const parse = useCallback((): ParseOutcome | null => {
    const text = rawText.trim()
    if (!text) {
      setPreviewEntries([])
      setBlockCount(0)
      return null
    }
    setIsParsing(true)
    try {
      const result = parseOrderTextDetailed(text)
      result.items.forEach((item) => {
        if (item.brandName) item.brandName = getBrandLabel(item.brandName)
        if (item.powerKw) item.powerKw = getPowerLabel(item.powerKw).replace(/kW$/, '')
        if (item.platformName && item.platformName !== '其他') {
          item.platformName = getPlatformLabel(item.platformName)
          addKnownPlatform(item.platformName)
        }
        if (!item.platformName) item.platformName = item.brandName === '比亚迪' ? '均胜' : '其他' // P0-304-R2：比亚迪感知（与 parser.ts:77 同口径：识别值优先、缺省均胜）
      })

      // 单条解析异常跳过不阻塞整体：整体转换失败时逐条降级
      let orders: Order[] = []
      let natures: string[] = []
      try {
        // P0-202-R2 G3：主路 ID 常量化——同文本再解析 ID 恒等，importOrders 走 update 分支，标签字段不被刷
        orders = parsedItemsToOrders(result.items).map((o) => ({ ...o, id: stableOrderId(o) }))
        natures = result.items.map(
          (item) => (item as ParsedOrderWithNature).nature || '安装'
        )
      } catch {
        result.items.forEach((item, index) => {
          try {
            const single = parsedItemsToOrders([item])
            if (single.length > 0) {
              // P0-202-R2 G3：降级路同改稳定 ID（§12：主/降级两路一律 stableOrderId）
              orders.push({ ...single[0], id: stableOrderId(single[0]) })
              natures.push((item as ParsedOrderWithNature).nature || '安装')
            }
          } catch {
            // 单条异常：跳过该条
          }
        })
      }
      const ordersWithNature = orders.map((order, index) => ({
        ...order,
        nature: natures[index],
      }))

      if (ordersWithNature.length === 0) {
        setPreviewEntries([])
        setBlockCount(result.blockCount)
        setDuplicates(result.duplicates ?? 0) // P0-219 任务二
        return { total: 0, added: 0, updated: 0, skipped: 0, blockCount: result.blockCount, quarantined: 0, duplicates: 0 } // P0-219
      }

      // P0-093：批内自查优先（同批重复只保留首条），首条再查库内重复，规则原样
      const batchDups = findBatchDuplicates(ordersWithNature)
      const entries: PreviewEntry[] = ordersWithNature.map((order, index) => {
        const batchMatch = batchDups[index]
        if (batchMatch) return { order, status: 'batch-dup' as const, batchMatch }
        const existingMatch = matchExistingDuplicate(order, existingOrders)
        if (existingMatch) {
          // P0-196-R2：铁命中（单号/VIN）拦截+去向提示；电话疑命中软拦截待确认
          const guard = orderExists(order, existingOrders)
          // P0-199-R1：铁命中已预约/已完成→静默隔离（存单但 dupQuarantine=true 不进主页，零打扰不弹窗）
          if (guard.exists && (guard.matchBy === 'orderNo' || guard.matchBy === 'vin') && (guard.where === '已预约' || guard.where === '已完成')) {
            return { order: { ...order, dupQuarantine: true }, status: 'blocked' as const, existingMatch, guardNote: `重复（${guard.matchBy === 'orderNo' ? '单号' : 'VIN'}）已存在于【${guard.where}】→导入时将静默隔离` }
          }
          if (guard.exists && (guard.matchBy === 'orderNo' || guard.matchBy === 'vin')) {
            return { order, status: 'blocked' as const, existingMatch, guardNote: `单号/VIN 已存在于【${guard.where}】，已拦截` }
          }
          if (guard.exists && guard.matchBy === 'phone') {
            return { order, status: 'phone-dup' as const, existingMatch, guardNote: `电话 ${order.phone} 已有单在【${guard.where}】，确认后可录入`, confirmed: false }
          }
          return { order, status: 'existing-dup' as const, existingMatch }
        }
        return { order, status: 'new' as const }
      })
      setPreviewEntries(entries)
      setBlockCount(result.blockCount)
      setDuplicates(result.duplicates ?? 0) // P0-219 任务二：主预览路径同步

      // 一键入库：仅新增项直推，重复项自动跳过
      // P0-199-R1：blocked 且带 dupQuarantine 的重复单静默入库（隔离），其余 blocked 仍拦截
      const newOrders = entries.filter((e) => e.status === 'new' || (e.status === 'phone-dup' && e.confirmed) || (e.status === 'blocked' && e.order.dupQuarantine)).map((e) => e.order)
      const res = importOrders(newOrders)
      const skippedTotal = entries.length - newOrders.length + res.skipped
      // P0-199-R1：隔离条数=入库集中 dupQuarantine=true 者
      const quarantined = newOrders.filter((o) => o.dupQuarantine).length
      return {
        total: entries.length,
        duplicates, // P0-219 任务二
        quarantined,
        added: res.added,
        updated: res.updated,
        skipped: skippedTotal,
        blockCount: result.blockCount,
      }
    } finally {
      setIsParsing(false)
    }
  }, [rawText, existingOrders, importOrders])

  const clear = useCallback(() => {
    setRawText('')
    setPreviewEntries([])
    setBlockCount(0)
  }, [])

  return {
    rawText,
    setRawText,
    previewEntries,
    confirmPhoneDup,
    blockCount,
    duplicates,
    isParsing,
    parse,
    clear,
  }
}
