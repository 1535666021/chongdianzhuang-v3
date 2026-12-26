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

// P0-295 清洗唯一出口：主匹配与原文回查两路径逐字共用同一清洗链，禁各路径私洗
/** 比对层统一清洗：全角转半角+去所有空格（含全角）+去标点+小写（与解析层口径分离） */
export function cleanMatchText(v: unknown): string {
  // 全角字母数字先转半角再小写（cleanAddressText 不含此步，姓名清洗含——此处补齐，保证比对层全角/半角同址同判）
  return cleanAddressText(v)
    .replace(/[Ａ-Ｚａ-ｚ０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0))
    .toLowerCase()
}
/** 行政区划剥离（地址专用第二步，防「安徽省合肥市」前缀误配） */
export function stripRegionChars(s: string): string {
  return s.replace(/[省市区县]/g, '')
}
/** 地址比对核心：双方清洗+剥离后走包含/6字滑窗——两条路径唯一地址判据 */
export function addressMatchCore(aRaw: string, bRaw: string): boolean {
  const a = stripRegionChars(cleanMatchText(aRaw))
  const b = stripRegionChars(cleanMatchText(bRaw))
  if (!a || !b) return false
  if (a.includes(b) || b.includes(a)) return true
  const [long, short] = a.length >= b.length ? [a, b] : [b, a]
  for (let i = 0; i + 6 <= long.length; i++) {
    if (short.includes(long.slice(i, i + 6))) return true
  }
  return false
}
/** 回查路径统一文本：原始记录过与地址同一条清洗链（全角/空格/标点/小写全同） */
export function cleanedRawTextOf(order: Order): string {
  return cleanMatchText(rawTextOf(order))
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
  return ledgerName.length >= 2 && cleanedRawTextOf(sys.order).includes(ledgerName)
}

function addressHit(ledgerAddress: string, sys: SysPerson): boolean {
  if (!ledgerAddress || !sys.address) return false
  // P0-295：唯一地址判据归并 addressMatchCore（清洗+剥离两路径共用），本函数仅作空值守卫
  return addressMatchCore(ledgerAddress, sys.address)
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
  const text = cleanedRawTextOf(sys.order) // P0-295：与主匹配同一清洗链，不再私洗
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

// P0-293-R1-B：双栏配对对齐行序（纯函数，展示层专用；不动比对结论）
export type BadField = 'name' | 'phone' | 'address'
export interface AlignedRow {
  sys: SysPerson | null
  ledger: LedgerPerson | null
  kind: 'ok' | 'mismatch' | 'sysOnly' | 'ledgerOnly'
  bad: BadField[]
}
export function badFieldsOf(reasons: string[]): BadField[] {
  const bad = new Set<BadField>()
  for (const r of reasons) {
    // 精确短语匹配：试配理由串含「姓名+地址」字样但两字段实际已配上，不得标红
    if (r.includes('姓名不符')) bad.add('name')
    if (r.includes('电话未命中')) bad.add('phone')
    if (r.includes('地址不符')) bad.add('address')
  }
  return [...bad]
}
/**
 * 行序：已配对（✔/🟠）按系统侧原顺序逐行并排 → 未配对系统单边🔴左列沉底（右占位）→ 未配对台账🟡右列沉底（左占位）。
 * 台账未配对沉底区保持台账原顺序；不引入新排序逻辑。
 */
export function alignPairedRows(sysList: SysPerson[], result: ReconcileResult, ledgerMonth: LedgerPerson[]): AlignedRow[] {
  const used = new Set<LedgerPerson>()
  const rows: AlignedRow[] = []
  const sysOnly: AlignedRow[] = []
  for (const sys of sysList) {
    const okP = result.ok.find((p) => p.sys.order.id === sys.order.id)
    const misP = result.mismatch.find((p) => p.sys.order.id === sys.order.id)
    if (okP) {
      rows.push({ sys, ledger: okP.ledger, kind: 'ok', bad: [] })
      used.add(okP.ledger)
    } else if (misP) {
      rows.push({ sys, ledger: misP.ledger, kind: 'mismatch', bad: badFieldsOf(misP.reasons) })
      used.add(misP.ledger)
    } else {
      sysOnly.push({ sys, ledger: null, kind: 'sysOnly', bad: [] })
    }
  }
  rows.push(...sysOnly)
  for (const ledger of ledgerMonth) {
    if (!used.has(ledger)) rows.push({ sys: null, ledger, kind: 'ledgerOnly', bad: [] })
  }
  return rows
}
