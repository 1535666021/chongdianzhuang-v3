/* ============================================================
 * P0-305 双轨 · 新轨 normalize（纯增量出口层，老引擎函数体禁动）
 * 原则：每个字段独立从原始 block 文本计算，不读老轨结果——保证对拍意义；
 *       只加不减：老轨字段名/语义/格式零变化，业务永远用老轨值。
 * 开关：localStorage cdz_dualtrack_compare='0' 关闭（默认开），关闭时调用方早退零开销。
 * 契约：specs/2026-12-22-feature-field-spec.md（八组字段）
 * ============================================================ */
import type { ParsedOrderItem, Track2Fields, ParseDiffEntry } from './parser-core'

export function isDualTrackCompareOn(): boolean {
  try { return localStorage.getItem('cdz_dualtrack_compare') !== '0' } catch { return true }
}

/** 设置页对拍总开关写入（默认开；'0'=关） */
export function setDualTrackCompareOn(on: boolean): void {
  try { localStorage.setItem('cdz_dualtrack_compare', on ? '1' : '0') } catch { /* 隐私模式等场景静默 */ }
}

/* 身份组 */
// 单号多前缀：ORA+日期+INS / BYDAH 系 / CGN / HW / 纯数字 10-20 位；独立 token（左右非字母数字）
const T2_ORDER_NO_RE = /(ORA[A-Z0-9]{8,}INS|BYD[A-Z0-9]{10,}|CGN[A-Z0-9]{8,}|HW\d{16,20}|(?<![A-Z0-9])\d{10,20}(?![A-Z0-9]))/
// 电话（左边界防长单号内误吸）
const T2_PHONE_RE = /(?<![A-Z0-9])1[3-9]\d{10}/
// 双联系人：「姓名（关系）? 电话」pair 全量
const T2_CONTACT_PAIR_RE = /([一-龥]{2,4})\s*(?:[（(]([^）)]*)[)）])?\s*((?<![A-Z0-9])1[3-9]\d{10})/g

/* 车辆组：VIN 17 位边界（禁从 20 位工单号截断） */
const T2_VIN_RE = /(?<![A-HJ-NPR-Z0-9])(?=[A-HJ-NPR-Z0-9]*[A-Z])[A-HJ-NPR-Z0-9]{17}(?![A-HJ-NPR-Z0-9])/

/* 状态组：电表状态全引擎扫描 */
function t2MeterStatus(text: string): string | undefined {
  if (/电表已安装|已装表/.test(text)) return '已安装'
  if (/电表已申请|电表未申请|未装表/.test(text)) return '未申请'
  return undefined
}

/* 时间组：期望安装时间四模式（与 304 同口径，合并并集零冲突） */
function t2ExpectTime(text: string): string | undefined {
  const m1 = text.match(/\d{1,2}\.\d{1,2}(?:\s*[-~]\s*\d{1,2}\.\d{1,2})?/)
  if (m1) return m1[0].replace(/\s+/g, '')
  const m2 = text.match(/权益到期时间[:：]?\s*(\d{4}[-/.]\d{1,2}[-/.]\d{1,2})/)
  if (m2) return m2[1]
  const m3 = text.match(/约?(\d{1,2})\s*周左右?/)
  if (m3) return m3[0].replace(/\s+/g, '')
  return undefined
}

/* 备注组：rawRemark——除地址/身份 token 与「是/否」分隔词外全文留存（口径对齐 304，新轨独立计算以便对拍） */
function t2RawRemark(block: string): string | undefined {
  const text = block.replace(/\s+/g, ' ').trim()
  if (!text) return undefined
  const kept = text.split(' ').filter((tok) =>
    tok !== '是' && tok !== '否' &&
    !/[省市区县镇村路街巷号楼栋单元室]/.test(tok) && // 地址样 token 剔除
    !T2_VIN_RE.test(tok) && // VIN 已入字段
    !T2_ORDER_NO_RE.test(tok) && // 单号已入字段
    !T2_PHONE_RE.test(tok) // 电话已入字段
  )
  return kept.join(' ') || undefined
}

/* 质量组：地址待整理 sanity（与 304 同口径） */
const T2_GEO_NAME_RE = /^[一-龥]{2,4}(区|县|市|省)$/
function t2AddressIsolate(text: string, t2: Track2Fields): boolean {
  if (t2.orderNo) return false // 单号提得出不判崩溃型
  if (t2.orderNo === undefined && !/(ORA[A-Z0-9]{8,}INS|BYD[A-Z0-9]{10,}|CGN[A-Z0-9]{8,}|HW\d{16,20}|(?<![A-Z0-9])\d{10,20}(?![A-Z0-9]))/.test(text)) return true
  return false
}

/** 新轨 normalize：独立从 block 计算全部新轨字段（不读老轨结果） */
export function normalizeTrack2(block: string): Track2Fields {
  const text = block.replace(/\s+/g, ' ').trim()
  const t2: Track2Fields = {}
  const on = text.match(T2_ORDER_NO_RE)
  if (on) t2.orderNo = on[0]
  const ms = t2MeterStatus(text)
  if (ms) t2.meterStatus = ms
  const vin = text.match(T2_VIN_RE)
  if (vin) t2.vin = vin[0]
  // 双联系人：全部 name+phone pair（电话左边界已在 pair 正则内；主联系人排除——老轨 contacts 仅双联系人）
  const pairs: Array<{ relation: string; name: string; phone: string }> = []
  const primaryPhone = (text.match(T2_PHONE_RE) || [])[0] || ''
  for (const m of text.matchAll(T2_CONTACT_PAIR_RE)) {
    const name = m[1]
    const phone = m[3] || ''
    const relation = (m[2] && /[一-龥]/.test(m[2]) ? m[2] : '') || '联系人'
    if (name && phone && phone !== primaryPhone) pairs.push({ relation, name, phone })
  }
  if (pairs.length) t2.contacts = pairs
  const rr = t2RawRemark(block)
  if (rr) t2.rawRemark = rr
  const et = t2ExpectTime(text)
  if (et) t2.appointmentDate = et
  t2.addressIsolate = t2AddressIsolate(text, t2)
  return t2
}

/** 对拍：新轨 vs 老轨逐字段比对（新值非空且≠老值→差异；业务永远老轨） */
export function computeParseDiff(item: ParsedOrderItem, t2: Track2Fields): ParseDiffEntry[] {
  const diffs: ParseDiffEntry[] = []
  const push = (field: string, oldV: string, newV: string | undefined, fillReason: string, conflictReason: string) => {
    if (!newV) return
    if (oldV === newV) return
    if (!oldV) diffs.push({ field, oldValue: oldV, newValue: newV, reason: fillReason })
    else diffs.push({ field, oldValue: oldV, newValue: newV, reason: conflictReason })
  }
  push('orderNo', item.orderNo || '', t2.orderNo, '新轨补齐单号（老轨未识别前缀）', '两轨单号不一致')
  push('meterStatus', item.meterStatus || '', t2.meterStatus, '新轨识别电表状态', '两轨电表状态不一致')
  push('vin', item.vin || '', t2.vin, '新轨识别 VIN（17 位边界）', '两轨 VIN 不一致')
  const oldC = item.contacts?.length ? JSON.stringify(item.contacts) : ''
  const newC = t2.contacts?.length ? JSON.stringify(t2.contacts) : ''
  push('contacts', oldC, newC || undefined, '新轨补齐双联系人', '两轨联系人不一致')
  push('rawRemark', item.rawRemark || '', t2.rawRemark, '新轨留存原始备注', '两轨原始备注不一致')
  push('appointmentDate', item.appointmentDate || '', t2.appointmentDate, '新轨识别期望时间', '两轨期望时间不一致')
  if (t2.addressIsolate && !item._addressIsolate) {
    diffs.push({ field: 'addressIsolate', oldValue: 'false', newValue: 'true', reason: '新轨判地址待整理（老轨未判）' })
  }
  return diffs
}
