export const DEFAULT_OVER_PRICE = 45
export const DEFAULT_PACKAGE_METERS = 30

import { getAllCostMaterials as resolveCostMaterials } from '@/shared/utils/costMaterialsResolver'
import { matchCostName } from '@/features/material/hooks/useCostMatcher'
import { getCostMapping } from '@/shared/storage/costMappingStorage'
import { WANBANG_GEELY_ADDON_PRICES } from '@/constants/addonPrice_wanbang_geely'
import type { Order } from '@/types'

export const SERVICE_FEE: Record<string, number> = {
  安装: 300,
  维修: 60,
  勘察: 50,
  勘测: 50,
}

/**
 * 【P0-177铁律】展示层只读存储快照或本文件出口函数，禁止页面自造计算公式。
 */

/** P0-270：套餐米数唯一出口——'0'原样返回0（0米套餐）；空串/NaN/负数回退默认30，禁品牌默认顶包 */
export function resolveOrderPackageMeters(order: { brandName?: string; packageMeters?: string }): number {
  const raw = String(order?.packageMeters ?? '').trim()
  if (raw !== '') {
    const n = Number(raw)
    if (Number.isFinite(n) && n >= 0) return n
  }
  return DEFAULT_PACKAGE_METERS
}

const GEELY_KEYWORDS = ['吉利', '银河', '极氪']

export function isGeelyBrand(brand: string): boolean {
  const b = (brand || '').toLowerCase()
  return GEELY_KEYWORDS.some((k) => b.includes(k))
}

export function getSettlementFee(order: Order): number {
  const brand = order.brandName || ''
  const pkg = parseFloat(order.packageMeters || '0')
  if (isGeelyBrand(brand)) {
    return calcInstallFee(pkg)
  }
  return getOrderServiceFee(order)
}

/** P0-204：费率唯一来源=PLATFORM_FEE_RATE（平台差异化费率与0.2默认兜底已废止）；吉利=0 保留 */
// P0-260：客户验收实收——override 优先于政策输出（增项+电缆），round2dp；override 仅动客户实收，不动扣点/服务费口径
export function resolveCustomerReceivable(
  override: number | undefined,
  addonReceivable: number,
  cableReceivable: number
): number {
  const base = override ?? (addonReceivable + cableReceivable)
  return Math.round(base * 100) / 100
}

// P0-272：勘测实收=客户实收终值唯一裁定——填写（有限且>0）即最终准确数值，全链最高优先；留空不干预（override＞政策维持现状）
export function resolveFinalCustomerReceive(params: {
  surveyActualReceive?: number
  override?: number
  policyReceivable: number
}): number {
  const s = params.surveyActualReceive
  if (typeof s === 'number' && Number.isFinite(s) && s > 0) return Math.round(s * 100) / 100
  if (params.override !== undefined && Number.isFinite(params.override)) return Math.round(params.override * 100) / 100
  return params.policyReceivable
}

// P0-328 件1d：客户付费展示唯一口径——公式实时重算（增项非免费配额行小计 + 电缆超米费，免费额度 min 规则复用 calcOverFee 不动）
// 裁决链与完工写入链同源（resolveFinalCustomerReceive：实收 > override > 政策）。已完成单 customerPrice 系完工时该链落库终值，
// 且历史单 override 未持久化、重算会丢手改值，故已完成直读落库终值；未完成单快照可能滞后/被幽灵值劫持，必须实时重算。
export function calcPolicyReceivable(order: Order): number {
  const effectiveCable = parseFloat(String(order.survey?.cableDistance ?? extractCableMeters(order.materials || []))) || 0 // P0-348：米数只认电缆距离字段；距离字段无值才回退存量材料行数量
  const pkgMeters = resolveOrderPackageMeters(order)
  const { overFee } = calcOverFee(effectiveCable, pkgMeters)
  const addonSubtotal = calcAddonTotal((order.materials || []).filter((m) => !isFreeQuotaMaterial(m.name)))
  return Math.round((addonSubtotal + overFee) * 100) / 100
}

export function calcOrderCustomerReceivable(order: Order): number {
  if (order.status === '已完成') return order.customerPrice ?? 0
  return resolveFinalCustomerReceive({
    surveyActualReceive: order.surveyActualReceive,
    override: order.customerPriceOverride,
    policyReceivable: calcPolicyReceivable(order),
  })
}

export function getOrderPlatformFee(
  order: Order,
  customerReceivable: number
): number {
  if (isGeelyBrand(order.brandName || '')) return 0
  return calcPlatformFee(customerReceivable, PLATFORM_FEE_RATE)
}

export interface OverFeeResult {
  overMeters: number
  overPrice: number
  overFee: number
}

/** 套餐分解（P0-186：写入端唯一出口，R-0.1计算集中化）
 * freeQty=min(qty,套餐米数)；overQty=max(0,qty−套餐米数)；customerAmount=overQty×结算价（计费同源）。
 */
export function calcPackageSplit(qty: number, packageMeters: number, settlementPrice: number) {
  const freeQty = Math.min(qty, packageMeters)
  const overQty = Math.max(0, qty - packageMeters)
  return { freeQty, overQty, customerAmount: overQty * settlementPrice }
}

export function calcOverFee(
  actualMeters: number,
  packageMeters = DEFAULT_PACKAGE_METERS,
  overPrice = DEFAULT_OVER_PRICE
): OverFeeResult {
  const over = Math.max(0, actualMeters - packageMeters)
  return { overMeters: over, overPrice, overFee: over * overPrice }
}

export function calcAddonTotal(materials: Array<{ quantity: number; unitPrice: number }>) {
  return materials.reduce((s, m) => s + m.quantity * m.unitPrice, 0)
}

export function buildAddonItemsText(
  materials: Array<{ name: string; quantity: number; unit: string; unitPrice: number }>
) {
  return materials
    .map((m) => {
      const subtotal = formatCurrency(m.quantity * m.unitPrice)
      return `${m.name} ${m.quantity}${m.unit} × ¥${m.unitPrice} = ¥${subtotal}`
    })
    .join('\n')
}

export interface MaterialCostResult {
  total: number
  unmatched: string[]
}

export function calcPlatformFee(receivable: number, rate: number) {
  return receivable * rate
}


type OrderFinancialSource = {
  actualInstallDate?: string
  appointmentDate?: string
  completeDate?: string
  customCompleteTime?: string // P0-311：手改完成时间（天级口径归月对账联动用）
  createdAt: number
  customerPrice?: number
  materialCost?: number
  platformFee?: number
  actualProfit?: number
  serviceFee?: number
  notes?: string
  brandName?: string
  packageMeters?: string
}

/** P0-182：完工口径归一——本函数与 resolveDoneDate 同链（actualInstallDate→completeDate→createdAt），内部直调，禁再引入 appointmentDate */
export function getOrderBusinessDate(order: Pick<OrderFinancialSource, 'actualInstallDate' | 'completeDate' | 'createdAt' | 'customCompleteTime'>) {
  return resolveDoneDate(order)
}

export function getOrderServiceFee(order: Pick<OrderFinancialSource, 'serviceFee' | 'notes' | 'packageMeters'>) {
  return order.serviceFee ?? getServiceFee(order.notes || '', resolveOrderPackageMeters(order))
}

export function getCompletedOrderFinancials(order: OrderFinancialSource) {
  const customerPrice = order.customerPrice || 0
  const materialCost = order.materialCost || 0
  const geely = isGeelyBrand(order.brandName || '')
  // P0-239：出差=胶囊开关唯一判定——OrderFinancialSource 无胶囊字段=非出差，platformFee 存值原样取用（原窗口启发式已废）
  const platformFee = geely ? 0 : order.platformFee || 0
  const serviceFee = geely
    ? order.serviceFee ?? calcInstallFee(resolveOrderPackageMeters(order))
    : getOrderServiceFee(order)
  const customerPay = customerPrice + serviceFee
  // P0-183：扣点abs归一（P0-165-R3三态一致精神）——负号存量单实收=付费-|扣点|，与财务页useFinance同值
  const actualIncome = customerPay - Math.abs(platformFee)
  const actualProfit = order.actualProfit ?? actualIncome - materialCost

  // P0-185：customerPay=customerPrice+serviceFee 系公司流水合计（含安装费结算），禁用于客户付费展示；客户付费=customerPrice
  return { customerPrice, materialCost, platformFee, serviceFee, customerPay, actualIncome, actualProfit }
}

export function getServiceFee(orderNotes: string, packageMeters?: number) {
  const notes = orderNotes || ''
  if (notes.includes('维修')) return SERVICE_FEE['维修']
  if (notes.includes('勘察') || notes.includes('勘测')) return SERVICE_FEE['勘察']
  return calcInstallFee(packageMeters ?? DEFAULT_PACKAGE_METERS)
}

export function buildPlatformBrand(platform: string, brandName: string) {
  return `${platform || ''} ${brandName || ''}`.trim()
}

export function buildAddonSummary(customerTotal: number, actualProfit: number) {
  if (customerTotal && actualProfit && customerTotal !== actualProfit) {
    return `客户增项合计 ${formatCurrency(customerTotal)}\n实收 ${formatCurrency(actualProfit)}`
  }
  return `客户增项合计 ${formatCurrency((customerTotal || actualProfit || 0))}`
}

const FREE_QUOTA_KEYWORDS = ['电缆', 'PVC', 'YJV', 'yjv']

/** 万帮价表"按米线缆"条目（"线缆 3*6mm²"等：主表查无、名字不含电缆/YJV 的漏网命名；unit必须为米，排除按次的升级项） */
export function findWanbangMeteredCable(name: string) {
  const item = WANBANG_GEELY_ADDON_PRICES.find((a) => a.name === name)
  return item && item.category === '线缆铺设' && item.unit === '米' ? item : null
}

export function isFreeQuotaMaterial(name: string) {
  if (NON_LAYING_CABLE_NAMES.has(name)) return false // R5：显式名单，永远按明细收费，不吃套餐免费
  // P0-348-R2：与 isCableLikeSurveyCharge 并轨——按米敷设类(电缆敷设/线缆敷设)同认免费配额；
  // guard=名字含「安装服务|按次」不入（addon_313 按次套包 ¥1350 实证）；sn-01「含管材线缆」同步收录
  const n = name.replace(/\s+/g, '')
  const isMeteredLaying = (/电缆敷设|线缆敷设/.test(n) || n.includes('含管材线缆')) && !/安装服务|按次/.test(name)
  return FREE_QUOTA_KEYWORDS.some((k) => name.includes(k)) || isMeteredLaying || !!findWanbangMeteredCable(name)
}

/** P0-251：勘测电缆行客户收费判定唯一出口（useSurvey/SurveyModal/报告全链同源，禁第二份判定）。
 * 命中口径：① categoryCode==='CABLE'；② 显式免费额度 (freeQuota ?? 0)>0（套包外线缆敷设类，
 * 如 addon_312 freeQuota=30=套餐内含米数，套餐内不得向客户收费）；③ 去空格兜底
 * /电缆敷设|线缆敷设/（P0-348 起不限 categoryCode——PVC 码敷设条目同认，钱只走距离路；旧字面空格正则已废）；
 * 万帮按米线缆（findWanbangMeteredCable）同口径保留。查无材料行时按名字兜底（含万帮表）。
 */
/** P0-348-R5：永远按明细收费的线缆相关条目（拆除/高空/桥架/升级/维修敷设场景）——
 * 显式名单制，禁吃套餐免费额度、禁走距离路；与 A_CLASS_NAMES(回溯删除=转距离路) 零交集。
 * 依据：甲方「继续修」令+全盘扫描 16 条嫌疑（adddon_423/436/270/271/471/472/437/61/76/77/86/104/184/191/195/209）+R2 regex 误伤 2 条(303/326)。
 */
const NON_LAYING_CABLE_NAMES = new Set([
  '电缆桥架（布设50mm*100mm）', '电缆桥架(100*50mm)',
  '高空架设（电缆敷设5米及以上，1000元封顶）', '高空作业（电缆敷设高度超过5米）', '高空作业（线缆敷设作业高度≥5米，按线缆长度收费）',
  '套餐内升级电缆 3*6升3*10', '套餐内升级电缆 5*6升5*10', '电缆升级 3*10mm²（超100米）', '电缆升级 3*16mm²（超150米）',
  'PVC管升级镀锌管', '线缆升级 YJV-0.6/1kV-3*10mm²', '线缆升级 YJV-0.6/1kV-3*16mm²', '套包内电缆升级',
  '电缆拆除（已敷线路）', '拆移桩服务 线缆敷设(旧电缆)', '充电桩线缆敷设（安装敷设原有线缆，含辅材及人工费，适用维修、移桩场景）',
])

export function isCableLikeSurveyCharge(
  mat: { name: string; categoryCode?: string; freeQuota?: number } | null | undefined,
  name = '',
): boolean {
  if (NON_LAYING_CABLE_NAMES.has(mat?.name ?? name)) return false // R5：显式名单，永远按明细收费
  if (mat) {
    if (mat.categoryCode === 'CABLE') return true
    if ((mat.freeQuota ?? 0) > 0) return true
    // P0-348：名字兜底不限编码（PVC码敷设条目同认）；排除 guard：名字含「安装服务|按次」不入距离路
    // （addon_313 安装服务套包 ¥1350/次，名含'线缆敷设'但按次计费，R1 自核验实证误伤）
    if (/电缆敷设|线缆敷设/.test(mat.name.replace(/\s+/g, '')) && !/安装服务|按次/.test(mat.name)) return true
    return false
  }
  const n = name.replace(/\s+/g, '')
  return (/电缆敷设|线缆敷设/.test(n) && !/安装服务|按次/.test(name)) || !!findWanbangMeteredCable(name)
}

/** 漏保本体判定（别名：漏保/漏电保护器/漏保开关）：含"漏保/漏电保护"且非"漏保盒"（盒为安装辅材，厂家不提供） */
export function isBreakerMaterial(name: string) {
  return /漏电保护|漏保/.test(name) && !/盒/.test(name)
}

export function extractCableMeters(materials: Array<{ name: string; quantity: number }>) {
  // P0-348-R3：词表补「线缆」——完工小结「线缆0米」vs固定辅材7米实证（含管材线缆=线缆非电缆，旧词表漏）
  // 注意：本函数仅为「无距离字段记录」的存量兜底猜米数，新数据一律以电缆距离字段为唯一真相
  const cable = materials.find((m) => m.name.includes('电缆') || m.name.includes('线缆') || m.name.includes('YJV') || m.name.includes('yjv'))
  return cable ? cable.quantity : 0
}

/** 材料成本统一出口（P0-188-R1，RULES §5.1）：凡实际使用即有成本，超不超米都算。
 * 构成=电缆全量+PVC全量+漏保盒1+漏保器按§1.6矩阵（不含/吉利厂家提供=0）+增项Σ数量×成本价。
 * 成本价唯一来源=成本绑定表 findCostPrice（R-5.2），禁售价充成本。
 */
export interface FullMaterialCostInput {
  brandName?: string
  powerKw?: string
  cableMeters?: number
  /** P0-188-R1：PVC独立米数（默认=电缆米数）与漏保盒数量（默认1），保写入端等价性 */
  pvcMeters?: number
  breakerCount?: number
  extraItems: { name: string; quantity: number }[]
  breakerType?: string
}
export interface FullMaterialCostItem { name: string; quantity: number; unitCost: number; amount: number }
export interface FullMaterialCostResult { total: number; items: FullMaterialCostItem[]; unmatched: string[] }

/** P0-210 G1：卡片/详情同源输入组装唯一出口（照抄 P0-194 useMemo 输入构造，禁两处各写一份）。
 * 存值 survey.cableDistance/materials 经此组装进 calcFullMaterialCost；breakerType 不预传，
 * 由出口内同款回退解析（与详情页行为逐字节等价）。
 */
export function buildFullMaterialCostInput(order: {
  brandName?: string
  powerKw?: string
  survey?: { cableDistance?: number }
  materials?: Array<{ name: string; quantity: number }>
}): FullMaterialCostInput {
  return {
    brandName: order.brandName,
    powerKw: order.powerKw,
    cableMeters: order.survey?.cableDistance ?? 0,
    extraItems: (order.materials || []).filter((m) => !isFreeQuotaMaterial(m.name)).map((m) => ({ name: m.name, quantity: m.quantity })),
  }
}

export function calcFullMaterialCost(input: FullMaterialCostInput): FullMaterialCostResult {
  const items: FullMaterialCostItem[] = []
  const unmatched: string[] = []
  const meterCost = (name: string, quantity: number, forceZero = false) => {
    if (!quantity || quantity <= 0) return
    if (forceZero) { items.push({ name, quantity, unitCost: 0, amount: 0 }); return }
    const unitCost = findCostPrice(name)
    if (unitCost === null) { unmatched.push(name); items.push({ name, quantity, unitCost: 0, amount: 0 }); return }
    items.push({ name, quantity, unitCost, amount: round2(unitCost * quantity) })
  }
  // 电缆/PVC 全量计价（§5.1）
  meterCost('电缆', input.cableMeters || 0)
  meterCost('PVC', input.pvcMeters ?? input.cableMeters ?? 0)
  // 漏保盒每单必含（§1.6，不参与矩阵；默认1个）
  meterCost('漏保盒', input.breakerCount ?? 1)
  // P0-248：漏保矩阵废除——漏保器每单必计成本（漏保盒仍每单必含，二者互不替代）
  {
    let breakerName = input.breakerType || ''
    if (!breakerName) {
      const fb = resolveCostMaterials().find((c) => /漏保|漏电保护/.test(c.name) && !/盒/.test(c.name))
      breakerName = fb?.name || ''
    }
    if (breakerName) meterCost(breakerName, 1)
    // P0-239（P0-238 待裁#1）：兜底命名落空=漏保成本静默 0，入 unmatched 橙警（静默 0 禁止）
    else unmatched.push('漏保器（未绑定成本名）')
  }
  // 增项 Σ数量×成本价
  // P0-202-R2（§1.6 P0-202-R2 增补）：extraItems 手加漏保行一律由矩阵接管，禁叠加——
  // isBreakerMaterial 行无条件 skip（需自配单的 1 支由上方 needBreakerCost 矩阵行独供，
  // 免配单 0 支），杜绝需自配单手加行与矩阵行双计
  for (const m of input.extraItems) {
    if (isBreakerMaterial(m.name)) continue
    meterCost(m.name, m.quantity)
  }
  return { total: round2(items.reduce((s, x) => s + x.amount, 0)), items, unmatched }
}

/** 收入侧同源出口（P0-188-R1）：勘测单=勘测费50/勘察单=勘察费50/维修单=维修费60/
 * 常规安装单=套餐分档（20米200/30米300）。与完工核算 getServiceFee 同表同值零分叉。
 */
export function calcOrderServiceFee(order: { notes?: string; packageMeters?: number }): number {
  return getServiceFee(order.notes || '', order.packageMeters ?? DEFAULT_PACKAGE_METERS)
}

export function calcMaterialCost(materials: Array<{ name: string; quantity: number }>): MaterialCostResult {
  const unmatched: string[] = []
  const total = materials.reduce((sum, m) => {
    const unitCost = findCostPrice(m.name)
    if (unitCost === null) {
      unmatched.push(m.name)
    }
    return sum + (unitCost ?? 0) * m.quantity
  }, 0)
  return { total, unmatched }
}

export function resolveCostPrice(name: string): number { return findCostPrice(name) ?? 0 }

export function findCostPrice(name: string): number | null {
  // P0-129：精确名优先（用户新增材料参与计算的关键路径；顺序优先于映射/模糊匹配）
  const exact = resolveCostMaterials().find((c) => c.name === name)
  if (exact) return exact.costPrice ?? 0
  const mappedName = getCostMapping(name)
  if (mappedName) {
    const item = resolveCostMaterials().find((c) => c.name === mappedName)
    if (item) return item.costPrice ?? 0
  }
  const matchedName = matchCostName(name)
  if (matchedName) {
    const item = resolveCostMaterials().find((c) => c.name === matchedName)
    if (item) return item.costPrice ?? 0
  }
  const normalizedName = normalizeCostName(name)
  const fallbackItem = resolveCostMaterials().find((item) => {
    const normalizedCostName = normalizeCostName(item.name)
    return normalizedCostName === normalizedName
      || (normalizedName.startsWith('电缆') && normalizedCostName === '电缆')
  })
  return fallbackItem?.costPrice ?? null
}

function normalizeCostName(name: string) {
  return name.toLowerCase().replace(/\s/g, '').replace(/[x×]/g, '*').replace(/mm(?:²|2)/g, '')
}

/** 勘测预估费用汇总项 */
export interface CalcSurveyItem { name: string; quantity: number; unitPrice: number; isCable: boolean }

/** 计算勘测预估总费用 = 非电缆增项小计 + 电缆超米费用 */
export function calcSurveyTotal(materials: CalcSurveyItem[], cableCost: number): number {
  const nonCableTotal = materials
    .filter((m) => !m.isCable)
    .reduce((sum, m) => sum + m.quantity * m.unitPrice, 0)
  return nonCableTotal + cableCost
}

/** 临时工资计算器输入 */
export interface SalaryEstimateInput {
  brand: string
  packageMeters: number
  actualMeters: number
  platformRate: number
  materials: Array<{ name: string; quantity: number; settlementPrice: number }>
}

/** 临时工资计算器结果 */
export interface SalaryEstimate {
  isGeely: boolean
  settlementFee: number
  overMeters: number
  overFee: number
  addonFee: number
  materialCost: number
  platformFee: number
  salary: number
}

/** 工资估算：结算费 + 增项费用 - 材料成本 - 平台扣点（复用统一计算入口） */
export function calcSalaryEstimate(input: SalaryEstimateInput): SalaryEstimate {
  const { brand, packageMeters, actualMeters, platformRate, materials } = input
  const geely = isGeelyBrand(brand)

  const settlementFee = geely ? calcInstallFee(packageMeters) : SERVICE_FEE['安装']

  const cable = materials.find((m) => isFreeQuotaMaterial(m.name))
  const overPrice = cable?.settlementPrice || DEFAULT_OVER_PRICE
  const { overMeters, overFee } = calcOverFee(actualMeters, packageMeters, overPrice)

  const nonCable = materials.filter((m) => !isFreeQuotaMaterial(m.name))
  const addonNonCable = nonCable.reduce((s, m) => s + m.quantity * m.settlementPrice, 0)
  const addonFee = Math.round((overFee + addonNonCable) * 100) / 100

  // P0-188-R1：本地costItems改调统一出口calcFullMaterialCost（漏保器矩阵随之补全，数值变化属口径修正）
  const materialCost = calcFullMaterialCost({
    brandName: brand,
    cableMeters: actualMeters,
    extraItems: nonCable.map((m) => ({ name: m.name, quantity: m.quantity })),
  }).total

  const platformFee = geely ? 0 : Math.round(calcPlatformFee(addonFee, platformRate) * 100) / 100

  const salary = Math.round((settlementFee + addonFee - materialCost - platformFee) * 100) / 100

  return { isGeely: geely, settlementFee, overMeters, overFee, addonFee, materialCost, platformFee, salary }
}

/* ============================================================
 * P0-165-R3 政策包计算出口（口径唯一来源：constants/policy.ts + 本文件）
 * 出差判定（双规则）：完成日期∈[TRIP_START,TRIP_END]→出差；
 *   窗口外恢复启发式 |platformFee|===0→出差（platformFee负号约定，取abs判定）
 * 对账利润 = 应收 − |扣点| + 安装费 + 出差补助（不减材料不减工资）
 *   选型：读取统一abs归一——存量扣点符号曾分裂（旧负数存量/旧正数存量），
 *   abs保证三态（修正器输出负数/旧存量/新完工单）计算一致
 * 实际利润 = 对账 − 材料成本 − 工资
 * ============================================================ */
import { PLATFORM_FEE_RATE, TRIP_SUBSIDY_PER_UNIT, INSTALL_FEE_TIERS, INSTALL_FEE_DEFAULT, BREAKER_EXCLUDE_BRANDS, BREAKER_EXCLUDE_WULING_POWER, POLICY_FIX_TRIP_START, POLICY_FIX_TRIP_END } from '@/constants/policy'
import { formatCurrency } from '@/shared/utils/format'

const round2 = (v: number) => Math.round(v * 100) / 100

/** 安装费分档：20米=200 / 30米=300 / 自定义归300 */
export function calcInstallFee(packageMeters: number): number {
  return INSTALL_FEE_TIERS[packageMeters] ?? INSTALL_FEE_DEFAULT
}

/**
 * P0-311：完成时间唯一出口——手改优先（customCompleteTime），未改沿用系统完工时刻（completionDateTime）；禁散点直读旧字段
 */
export function resolveCompleteTime(order: { customCompleteTime?: string; completionDateTime?: string }): string {
  return order.customCompleteTime || order.completionDateTime || ''
}

/**
 * P0-167：已完成域统一日期口径——实际完工日优先
 * 回退链 actualInstallDate → completeDate → createdAt（不沉底），一处定义多处用
 * P0-311：手改完成时间以改后为准——customCompleteTime 日期段置顶，天级口径（分组/排序/月报归月/对账）全跟改后
 */
export function resolveDoneDate(order: { actualInstallDate?: string; completeDate?: string; createdAt?: number; customCompleteTime?: string }): string {
  if (order.customCompleteTime) return order.customCompleteTime.slice(0, 10)
  if (order.actualInstallDate) return order.actualInstallDate
  if (order.completeDate) return order.completeDate
  if (order.createdAt) {
    // P0-186：createdAt回退改本地时区（禁用UTC toISOString，北京时间20:00后跨日偏差一天；参照todayLocal先例）
    const d = new Date(order.createdAt)
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  }
  return ''
}

/** 扣点统一读值（abs归一，兼容存量符号分裂） */
export function absPlatformFee(order: { platformFee?: number }): number {
  return Math.abs(order.platformFee || 0)
}

/** 出差判定（R3双规则 + R7人工开关优先） */
export function isBusinessTripOrder(order: { isBusinessTrip?: boolean }): boolean {
  // P0-239 甲方裁定（最高优先）：出不出差唯一判断=订单胶囊字段——true 才出差，false/undefined 一律不出差；
  // 原日期窗（POLICY_FIX_TRIP_START/END）与扣点启发式（absPlatformFee===0）两条兜底全废
  return order.isBusinessTrip === true
}

/** 出差补助：30/台，普通单0 */
export function calcTripSubsidy(isTrip: boolean): number {
  return isTrip ? TRIP_SUBSIDY_PER_UNIT : 0
}

/** 普通单扣点：返回负数（-应收×10%，20%作废，负号约定） */
export function calcPolicyPlatformFee(receivable: number): number {
  return -round2(receivable * PLATFORM_FEE_RATE)
}

/** P0-210 G2：功率数值归一——提取首个数值与五菱 3.5 数值等值比较（'3.5kW'/'3.5KW'/' 3.5 '同命中）；提取不到数值→不命中 */
function isWuling35Power(powerKw: string | undefined): boolean {
  const m = String(powerKw || '').match(/\d+(?:\.\d+)?/)
  return m !== null && Number(m[0]) === Number(BREAKER_EXCLUDE_WULING_POWER)
}

/** 漏保矩阵（仅漏保器）：领克全不含 / 五菱3.5kW不含 / 其余含 */
/** P0-197-R1 新增：漏保成本矩阵新语义——含=出厂自带免配0成本；不含=出厂未配需自购计成本。
 * true=需自购（领克全系/五菱3.5kW）；false=免配（五菱7kW/其余品牌/吉利厂家提供）。
 * 漏保盒每单必含永远计成本，不参与本判定。旧 shouldIncludeBreaker 保留（调用点已迁移）。
 */
export function needBreakerCost(brandName: string, powerKw: string | undefined): boolean {
  const b = brandName || ''
  if (isGeelyBrand(b)) return false // 吉利厂家提供=0成本
  if (BREAKER_EXCLUDE_BRANDS.some((k) => b.includes(k))) return true // 领克全系不含→需自购
  if (b.includes('五菱') && isWuling35Power(powerKw)) return true // P0-210 G2：功率数值归一命中=五菱3.5kW不含→需自购
  return false // 五菱7kW/其余品牌 出厂自带→免配
}

export function shouldIncludeBreaker(brandName: string, powerKw: string | undefined): boolean {
  const b = brandName || ''
  if (BREAKER_EXCLUDE_BRANDS.some((k) => b.includes(k))) return false
  if (b.includes('五菱') && isWuling35Power(powerKw)) return false // P0-210 G2：同口径数值归一
  return true
}

/**
 * P0-210 G3：漏保器成本价同款回退唯一出口（P0-197-R1 breakerUnitCost 提升归并，消除重复实现）——
 * breakerType 有成本价取之；否则成本表首个漏保器（非盒）成本价；再无→0。
 * 供存量纠偏自检与回填器共用；calcFullMaterialCost 本体语义不动。
 */
export function resolveBreakerUnitCost(order: Order): number {
  const named = findCostPrice((order as { fixedAux?: { breakerType?: string } }).fixedAux?.breakerType || '')
  if (named !== null) return named
  const fb = resolveCostMaterials().find((c) => /漏保|漏电保护/.test(c.name) && !/盒/.test(c.name))
  return fb ? (fb.costPrice ?? 0) : 0
}

/** P0-210 G3：漏保器行名称同款回退（与 calcFullMaterialCost 矩阵行同链：breakerType→成本表首个漏保器名） */
export function resolveBreakerRowName(order: Order): string {
  const bt = (order as { fixedAux?: { breakerType?: string } }).fixedAux?.breakerType
  if (bt) return bt
  return resolveCostMaterials().find((c) => /漏保|漏电保护/.test(c.name) && !/盒/.test(c.name))?.name || ''
}

/** 漏保器行判定（别名：漏保/漏电保护器/漏保开关，非盒） */
export function isBreakerDeviceRow(name: string): boolean {
  return isBreakerMaterial(name)
}

/** 漏保盒行判定（每单必含，不参与矩阵） */
export function isBreakerBoxRow(name: string): boolean {
  return /盒/.test(name) && /漏保|漏电保护/.test(name)
}

/**
 * 对账利润（只算安装费维度，P0-187甲方锁定口径）
 * 出差单 = 安装费 + 每台补助30（零扣点）
 * 不出差单 = 安装费 − 扣点（扣点=客户付款×10%，从安装费里扣），无补助
 * 客户增项系私下现金收款，不进对账；两分支均不减材料不减工资。
 */
export function calcReconciliationProfit(order: {
  customerPrice?: number
  platformFee?: number
  serviceFee?: number
  tripSubsidy?: number
  notes?: string
  completeDate?: string
  isBusinessTrip?: boolean
}): number {
  const serviceFee = order.serviceFee ?? getServiceFee(order.notes || '')
  // P0-239：补助实时判定——唯一真相=胶囊字段，出口零存值兜底（原 order.tripSubsidy 存值直吃废止）
  const subsidy = calcTripSubsidy(order.isBusinessTrip === true)
  if (order.isBusinessTrip === true) return round2(serviceFee + subsidy)
  // P0-187：不出差单只算安装费维度——安装费−扣点；补助恒为0故不带入，customerPrice（客户增项现金）不进对账
  return round2(serviceFee - absPlatformFee(order))
}

/**
 * 实际利润 = 付费 − |扣点| + 安装费 + 出差补助 − 材料成本 − 工资（自己记账，全部真实收支）
 * P0-187：口径不变。与对账口径差异——实际利润含客户增项现金（真实收支全记），
 * 对账利润只算安装费维度（出差=安装费+补助；不出差=安装费−扣点），不含客户增项现金。
 */
export function calcActualProfitByPolicy(order: {
  customerPrice?: number
  materialCost?: number
  laborCost?: number
  platformFee?: number
  serviceFee?: number
  tripSubsidy?: number
  notes?: string
  isBusinessTrip?: boolean
}): number {
  const serviceFee = order.serviceFee ?? getServiceFee(order.notes || '')
  // P0-239：补助实时判定——唯一真相=胶囊字段（true 才 30），order.tripSubsidy 存值参数保留签名（写入侧留痕）但出口不再消费
  const subsidy = calcTripSubsidy(order.isBusinessTrip === true)
  return round2((order.customerPrice || 0) - absPlatformFee(order) + serviceFee + subsidy - (order.materialCost || 0) - (order.laborCost || 0))
}
