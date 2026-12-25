/* ============================================================
 * P0-304：地址待整理隔离判定（宁可多进隔离，不可污染正常单）
 * 派生自订单当前字段——修复 orderNo/姓名/地址后自动回正常区；
 * 唯 rawText 缺失且解析时打过标的存量单靠存储标记（无字段可派生）。
 * ============================================================ */
import type { Order } from '@/types'
import { REGIONS } from '@/constants/order'

// P0-304：人名命中地名（区县市省后缀）——与 parser-engines markAddressIsolate 同源
const GEO_NAME_RE = /^[一-龥]{2,4}(区|县|市|省)$/

export function needsAddressIsolate(o: Order): boolean {
  if (o.status === '已完成' || o.status === '回收站') return false // 历史完成/回收单不参与分拣
  const raw = (o.rawText || '').trim()
  if (o.addressIsolate && !raw) return true // P0-304：rawText 缺失存量单（人工处理位）
  if (raw && !o.orderNo) return true // 有原文却提不出单号=崩溃型（方兴春/章单实证）
  const name = (o.customerName || '').trim()
  if (name && ((REGIONS as readonly string[]).includes(name) || GEO_NAME_RE.test(name))) return true // 人名命中地名（章单 name=迎江区实证）
  const a = (o.address || '').trim()
  if (!a) return false
  if (a.includes(' ') || a.length >= 40) return true // 含空格/超长=整段原文
  // P0-324：规则5收窄豁免——省+市+区/县完整结构（^省.+市.+区/县），或含现代小区锚点（小区/苑/园/府/城/广场/中心）=已结构化地址，豁免隔离；只加不减，前置规则（空格/超长/地名撞名）不受影响
  if (/^.{2,8}省.{2,12}市.{1,12}(区|县)/.test(a) || /(小区|苑|园|府|城|广场|中心)/.test(a)) return false
  if (a.length >= 8 && !/[镇乡村路街巷楼栋楼]/.test(a)) return true // 偏长无结构锚点=整段原文（锚点禁单/号/元/室——prose 撞字）
  return false
}
