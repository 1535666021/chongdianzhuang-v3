import type { Order } from '@/types'
import { isDeletedOrder } from './utils/recycleBin'
import { isWanbangGeelyOrder } from '@/constants/addonPrice_wanbang_geely'
import { DEFAULT_GEELY_POWER_KW } from '@/constants/brands'

export type RestockStatus = 'needed' | 'done'

const INSTALL_TYPES = new Set(['带桩上门', '仅安装'])
// P0-298：自备桩排除信号词（甲方 12-20 真机两单：备注"40米自备桩"/"桩在客户家"不该进补桩发货清单）
const SELF_SUPPLIED_PILE_KEYWORDS = ['自备桩', '桩在客户家', '客户自备']
const NON_INSTALL_KEYWORDS = ['维修', '勘察', '勘测', '检测', '拆桩', '移机']

export function isInstallOrder(order: Order): boolean {
  if (order.installType) return INSTALL_TYPES.has(order.installType)
  const text = order.serviceType || ''
  return text.includes('安装') && !NON_INSTALL_KEYWORDS.some((k) => text.includes(k))
}

/** P0-134：口径变更（甲方拍板）——所有待办工单一律需补桩，不再区分带桩上门/仅安装/维修/勘测等类型。
 * 恒真返回（保留签名与导出面；P0-133-R2 的类型判定已删，如需回滚可从 git 历史 b0bf9d16 前的 ec9751ef^ 恢复）。
 * 手动标「已补桩」的退出通道在 effectiveRestock（手动标签优先），不受本口径影响。 */
export function needsRestock(order: Order): boolean {
  // P0-298：备注/原文命中自备桩信号=客户自带桩，无需补桩发货（手动标「已补桩」退出通道不变）
  const text = `${order.remark ?? ''}\n${order.rawText ?? ''}`
  if (SELF_SUPPLIED_PILE_KEYWORDS.some((k) => text.includes(k))) return false
  return true
}

/** P0-133-R2：有效状态=手动标签优先，未标则自动判定（存量零迁移，动态生效） */
export function effectiveRestock(order: Order): 'needed' | 'done' | undefined {
  return order.restockStatus ?? (needsRestock(order) ? 'needed' : undefined)
}

/** P0-133-R2：补桩清单目标——仅待办且需补桩（三处共用helper） */
export function restockTargets(orders: Order[]): Order[] {
  return orders.filter((o) => !isDeletedOrder(o) && o.status === '待办' && effectiveRestock(o) === 'needed')
}

/** P0-135：功率取值——真实功率优先；吉利系（判定/常量复用既有单点）空功率默认7kW；显示层默认不回写快照（与useCompletion口径一致） */
export function powerOf(order: Order): string {
  return order.powerKw || (isWanbangGeelyOrder(order.brandName, order.platformName || order.platform, order.rawText) ? DEFAULT_GEELY_POWER_KW : '')
}

export interface RestockMaterialRow { name: string; quantity: string }

/** P0-206-M：批次哈希=日期+目标单ID集+材料摘要（R-11.8 补桩按批次哈希查重，重复点击不重复入账） */
export function buildRestockBatchHash(ids: string[], materials: RestockMaterialRow[]): string {
  const day = new Date().toISOString().slice(0, 10)
  const idSet = [...ids].sort().join(',')
  const summary = materials
    .filter((m) => m.name.trim() && m.quantity.trim())
    .map((m) => `${m.name.trim()}×${m.quantity.trim()}`)
    .join(';')
  return `restock|${day}|${idSet}|${summary}`
}

export function platformNameOf(order: Order): string {
  return (order.platformName || order.platform || '').trim()
}

/** P0-133-R2：发货单——key含子品牌维度；功率缺失「功率未填」；原4参签名/辅材区/落款保留 */
/** P0-122：工程师落款信息（设置页取值，话术变量体系{{engineerName}}/{{engineerPhone}}同源） */
export interface ShipmentEngineer { name: string; phone: string }

export function buildRestockShipmentText(date: Date, orders: Order[], materials: RestockMaterialRow[], receiveAddr: string, engineer?: ShipmentEngineer): string {
  const lines: string[] = [`${date.getMonth() + 1}月${date.getDate()}日发货明细`]
  const groups = new Map<string, number>()
  for (const order of orders) {
    const key = [platformNameOf(order), order.brandName || '未知品牌', order.subBrand || '', powerOf(order)].join('|')
    groups.set(key, (groups.get(key) ?? 0) + 1)
  }
  const rows = [...groups.entries()].map(([key, count]) => {
    const [platform, brand, sub, power] = key.split('|')
    return { platform, brand, sub, power, count }
  }).sort((a, b) => `${a.platform}${a.brand}${a.sub}${a.power}`.localeCompare(`${b.platform}${b.brand}${b.sub}${b.power}`, 'zh-Hans-CN'))
  for (const row of rows) {
    // P0-298：D款行=subBrand 含"款"→「platform brand subBrand装 N台」，不输出功率段；其余行格式逐字不变
    if (row.sub && row.sub.includes('款')) {
      lines.push(`${row.platform} ${row.brand} ${row.sub}装 ${row.count}台`)
      continue
    }
    const parts = [row.platform, row.brand]
    if (row.sub) parts.push(row.sub)
    parts.push(row.power ? `${row.power}kW` : '功率未填')
    lines.push(`${parts.join(' ')} ${row.count}台`)
  }
  // P0-205：五菱3.5kW（任意平台，brand含"五菱"兼容"上汽通用五菱"；判定源=powerOf 与汇总行同源）按跨平台合计台数自动配漏保 C25；
  // 紧随桩型块末行、在"辅材："前、无空行；不去重（手动辅材区已加照加）；五菱7kW/其他品牌不加
  const wuling35Count = rows.filter((r) => r.brand.includes('五菱') && r.power === '3.5').reduce((s, r) => s + r.count, 0)
  if (wuling35Count > 0) lines.push(`漏保 C25 ${wuling35Count}个`)
  const materialLines = materials.filter((m) => m.name.trim() !== '' && m.quantity.trim() !== '').map((m) => `${m.name.trim()} ${m.quantity.trim()}`)
  if (materialLines.length > 0) { lines.push('辅材：'); lines.push(...materialLines) }
  const addr = receiveAddr.trim()
  if (addr !== '') lines.push(addr)
  // P0-122：工程师信息行——姓名/电话按既有空值惯例，全空则不输出；有一个输出一个（空格收净）
  if (engineer) {
    // P0-122-R1（甲方口径）：纯姓名+电话行，无"工程师："前缀
    const eng = `${(engineer.name || '').trim()} ${(engineer.phone || '').trim()}`.trim()
    if (eng !== '') lines.push(eng)
  }
  return lines.join('\n')
}
