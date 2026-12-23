/* ============================================================
 * P0-308：业务不变量断言清单（构建时拦截结构性短路，甲方 22:08 令）
 * 教训溯源：P0-304-R2 比亚迪默认被 useBatchParser 预处理短路，
 *           代码三证全绿仍带病上线 12 天——此类"结构性短路"人工核验不可见，
 *           故把业务不变量落成构建闸：violated 非空 → 构建红。
 * 口径：纯函数+脱敏样例驱动，零接触真实订单数据。
 * 结构：本文件只声明"查什么"（清单+检查函数）；
 *       注入的 ctx 提供"怎么跑"（I1/I2 的导入全链管线=真源码预处理序，
 *       由 scripts/check-invariants.mjs 从 useBatchParser.ts 提取构造——断言永远测真链路）。
 * ============================================================ */

import { sortOrders } from '@/features/order/hooks/useOrderList'
import { todayLocal } from '@/constants/availableWindow'
import { tagSlotStates } from '@/features/order/components/OrderCardTags'
import * as orderCalc from '@/shared/utils/orderCalc'
import type { Order } from '@/types'

export interface InvariantViolation { name: string; detail: string }
export interface InvariantContext {
  /** I1/I2 导入全链：脱敏文本 → 解析 → useBatchParser 同款预处理序 → parsedItemsToOrders */
  runImportPipeline: (text: string) => Order[]
  /** I6 SW 缓存层 QuotaExceeded 降级断言（脚本注入：真源码提取 sw.js 缓存链+mock caches） */
  runSwQuotaProbe: () => { crashed: boolean; warned: boolean; attemptedWrite: boolean }
  /** I7 启动链 phase 容错断言（脚本注入：真源码提取 App.tsx phase 循环+mock 存储抛错 phase） */
  runPhaseFaultProbe: () => { crashed: boolean; phasesAfterFaultRan: number }
}

/** 递归有限性断言：对象/数组/标量中所有 number 字段不得 NaN/Infinity（I3 用） */
function collectNonFinite(value: unknown, path = ''): string[] {
  const bad: string[] = []
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) bad.push(`${path}=${value}`)
    return bad
  }
  if (Array.isArray(value)) {
    value.forEach((v, i) => bad.push(...collectNonFinite(v, `${path}[${i}]`)))
    return bad
  }
  if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      bad.push(...collectNonFinite(v, path ? `${path}.${k}` : k))
    }
  }
  return bad
}

/** 脱敏样例：比亚迪无平台词（P0-304-R2 真机同款脱敏） */
export const SAMPLE_BYD_NO_PLATFORM = '测丙\n13800002222 安徽省安庆市怀宁县某镇某村\n比亚迪 7KW'
/** 脱敏样例：比亚迪含平台词京东（识别值优先） */
export const SAMPLE_BYD_WITH_JD = '测丁\n13800003333 安徽省安庆市怀宁县某镇某村\n比亚迪 京东 7KW'

export const INVARIANTS: { name: string; source: string; check: (ctx: InvariantContext) => InvariantViolation[] }[] = [
  {
    name: 'I1 比亚迪导入全链=均胜（含预处理）',
    source: 'P0-304-R2 根因：useBatchParser 预处理 !platformName→其他 短路 parser.ts:77 均胜默认',
    check: (ctx) => {
      const order = ctx.runImportPipeline(SAMPLE_BYD_NO_PLATFORM)[0]
      if (!order) return [{ name: 'I1', detail: '导入管线无产出' }]
      if (order.platformName !== '均胜') {
        return [{ name: 'I1', detail: `比亚迪无平台词导入后 platformName="${order.platformName}"（期望"均胜"）——预处理短路复发？` }]
      }
      return []
    },
  },
  {
    name: 'I2 识别值优先（比亚迪+京东=京东）',
    source: 'P0-304-R1/R2 口径：识别出平台值时永不覆盖',
    check: (ctx) => {
      const order = ctx.runImportPipeline(SAMPLE_BYD_WITH_JD)[0]
      if (!order) return [{ name: 'I2', detail: '导入管线无产出' }]
      if (order.platformName !== '京东') {
        return [{ name: 'I2', detail: `比亚迪+京东导入后 platformName="${order.platformName}"（期望"京东"）——识别值优先被破坏` }]
      }
      return []
    },
  },
  {
    name: 'I3 金额出口无 NaN/Infinity',
    source: 'RULES 0：金额/数量/费率计算唯一出口 orderCalc.ts；NaN 静默传播=对账爆雷',
    check: () => {
      const done: Order = {
        id: 'inv_sample', customerName: '测戊', phone: '13800004444',
        address: '安徽省安庆市怀宁县某镇某村', brandName: '比亚迪', powerKw: '7',
        packageMeters: '30', customerPrice: 300, platformFee: 30, serviceFee: 300,
        materialCost: 200, actualProfit: 0, notes: '安装 30米套餐',
        actualInstallDate: '2026-12-22', completeDate: '2026-12-22', createdAt: 1766000000000,
        status: '已完成', updatedAt: 1766000000000, platform: '均胜', region: '安庆',
        meterStatus: '已安装', installType: '壁挂', materials: [], vin: '', orderNo: 'INV001',
        remark: '', rawText: '', rawRemark: '', serviceType: '安装', pileName: '', vehicleModel: '',
        installMode: '地面', subBrand: '', contacts: [], dupQuarantine: false,
      } as unknown as Order
      const outs: Record<string, unknown> = {}
      outs.serviceFee = orderCalc.getOrderServiceFee(done)
      outs.platformFee = orderCalc.getOrderPlatformFee(done, done.customerPrice ?? 0)
      outs.overFee = orderCalc.calcOverFee(10, 30, 45)
      outs.addonTotal = orderCalc.calcAddonTotal([{ quantity: 2, unitPrice: 35 }])
      outs.businessDate = orderCalc.getOrderBusinessDate(done)
      outs.completedFinancials = orderCalc.getCompletedOrderFinancials(done)
      const bad = collectNonFinite(outs)
      return bad.map((b) => ({ name: 'I3', detail: `金额出口出现非有限值：${b}` }))
    },
  },
  {
    name: 'I4 预约排序口径（今日最顶/升序/沉底/最尾）',
    source: 'P0-277-R1 甲方口径：今天→未来升序→过去沉底→无预约最尾；方向按钮对预约维度无效',
    check: () => {
      // P0-308 修正：样例日期必须相对运行日构造（教训=隔夜首跑 I4 红：写死 2026-12-22 当"今天"，次日运行全变过去单）
      const today = todayLocal()
      const shift = (offset: number) => {
        const d = new Date(`${today}T00:00:00`)
        d.setDate(d.getDate() + offset)
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
      }
      const mk = (id: string, appt: string): Order => ({ id, appointmentDate: appt, createdAt: 100 } as unknown as Order)
      const shuffled: Order[] = [mk('none', ''), mk('future', shift(5)), mk('past', shift(-3)), mk('today', today)]
      const got = sortOrders([...shuffled], { sortBy: 'appointmentDate', sortOrder: 'asc' } as never).map((o) => o.id)
      const want = ['today', 'future', 'past', 'none']
      if (JSON.stringify(got) !== JSON.stringify(want)) {
        return [{ name: 'I4', detail: `排序实=${got.join(',')} 期望=${want.join(',')}` }]
      }
      return []
    },
  },
  {
    name: 'I6 SW 缓存配额降级不静默崩（P1 外部预置坑）',
    source: 'PITFALLS 外部预置坑：caches.open/put 抛 QuotaExceeded 时 SW 静默崩/静默失败；口径=降级不缓存+console 告警',
    check: (ctx) => {
      const r = ctx.runSwQuotaProbe()
      const bad: InvariantViolation[] = []
      if (r.crashed) bad.push({ name: 'I6', detail: 'QuotaExceeded 场景 SW 缓存链抛出未捕获异常（静默崩）' })
      if (!r.warned) bad.push({ name: 'I6', detail: 'QuotaExceeded 降级后无 console 告警（静默失败复发）' })
      if (r.attemptedWrite) bad.push({ name: 'I6', detail: '降级路径仍尝试写缓存（未真正降级）' })
      return bad
    },
  },
  {
    name: 'I7 启动链 phase 存储抛错不中断（P2 外部预置坑）',
    source: 'PITFALLS 外部预置坑：隐私模式 localStorage.setItem 抛错须 phase 级跳过+后续照跑',
    check: (ctx) => {
      const r = ctx.runPhaseFaultProbe()
      const bad: InvariantViolation[] = []
      if (r.crashed) bad.push({ name: 'I7', detail: 'phase 存储抛错导致启动链整体中断' })
      if (r.phasesAfterFaultRan < 1) bad.push({ name: 'I7', detail: `故障 phase 之后仅 ${r.phasesAfterFaultRan} 个 phase 照跑（期望>=1）` })
      return bad
    },
  },
  {
    name: "I5 卡片槽位：'均胜'=有槽 / '其他'=缺槽",
    source: 'P0-210 G5：isSlotFilled 视"其他"为缺槽（304-R2 真机「缺 平台」根链末端）',
    check: () => {
      const mk = (platformName: string): Order => ({ id: 's', platformName, platform: platformName } as unknown as Order)
      const filled = tagSlotStates(mk('均胜'))
      const empty = tagSlotStates(mk('其他'))
      const bad: InvariantViolation[] = []
      if (filled.platform !== true) bad.push({ name: 'I5', detail: `platformName='均胜' 槽位=${filled.platform}（期望 true）` })
      if (empty.platform !== false) bad.push({ name: 'I5', detail: `platformName='其他' 槽位=${empty.platform}（期望 false=缺槽）` })
      return bad
    },
  },
]

export function runInvariants(ctx: InvariantContext): InvariantViolation[] {
  const all: InvariantViolation[] = []
  for (const inv of INVARIANTS) {
    try {
      all.push(...inv.check(ctx))
    } catch (error) {
      all.push({ name: inv.name, detail: `检查执行异常：${error instanceof Error ? error.message : String(error)}` })
    }
  }
  return all
}
