// P0-293 台账对账：人级比对引擎（只核人、不核价格；多号多名硬需求）
import type { Order } from '@/types'
import { cleanNameText, cleanAddressText, type LedgerPerson } from './parseLedger'

export interface SysPerson {
  order: Order
  phones: string[] // 宽电话集合 = order.phone + 原文全部 11 位数字
  names: string[] // 姓名写法集合（系统字段 + 原文子串验证锚点）
  address: string
}

export interface OkPair { sys: SysPerson; ledger: LedgerPerson }
export interface MismatchPair { sys: SysPerson; ledger: LedgerPerson; reasons: string[] }
export interface SysOnlyRow { sys: SysPerson }
export interface LedgerOnlyRow { ledger: LedgerPerson }

export interface ReconcileResult {
  ok: OkPair[]
  mismatch: MismatchPair[]
  sysOnly: SysOnlyRow[]
  ledgerOnly: LedgerOnlyRow[]
}

const PHONE11 = /\d{11}/g

/** 原始记录界定：批量导入留存的原始粘贴文本；无原文用全部字段拼接兜底 */
export function rawTextOf(order: Order): string {
  if (order.rawText && order.rawText.trim()) return order.rawText
  return [order.customerName, order.phone, order.address, order.orderNo, order.vin, order.brandName, order.platformName, order.remark]
    .filter(Boolean)
    .join(' ')
}

/** 系统侧宽身份构造：电话集合=order.phone+原始记录全部11位号；姓名=台账侧清洗名做子串验证 */
export function buildSysPerson(order: Order): SysPerson {
  const text = rawTextOf(order)
  const phones = new Set<string>()
  const own = cleanNameText(order.phone ?? '').replace(/\D/g, '')
  if (own) phones.add(own)
  for (const m of text.matchAll(PHONE11)) phones.add(m[0])
  const names = [cleanNameText(order.customerName)]
  for (const c of order.contacts ?? []) {
    const n = cleanNameText(c.name)
    if (n) names.push(n)
  }
  return { order, phones: [...phones], names, address: cleanAddressText(order.address) }
}

function ledgerPhoneHit(ledgerPhone: string, sys: SysPerson): boolean {
  if (!ledgerPhone) return false
  if (sys.phones.includes(ledgerPhone)) return true
  return ledgerPhone.length >= 7 && sys.phones.some((p) => p.includes(ledgerPhone) || ledgerPhone.includes(p))
}

/** 姓名命中：台账清洗名 == 系统任一写法；或（≥2字）出现在原文中（写法不同硬需求） */
function nameHit(ledgerName: string, sys: SysPerson): boolean {
  if (!ledgerName) return false
  if (sys.names.includes(ledgerName)) return true
  return ledgerName.length >= 2 && rawTextOf(sys.order).replace(/[\s　]/g, '').includes(ledgerName)
}

function addressHit(ledgerAddress: string, sys: SysPerson): boolean {
  if (!ledgerAddress) return false
  const a = sys.address
  if (!a) return false
  // 先去行政区划字符（省市县区），防「安徽省合肥市」这类前缀把同城不同区误配
  const strip = (s: string) => s.replace(/[省市区县]/g, '')
  const la = strip(ledgerAddress)
  const sa = strip(a)
  if (!la || !sa) return false
  if (sa.includes(la) || la.includes(sa)) return true
  const [long, short] = sa.length >= la.length ? [sa, la] : [la, sa]
  for (let i = 0; i + 6 <= long.length; i++) {
    if (short.includes(long.slice(i, i + 6))) return true
  }
  return false
}

/**
 * 比对主流程：
 * ① 台账人电话命中系统宽电话集合 + 姓名命中 + 地址通过 = ✔
 * ② 电话命中但姓名或地址存疑 = 🟠
 * ③ 电话未命中再按（清洗姓名+地址核心段）试配，配上也归 🟠
 * ④ 系统有台账无 = 🔴；台账有系统无 = 🟡
 */
export function reconcilePeople(sysList: SysPerson[], ledgerList: LedgerPerson[]): ReconcileResult {
  const result: ReconcileResult = { ok: [], mismatch: [], sysOnly: [], ledgerOnly: [] }
  const matchedSys = new Set<Order>()
  const usedLedger = new Set<LedgerPerson>()
  for (const ledger of ledgerList) {
    let hit: SysPerson | null = null
    for (const sys of sysList) {
      if (ledgerPhoneHit(ledger.phone, sys)) { hit = sys; break }
    }
    if (hit) {
      usedLedger.add(ledger)
      matchedSys.add(hit.order)
      const reasons: string[] = []
      if (!nameHit(ledger.name, hit)) reasons.push('姓名不符')
      if (!addressHit(ledger.address, hit)) reasons.push('地址不符')
      if (reasons.length === 0) result.ok.push({ sys: hit, ledger })
      else result.mismatch.push({ sys: hit, ledger, reasons })
    }
  }
  for (const ledger of ledgerList) {
    if (usedLedger.has(ledger)) continue
    for (const sys of sysList) {
      if (matchedSys.has(sys.order)) continue
      if (nameHit(ledger.name, sys) && addressHit(ledger.address, sys)) {
        usedLedger.add(ledger)
        matchedSys.add(sys.order)
        result.mismatch.push({ sys, ledger, reasons: ['电话未命中，姓名+地址试配'] })
        break
      }
    }
  }
  for (const sys of sysList) {
    if (!matchedSys.has(sys.order)) result.sysOnly.push({ sys })
  }
  for (const ledger of ledgerList) {
    if (!usedLedger.has(ledger)) result.ledgerOnly.push({ ledger })
  }
  return result
}

/** 台账疑似同人搜索：仅 🔴 组触发。原文全部 11 位号 + 姓名写法拿去台账名单回搜 */
export function searchLedgerForOrder(sys: SysPerson, ledgerList: LedgerPerson[]): LedgerPerson[] {
  const text = rawTextOf(sys.order).replace(/[\s　]/g, '')
  const phones = new Set<string>()
  for (const m of text.matchAll(PHONE11)) phones.add(m[0])
  const names = new Set(sys.names.filter(Boolean))
  const hits: LedgerPerson[] = []
  for (const ledger of ledgerList) {
    if (phones.has(ledger.phone)) { hits.push(ledger); continue }
    for (const n of names) {
      if (n && (ledger.name === n || (ledger.name.length >= 2 && text.includes(ledger.name)))) { hits.push(ledger); break }
    }
  }
  return hits
}
