/**
 * P0-160：预约字段唯一读写层。
 * 预约数据 = 订单聚合内字段（appointmentDate/appointmentFrom/appointmentTo/
 * appointmentTime/appointmentPeriod/appointmentNote），本模块是唯一读写入口，
 * 域外禁止直触上述裸字段（订单类型定义、存储层与本层内部除外）。
 *
 * 业务口径承载（全部照旧，仅收拢入口）：
 *  - To=锚点：appointmentDate 恒写为区间止日；
 *  - To留空=与开始同日（P0-157-158）；
 *  - 排序按 To 主键 + 单日优先次级键（P0-157-158）；
 *  - 倒计时徽章 / 止日前夜橙条按 To（P0-145 / P0-142-R3）。
 */
import type { Order } from '@/types'
import { useOrderStore } from '@/stores/orderStore'
import { todayLocal } from '@/constants/availableWindow'
import { resolveDoneDate } from '@/shared/utils/orderCalc' // P0-230-R2：回填口径取完工日
import type { AppointmentInfo, AppointmentWriteInput, AppointmentWriteResult, CountdownBadge } from './types'

const DAY_MS = 24 * 60 * 60 * 1000

/** 统一读出口：任何组件读取预约信息只允许走这里 */
export function readAppointment(order: Order): AppointmentInfo {
  const isAppointed = order.status === '已预约'
  const from = order.appointmentFrom || order.appointmentDate || ''
  const to = order.appointmentTo || order.appointmentDate || from
  const time = order.appointmentTime || ''
  const isMissingDate = isAppointed && !to
  let displayText = ''
  if (isMissingDate) {
    displayText = '已预约·日期待补'
  } else if (from) {
    const f = from.replace(/-/g, '/')
    displayText = from === to ? f : `${f} ~ ${to.replace(/-/g, '/').slice(5)}`
    if (time) displayText = `${displayText} · ${time}`
  } else if (to) {
    displayText = to.replace(/-/g, '/')
    if (time) displayText = `${displayText} · ${time}`
  }
  return { from, to, time, note: order.appointmentNote, displayText, isAppointed, isMissingDate }
}

/**
 * 统一写入口：写入=置为已预约，内置联动校验——已预约必须有日期，无日期拒绝写入。
 * To 留空=与开始同日（单日预约）；appointmentDate 锚点恒写止日。
 */
export function writeAppointment(orderId: string, input: AppointmentWriteInput): AppointmentWriteResult {
  const from = (input.from || '').trim()
  if (!from) return { ok: false, reason: '预约失败：已预约必须有预约日期' }
  const finalTo = (input.to || '').trim() || from
  if (finalTo < from) return { ok: false, reason: '预约失败：结束日期不能早于开始日期' }
  useOrderStore.getState().updateOrder(orderId, {
    status: '已预约',
    appointmentFrom: from,
    appointmentTo: finalTo,
    appointmentDate: finalTo, // legacy 排序/今日口径锚点 = 区间止日（口径照旧）
    appointmentTime: input.time,
    appointmentPeriod: input.period ?? input.time,
    appointmentNote: input.note || undefined,
  })
  return { ok: true }
}

/** 清空预约 = 显式取消语义：状态回待办 + 清全部预约字段 */
export function cancelAppointment(orderId: string): void {
  useOrderStore.getState().updateOrder(orderId, {
    status: '待办',
    appointmentFrom: undefined,
    appointmentTo: undefined,
    appointmentDate: undefined,
    appointmentTime: undefined,
    appointmentPeriod: undefined,
    appointmentNote: undefined,
  })
}

/**
 * 导入路径唯一预约规范化口（原 P0-159 规则）。
 * 导入构造器（legacyMapper）不再直写预约裸字段——预约字段搬运在此完成：
 * 已预约但无日期 → 降级待办。
 */
export function normalizeForImport<T extends Order>(
  order: T,
  legacyOrder?: { appointmentDate?: string; appointmentTime?: string; status?: string },
): T {
  let result = (legacyOrder
    ? { ...order, appointmentDate: legacyOrder.appointmentDate, appointmentTime: legacyOrder.appointmentTime }
    : order) as T
  if (legacyOrder) {
    // 翻正（原 legacyMapper.shouldFlipToAppointed 迁入）：pending/待办 + 有预约日期与时段 → 已预约
    const rawStatus = legacyOrder.status || ''
    const hasDate = (legacyOrder.appointmentDate || '').trim() !== ''
    const hasTime = (legacyOrder.appointmentTime || '').trim() !== ''
    if ((rawStatus === 'pending' || result.status === '待办') && hasDate && hasTime) {
      result = { ...result, status: '已预约' } as T
    }
  }
  // 降级（原 P0-159 规则）：已预约但无日期 → 待办
  const info = readAppointment(result)
  if (info.isAppointed && info.isMissingDate) return { ...result, status: '待办' } as T
  return result
}

/** 存量自愈（main.tsx 启动钩子调用）：扫描已预约无日期存量脏单 → 规范化降级待办。幂等，无脏单零写入 */
export function healMissingAppointments(): number {
  const store = useOrderStore.getState()
  const broken = store.orders.filter((o) => {
    const info = readAppointment(o)
    return info.isAppointed && info.isMissingDate
  })
  broken.forEach((o) => store.updateOrder(o.id, { status: '待办' }))
  if (broken.length > 0) console.log(`[P0-160] 预约存量自愈：${broken.length} 单「已预约无日期」→ 降级待办`)
  return broken.length
}

/** 存量清洗（P0-229-R2，App.tsx 启动修复链挂载，幂等）：旧解析器遗留的预约字段一律清空并备注留痕，
 * 预约信息一律以人工预约（约装日历）为准。三步：①rawText 非空才处理；②清空前把原 appointmentDate
 * 写进备注首行"原识别日期：<原值>"（保留原文不换格式）；③清三字段 appointmentDate/appointmentTime/
 * appointmentState（若存在即清——appointmentState 不在 Order 类型上则跳过）。 */
export function purgeLegacyAppointmentDates(): number {
  const store = useOrderStore.getState()
  const legacy = store.orders.filter((o) => (o.appointmentDate ?? '').trim() !== '')
  let count = 0
  legacy.forEach((o) => {
    if (!(o.rawText ?? '').trim()) return // 第一步：rawText 空的跳过
    if (o.appointmentDateSource === 'expect') return // P0-304：解析提炼的期望安装时间豁免清洗（新旧口径互保，互不动）
    const note = o.notes ?? ''
    if (note.includes('原识别日期：')) return // 幂等：已留痕的不再处理
    const tracedNote = `原识别日期：${o.appointmentDate}${note ? '\n' + note : ''}` // 第二步：原值写备注首行，原文不换格式
    const cleared: Record<string, unknown> = { appointmentDate: '', appointmentTime: '', notes: tracedNote } // 第三步：清三字段
    if ('appointmentState' in o) cleared.appointmentState = ''
    store.updateOrder(o.id, cleared as Parameters<typeof store.updateOrder>[1])
    count++
  })
  if (count > 0) console.log(`[P0-229-R2] 存量预约日期清洗：${count} 单（清字段+备注留痕，走人工预约）`)
  return count
}

/** 存量归位回填（P0-230 复验打回重做，App.tsx 启动修复链挂载于 purgeLegacyAppointmentDates 之后，幂等一次）：
 * 平台含京东 + 无显式 company + 已完成 的存量单按完工日三段回填——
 * 完工日 2026-10-01~2026-11-02 → daomei；< 2026-10-01 → benyang；≥ 2026-11-03 一律不动（新单挂未分公司等用户选）。 */
export function backfillCompanyByDoneDate(): number {
  const store = useOrderStore.getState()
  const doneOrders = store.orders.filter(
    (o) => o.company !== 'benyang' && o.company !== 'daomei'
      && /京东/.test(o.platformName || o.platform || '')
      && o.status === '已完成'
  )
  let daomei = 0
  let benyang = 0
  doneOrders.forEach((o) => {
    const d = resolveDoneDate(o)
    if (d >= '2026-10-01' && d <= '2026-11-02') {
      store.updateOrder(o.id, { company: 'daomei' })
      daomei++
    } else if (d < '2026-10-01') {
      store.updateOrder(o.id, { company: 'benyang' })
      benyang++
    }
    // ≥ 2026-11-03：一律不动
  })
  if (daomei > 0 || benyang > 0) console.log(`[P0-230] 存量归位回填：daomei ${daomei} 单（10/1-11/2），benyang ${benyang} 单（<10/1）`)
  return daomei + benyang
}

/** 排序主键（P0-157-158 迁入）：预约排序值=止日时间戳，空值回退 createdAt 兜底 */
export function appointmentSortTs(order: Order): number {
  const ts = Date.parse(readAppointment(order).to || '')
  return Number.isNaN(ts) ? order.createdAt || 0 : ts
}

/** 排序次级键辅助（P0-157-158 迁入）：跨天区间单=true（From<To），精确单日单=false */
export function isRangeAppointment(order: Order): boolean {
  const info = readAppointment(order)
  return !!info.from && !!info.to && info.from < info.to
}

/** 倒计时徽章（P0-145 迁入）：按止日计算，每次渲染按当天动态算；未约单（无日期）与已完成单不显示 */
/** P0-304-R1：倒计时日期解析——兼容 M.D / M.D-M.D（本年推算，区间取止日）；解析不出返回 null（不显 NaN） */
function resolveCountdownDate(raw: string, year: number): string | null {
  const s = (raw || '').trim()
  if (!s) return null
  const md = s.match(/^(\d{1,2})\.(\d{1,2})(?:[-\u2013\u2014/~](\d{1,2})\.(\d{1,2}))?$/)
  if (md) {
    const mm = Number(md[3] ? md[3] : md[1])
    const dd = Number(md[4] ? md[4] : md[2])
    const dt = new Date(year, mm - 1, dd)
    if (dt.getFullYear() === year && dt.getMonth() === mm - 1 && dt.getDate() === dd) {
      return `${year}-${String(mm).padStart(2, '0')}-${String(dd).padStart(2, '0')}`
    }
    return null
  }
  const ts = Date.parse(s)
  if (!Number.isNaN(ts)) {
    const d = new Date(ts)
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  }
  return null
}

export function getAppointmentCountdown(order: Order, today: string = todayLocal()): CountdownBadge | null {
  const raw = readAppointment(order).to
  if (!raw || order.status === '已完成') return null
  const date = resolveCountdownDate(raw, new Date().getFullYear())
  if (!date) return null // P0-304-R1：解析不出不显示（原文行已显原值），禁显 NaN
  const diff = Math.round((new Date(date + 'T00:00:00').getTime() - new Date(today + 'T00:00:00').getTime()) / DAY_MS)
  if (diff < 0) return { text: `已过期${-diff}天`, tone: 'expired' }
  if (diff === 0) return { text: '今天装', tone: 'today' }
  if (diff === 1) return { text: '明天装', tone: 'tomorrow' }
  return { text: `还剩${diff}天`, tone: 'future' }
}

/** 区间展示文本（原 appointmentCountdown.formatAppointmentRange 迁入）：= readAppointment().displayText */
export function formatAppointmentRange(order: Order): string {
  return readAppointment(order).displayText
}

/** P0-315：存量清洗——expect 来源功率假预约（甲方 20:26 实证链：3.5KW→appointmentDate='3.5'→按本年读→过期 294 天）
 * 命中=appointmentDateSource==='expect' 且值匹配 ^\d{1,2}\.\d{1,2}$ 且 rawText 含「同值+功率单位(KW/kW/K/千瓦/W/瓦)」；
 * 清 appointmentDate/from/to/source（rawRemark 留痕不动）；手约/非 expect 来源一律不动（与 P0-229-R1 豁免链互补零误伤）；
 * 幂等=清后 source 置空不再命中；dryRun 只列清单不写 */
export function cleanExpectPowerPollution(dryRun = false): { scanned: number; hits: string[] } {
  const store = useOrderStore.getState()
  const hits: string[] = []
  const patched = store.orders.map((o) => {
    if (o.appointmentDateSource !== 'expect') return o
    const v = (o.appointmentDate || '').trim()
    if (!/^\d{1,2}\.\d{1,2}$/.test(v)) return o
    const raw = o.rawText || ''
    if (!raw.includes(v)) return o
    const powerRe = new RegExp(`${v.replace('.', '\\.')}\s*(?:kw|千瓦|k|w|瓦)`, 'i')
    if (!powerRe.test(raw)) return o
    hits.push(`${o.orderNo || o.id}｜expect '${v}'（rawText 含 ${v}+功率单位）`)
    if (dryRun) return o
    return { ...o, appointmentDate: '', appointmentFrom: undefined, appointmentTo: undefined, appointmentDateSource: undefined }
  })
  if (!dryRun && hits.length) store.setOrders(patched)
  return { scanned: store.orders.length, hits }
}
