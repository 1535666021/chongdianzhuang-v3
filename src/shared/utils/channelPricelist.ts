/**
 * P0-343：渠道客户价表「苏宁日产」唯一出口。
 * 判定（预排安装含「苏宁」且「日产」）→ 命中单增项候选=本渠道表；
 * 粘贴导入的同名表（localStorage cdz_channel_pricelist_v1）优先于内置表；
 * 未命中 → null，调用方回落原品牌价表逻辑（未命中单代码路径一字不变）。
 * 判定字段实证：订单无独立「预排安装」展示位（全仓 grep 仅解析器词表命中），
 * 该信息由导入原文承载（parserRegressionSamples.ts「预排安装测试（某线缆）」样例实证），
 * 故判定面 = 导入原文 rawText + 备注 remark + 跟单备注 cardNote，三源并集。
 */
import type { Material } from '@/types/material'
import type { Order } from '@/types'
import { CATEGORY_MAP } from '@/constants/addonPrice_wanbang_geely'
import { CHANNEL_NAME_SUNING_NISSAN, SUNING_NISSAN_ADDON_MATERIALS } from '@/constants/addonPrice_suning_nissan'

export const CHANNEL_PRICELIST_KEY = 'cdz_channel_pricelist_v1'

export interface ChannelPricelistItem {
  name: string
  spec: string
  unit: string
  price: number
}

export interface ChannelPricelist {
  name: string
  items: ChannelPricelistItem[]
  updatedAt: number
}

export function loadChannelPricelist(): ChannelPricelist | null {
  try {
    const raw = localStorage.getItem(CHANNEL_PRICELIST_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as ChannelPricelist
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.items)) return null
    return parsed
  } catch {
    return null
  }
}

export function saveChannelPricelist(list: ChannelPricelist): void {
  localStorage.setItem(CHANNEL_PRICELIST_KEY, JSON.stringify(list))
}

export function clearChannelPricelist(): void {
  localStorage.removeItem(CHANNEL_PRICELIST_KEY)
}

/** P0-343 命中判定：预排安装字段（rawText/remark/cardNote 并集）同时含「苏宁」「日产」 */
export function isSuningNissanOrder(order: Order | undefined | null): boolean {
  if (!order) return false
  const text = `${order.rawText ?? ''}
${order.remark ?? ''}
${order.cardNote ?? ''}`
  return text.includes('苏宁') && text.includes('日产')
}

function importedToMaterials(list: ChannelPricelist): Material[] {
  return list.items.map((item, i) => ({
    id: `sn-import-${i + 1}`,
    name: item.name,
    category: '其他',
    // P0-348-R2：导入副本同步——「含管材线缆」=按米敷设费，强制 CABLE 码（钱走距离路）
    categoryCode: item.name === '含管材线缆' ? 'CABLE' : CATEGORY_MAP['辅材'].categoryCode,
    unit: item.unit || '项',
    costPrice: null,
    settlementPrice: item.price,
    customerPrice: item.price,
    brand: list.name,
    freeQuota: 0,
    source: 'addon' as const,
    stock: 0,
    minStock: 0,
    isFixed: true,
  }))
}

/**
 * 命中 → 导入表（同名且非空）优先，否则内置 31 条；未命中 → null。
 * 调用方一律 `getChannelAddonMaterials(order) ?? 原逻辑`。
 */
export function getChannelAddonMaterials(order: Order | undefined | null): Material[] | null {
  if (!isSuningNissanOrder(order)) return null
  const imported = loadChannelPricelist()
  if (imported && imported.name === CHANNEL_NAME_SUNING_NISSAN && imported.items.length > 0) {
    return importedToMaterials(imported)
  }
  return SUNING_NISSAN_ADDON_MATERIALS
}
