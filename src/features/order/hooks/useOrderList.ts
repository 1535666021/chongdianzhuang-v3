import { useMemo } from 'react'
import { useOrderStore } from '@/stores/orderStore'
import type { InstallType, Order, OrderFilter } from '@/types'
import { extractAreaTag, extractTimeTag, extractAreaChain, matchAreaChain } from '@/shared/utils/groupTags'
import { appointmentSortTs, isRangeAppointment, readAppointment } from '@/features/appointment/repository'
import { resolveDoneDate, resolveCompleteTime } from '@/shared/utils/orderCalc'
import { todayLocal } from '@/constants/availableWindow' // P0-228

export type TagMode = 'region' | 'time'

export { extractAreaTag }

/** 按筛选条件过滤订单（不含排序） */
export function filterOrders(orders: Order[], filter?: OrderFilter): Order[] {
  return orders.filter((order) => {
    if (filter?.status && order.status !== filter.status) {
      // P0-218 任务4：待补单归入待办 Tab 展示（态标区分，只增不改）
      if (!(filter.status === '待办' && order.status === '待补')) return false
    }
    if (filter?.platform && (order.platformName || order.platform) !== filter.platform) return false
    if (filter?.region && order.region !== filter.region) return false
    if (filter?.areaTag) {
      const tag = filter.areaTag
      // P0-095：标签同时兼容 区域字段 / 地址片区 / 时间月份 三种来源
      // P0-242：点选=该级及其下级全域（链上任一级命中）；region 字段/时间月份兼容保留
      const matches = order.region === tag || matchAreaChain(extractAreaChain(order.address), tag) || extractTimeTag(order) === tag
      if (!matches) return false
    }
    if (filter?.installType && order.installType !== filter.installType) return false
    if (filter?.brand && order.brandName !== filter.brand) return false
    if (filter?.dateRange) {
      const [start, end] = filter.dateRange
      // P0-160：预约日期筛选走模块读出口（口径=止日锚点，与 appointmentDate 恒一致）
      const apptTo = readAppointment(order).to
      if (!apptTo || apptTo < start || apptTo > end) return false
    }
    if (filter?.keyword) {
      const kw = filter.keyword.toLowerCase()
      // P0-312：全字段匹配（甲方令：数字一位/汉字单字也必须命中，禁最小长度门槛）——filterOrders 唯一出口内扩展；
      // 生效范围=已通过 L16-19 状态闸的当前页订单集，禁跨页穿透（红线）
      const fields: Array<string | undefined> = [
        order.customerName, order.phone, order.address, order.orderNo, order.vin,
        order.brandName, order.subBrand, order.platformName, order.installer,
        order.notes, order.remark, order.cardNote, order.rawRemark, order.surveyNote,
        order.completionNotes, order.vehicleModel, order.pileName, order.installMode,
        order.meterNumber, order.powerKw, order.packageMeters, order.serviceType,
        order.nature, order.completeDate, order.actualInstallDate,
      ]
      // P0-138：联系人数组展开——每个联系人姓名/手机均参与匹配（外联单搜联系人手机后四位必命中）
      for (const c of order.contacts || []) fields.push(c.name, c.phone)
      // P0-304：原始粘贴文本兜底——解析任何漏网字段原文必含
      fields.push(order.rawText)
      const matches = fields.some((value) => value?.toLowerCase().includes(kw))
      if (!matches) return false
    }
    return true
  })
}

function getSortValue(order: Order, sortBy: NonNullable<OrderFilter['sortBy']>) {
  if (sortBy === 'customerName') return order.customerName || ''
  if (sortBy === 'createdAt') return order.createdAt || 0
  // P0-106：业务时间混排（首页全部Tab默认口径）——预约>完工>创建 逐级回退，统一时间戳比较
  if (sortBy === 'businessTime') {
    const appt = Date.parse(readAppointment(order).to || '') // P0-160：业务时间取预约走模块读出口
    if (!Number.isNaN(appt)) return appt
    const done = Date.parse(order.completeDate || '')
    if (!Number.isNaN(done)) return done
    return order.createdAt || 0
  }
  // P0-106：预约排序空值回退创建时间（无预约单排尾部、按创建时间兜底）；今日置顶在 sortOrders
  // P0-157-158：预约排序主键 = 区间止日；P0-160：逻辑迁入预约模块读出口（appointmentSortTs）
  if (sortBy === 'appointmentDate') return appointmentSortTs(order)
  // P0-167：已完成Tab完工排序键=实际完工日（actualInstallDate→completeDate→createdAt回退，不沉底）
  if (sortBy === 'completeDate') {
    const ts = Date.parse(resolveDoneDate(order) || '')
    return Number.isNaN(ts) ? order.createdAt || 0 : ts
  }
  return ''
}

/** 排序：按 sortBy/sortOrder；预约时间排序时今日订单置顶 */
export function sortOrders(orders: Order[], filter?: OrderFilter): Order[] {
  const sortBy = filter?.sortBy || 'createdAt'
  const sortOrder = filter?.sortOrder || 'desc'
  const direction = sortOrder === 'asc' ? 1 : -1
  const today = todayLocal() // P0-228：本地时区（预约排序今日置顶判定，比较逻辑不动）

  return [...orders].sort((a, b) => {
    // P0-302+P0-311：已完成页完工排序——天级倒序（今天在上，天级键=resolveDoneDate 已含手改口径）；同天按完工时刻（resolveCompleteTime 唯一出口，本地 HH:mm）倒序（晚的在上）；
    // 无时刻字段→同天回退原口径（返回0维持稳定排序）；resolveDoneDate 链与统计/对账口径零触碰
    if (sortBy === 'completeDate') {
      const aDay = (resolveDoneDate(a) || '').slice(0, 10)
      const bDay = (resolveDoneDate(b) || '').slice(0, 10)
      if (aDay !== bDay) return aDay < bDay ? -direction : direction // desc：天晚在前
      // P0-311：同天时刻键走唯一出口（手改以改后时刻为准）
      const aTime = (resolveCompleteTime(a) || '').slice(11, 16)
      const bTime = (resolveCompleteTime(b) || '').slice(11, 16)
      if (aTime && bTime && aTime !== bTime) return aTime < bTime ? -direction : direction // desc：同天晚完工在前
      return 0
    }
    if (sortBy === 'appointmentDate') {
      // P0-277：已预约 Tab 甲方口径——今天及未来按止日升序（今天自然最前）；过去单沉底；同日按时段上午<中午<下午<晚上；区间单次级在后（保 P0-157-158）
      const SLOT_ORDER: Record<string, number> = { '上午': 0, '中午': 1, '下午': 2, '晚上': 3 }
      const aDate = readAppointment(a).to || ''
      const bDate = readAppointment(b).to || ''
      const key = (d: string) => d === '' ? '9999-12-31' : d // P0-277-R1：空串（无预约）归沉底组内最尾（P0-106）
      const aPast = aDate < today // P0-277-R1：空串<'YYYY-MM-DD' 恒真，无预约单沉底
      const bPast = bDate < today
      if (aPast !== bPast) return aPast ? 1 : -1
      if (aDate !== bDate) return key(aDate) < key(bDate) ? -1 : 1
      const aSlot = SLOT_ORDER[readAppointment(a).time] ?? 9
      const bSlot = SLOT_ORDER[readAppointment(b).time] ?? 9
      if (aSlot !== bSlot) return aSlot - bSlot
      return (isRangeAppointment(a) ? 1 : 0) - (isRangeAppointment(b) ? 1 : 0)
    }
    const aValue = getSortValue(a, sortBy)
    const bValue = getSortValue(b, sortBy)
    if (typeof aValue === 'number' && typeof bValue === 'number') {
      if (aValue !== bValue) return (aValue - bValue) * direction
      // P0-157-158：预约主键（止日）相同的次级键——精确单日单（From===To）在前，跨天区间单（From<To）在后；
      // 区间单之间更次级次序维持现状（返回0走稳定排序），次级键不随升降序翻转
      // P0-277：appointmentDate 区间次级键已上移至专属分支（全 return），此处不再保留死代码
      return 0
    }
    return String(aValue).localeCompare(String(bValue), 'zh-CN') * direction
  })
}

/** 标签云计数：time 模式取月份标签，region 模式从 address 提取片区 */
export function extractRegionTags(orders: Order[], mode: TagMode): { label: string; count: number }[] {
  // P0-242：region 模式改胶囊层级化——一单计入省/市/区县/乡镇各级（层级累计），
  // 层级定序→同级单数降序→「其他」永远末位；time 模式维持原口径
  if (mode === 'region') {
    const counts = new Map<string, { count: number; level: number }>()
    orders.forEach((order) => {
      const chain = extractAreaChain(order.address)
      if (!chain) {
        const cur = counts.get('其他') || { count: 0, level: 4 }
        counts.set('其他', { count: cur.count + 1, level: 4 })
        return
      }
      const levels: Array<[string | null, number]> = [
        [chain.province, 0], [chain.city, 1], [chain.district, 2], [chain.township, 3],
      ]
      levels.forEach(([name, level]) => {
        if (!name) return
        const cur = counts.get(name) || { count: 0, level }
        counts.set(name, { count: cur.count + 1, level: Math.min(cur.level, level) })
      })
    })
    return [...counts.entries()]
      .map(([label, v]) => ({ label, count: v.count, level: v.level }))
      .sort((a, b) => a.level - b.level || b.count - a.count || a.label.localeCompare(b.label, 'zh-CN'))
      .map(({ label, count }) => ({ label, count }))
  }
  const counts = new Map<string, number>()
  orders.forEach((order) => {
    counts.set(extractTimeTag(order), (counts.get(extractTimeTag(order)) || 0) + 1)
  })
  return [...counts.entries()]
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, 'zh-CN'))
}

/** 安装类型计数（排除空值与「其他」） */
export function extractTypeCounts(orders: Order[]): { label: InstallType; count: number }[] {
  const counts = new Map<InstallType, number>()
  orders.forEach((order) => {
    const type = order.installType
    if (type && type !== '其他') counts.set(type, (counts.get(type) || 0) + 1)
  })
  return [...counts.entries()].map(([label, count]) => ({ label, count }))
}

/** 品牌选项：从 brandName 动态提取，去重过滤空值与「其他」，按字母排序 */
export function extractBrandOptions(orders: Order[]): string[] {
  const set = new Set<string>()
  orders.forEach((order) => {
    const brand = order.brandName
    if (brand && brand !== '其他') set.add(brand)
  })
  return [...set].sort((a, b) => a.localeCompare(b, 'zh-CN'))
}

/** 平台选项：从 platformName/platform 动态提取，去重过滤空值与「其他」 */
export function extractPlatformOptions(orders: Order[]): string[] {
  const set = new Set<string>()
  orders.forEach((order) => {
    const platform = order.platformName || order.platform
    if (platform && platform !== '其他') set.add(platform)
  })
  return [...set].sort((a, b) => a.localeCompare(b, 'zh-CN'))
}

export function useOrderList(filter?: OrderFilter) {
  const orders = useOrderStore((state) => state.orders)

  // P0-199-R1：隔离单不进主页/任何过滤列表
  const visibleOrders = useMemo(() => orders.filter((o) => !o.dupQuarantine), [orders])
  const filteredOrders = useMemo(() => {
    return sortOrders(filterOrders(visibleOrders, filter), filter)
  }, [visibleOrders, filter])

  const stats = useMemo(() => {
    // P0-199-R1：计数同过滤（隔离单不计入）
    const total = visibleOrders.length
    const pending = visibleOrders.filter((o) => o.status === '待办').length
    const scheduled = visibleOrders.filter((o) => o.status === '已预约').length
    const completed = visibleOrders.filter((o) => o.status === '已完成').length
    return { total, pending, scheduled, completed }
  }, [visibleOrders])

  return { orders: filteredOrders, stats }
}
