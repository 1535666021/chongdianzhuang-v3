import type { Order } from '@/types'
import { REGIONS } from '@/constants/order'
import { DEFAULT_SCRIPT_TEMPLATES } from '@/constants/scripts'
import {
  calcOverFee,
  calcAddonTotal,
  buildAddonItemsText,
  buildAddonSummary,
  buildPlatformBrand,
  extractCableMeters,
  DEFAULT_PACKAGE_METERS,
  isGeelyBrand,
  resolveCustomerReceivable,
  isFreeQuotaMaterial,
} from '@/shared/utils/orderCalc'
import { formatCurrency, formatNumber } from '@/shared/utils/format'

function dedupeAddress(address: string) {
  const normalized = Array.from(new Set(address.replace(/-/g, ' ').split(/\s+/).filter(Boolean))).join('')
  const province = normalized.match(/^(?:.+?省|.+?自治区|.+?特别行政区)/)?.[0] || ''
  const cityPrefix = province ? normalized.match(new RegExp(`^${province}.+?(?:市|州|盟)`))?.[0] || province : normalized.match(/^.+?(?:市|州|盟)/)?.[0] || ''
  const duplicateAt = cityPrefix ? normalized.indexOf(cityPrefix, cityPrefix.length) : -1
  return duplicateAt > 0 ? cityPrefix + normalized.slice(duplicateAt + cityPrefix.length) : normalized
}

export function buildScriptVars(order: Order, scene: string, settings: { engineerName: string; engineerPhone: string }): Record<string, string> {
  const survey = order.survey
  // P0-328 件1b：客户付费唯一口径=公式实时重算（增项非免费配额行小计 + 电缆超米费，免费额度 min 规则不变），禁读 order.customerPrice 旧快照
  const effectiveCable = parseFloat(String(survey?.cableDistance ?? order.completionCableMeters ?? extractCableMeters(order.materials || []))) || 0 // P0-348-R3：距离字段优先，完工实铺米数次之，行数量兜底
  const pkgMetersEarly = order.packageMeters ? parseInt(order.packageMeters) : DEFAULT_PACKAGE_METERS
  const { overFee: policyCableFee } = calcOverFee(effectiveCable, pkgMetersEarly)
  const addonSubtotalEarly = calcAddonTotal((order.materials || []).filter((m) => !isFreeQuotaMaterial(m.name)))
  const policyReceivable = resolveCustomerReceivable(undefined, addonSubtotalEarly, policyCableFee)
  const vars: Record<string, string> = {
    customerName: order.customerName || '',
    phone: order.phone || '',
    address: dedupeAddress(order.address || ''),
    brand: order.brandName || '',
    // P0-212：品牌行挂套包米数（取存值，空值不加括号；禁注入品牌默认米数）
    // P0-212-R1：括号米数仅吉利品牌生效（甲方2026-10-29口径），取存值禁注默认
    brandWithMeters: (order.brandName || '') + (isGeelyBrand(order.brandName || '') && order.packageMeters ? `（${order.packageMeters}米）` : ''),
    installer: settings.engineerName || '谢责强',
    appointmentDate: order.appointmentDate || '',
    timeSlot: order.appointmentTime || '',
    amount: String(policyReceivable),
    notes: order.notes || '',
    addonCost: String(policyReceivable), totalCost: String(policyReceivable),
    engineerName: settings.engineerName || '谢责强', engineerPhone: settings.engineerPhone || '15395147568',
    surveyNotes: order.survey?.locationInfo || order.surveyNote || '',
    city: (() => { const a = order.address || ''; const m = REGIONS.find(r => a.includes(r)); return m || '' })(),
    platformBrand: buildPlatformBrand(order.platformName || order.platform || '', order.brandName || ''),
  }

  if (survey) {
    vars.surveyDate = new Date().toISOString().slice(0, 10)
    vars.powerSource = survey.powerSource || ''
    vars.installType = survey.installMethod || ''
    vars.meterStatus = survey.meterStatus || ''
    vars.needPlanDoc = survey.needBlueprint || ''
    vars.surveyResult = survey.surveyResult || ''
    vars.surveyNote = survey.locationInfo || ''
    vars.cableDistance = String(survey.cableDistance || order.completionCableMeters || 0) // P0-348-R6：完工已持久化实铺米数兜底（删除线缆行后仍能取到）

    if (survey.estimatedMaterials?.length) {
      vars.addonItems = buildAddonItemsText(survey.estimatedMaterials)
      vars.addonTotal = formatNumber(calcAddonTotal(survey.estimatedMaterials))
    }
  }

  vars.completeDate = vars.completionDate = order.completeDate || ''
  vars.actualCable = String(Number(vars.cableDistance) > 0 ? vars.cableDistance : (order.completionCableMeters || extractCableMeters(order.materials || []) || '0')) // P0-348-R3/R6：距离字段优先，完工实铺米数次之，行数量兜底（小结「线缆0米」实证）

  // P0-316：自布线口径——survey.wiringParty==='客户自布线' 时凡线缆/电缆米数句写「客户自布线」禁「0 米」残句；
  // 非自布线/无 survey 渲染与旧模板逐字一致（无 survey 时 cableDistance 变量不存在→保留原字面占位行为）
  const selfWiring = survey?.wiringParty === '客户自布线'
  vars.cableDistanceText = selfWiring ? '客户自布线' : (vars.cableDistance !== undefined ? `${vars.cableDistance} 米` : '{{cableDistance}} 米')
  vars.actualCableText = selfWiring ? '客户自布线' : `${vars.actualCable}米`

  const pkg = order.packageMeters ? parseInt(order.packageMeters) : DEFAULT_PACKAGE_METERS
  const actual = parseFloat(vars.actualCable) || 0
  const { overMeters, overPrice, overFee } = calcOverFee(actual, pkg)
  vars.overMeters = String(overMeters)
  vars.overPrice = String(overPrice)
  vars.overFee = formatCurrency(overFee)

  vars.addonSummary = buildAddonSummary(policyReceivable, order.actualProfit || 0)
  vars.installDetail = survey ? `${survey.installMethod || ''} ${survey.powerSource || ''}` : ''
  vars.propertyAllow = ''
  return vars
}

export function renderScript(template: string, vars: Record<string, string>): string {
  let result = template
  for (const [key, value] of Object.entries(vars)) {
    result = result.replace(new RegExp(`{{${key}}}`, 'g'), value || '')
  }
  result = result.replace(/{{[a-zA-Z]+}}/g, '')
  return result.trim()
}

export function generateCompletionScript(order: Order, settings: { engineerName: string; engineerPhone: string }): string {
  const template = DEFAULT_SCRIPT_TEMPLATES.find((item) => item.id === 'general-install-summary')
  return template ? renderScript(template.content, buildScriptVars(order, template.scene, settings)) : ''
}

interface SurveyFormInput {
  estimatedMaterials?: Array<{ name: string; quantity: number; unit: string; unitPrice: number }>
  powerSource?: string
  cableSpec?: string
  cableDistance?: number
  installMethod?: string
  meterStatus?: string
  needBlueprint?: string
  surveyResult?: string
  locationInfo?: string
  surveyNote?: string
}

export function buildScriptVarsFromSurveyForm(form: SurveyFormInput, order: Order, settings: { engineerName: string; engineerPhone: string }): Record<string, string> {
  const defaults = buildScriptVars(order, '勘测完成', settings)
  defaults.cableDistance = String(form.cableDistance ?? order.survey?.cableDistance ?? 0)
  defaults.powerSource = form.powerSource || defaults.powerSource
  defaults.installType = form.installMethod || defaults.installType
  defaults.meterStatus = form.meterStatus || defaults.meterStatus
  defaults.needPlanDoc = form.needBlueprint || defaults.needPlanDoc
  defaults.surveyResult = form.surveyResult || defaults.surveyResult
  defaults.surveyNote = form.surveyNote ?? order.surveyNote ?? form.locationInfo ?? ''
  defaults.addonItems = defaults.addonItems || ''
  defaults.addonTotal = defaults.addonTotal || '0'
  return defaults
}

interface CompletionFormInput {
  materials?: Array<{ name: string; quantity: number; customerSubtotal?: number }>
  notes?: string
  completeDate?: string
  installer?: string
  customerReceivable?: number
  actualProfit?: number
}

export function buildScriptVarsFromCompletionForm(form: CompletionFormInput, order: Order, settings: { engineerName: string; engineerPhone: string }): Record<string, string> {
  const defaults = buildScriptVars({ ...order, notes: form.notes ?? order.completionNotes ?? order.notes ?? '' }, '安装完成', settings)
  defaults.notes = form.notes ?? order.completionNotes ?? order.notes ?? ''
  defaults.completeDate = form.completeDate || defaults.completeDate
  defaults.installer = form.installer || defaults.installer

  // P0-328 件1c：客户付费=form.customerReceivable 实时公式值（0 是合法值，|| 会把 0 误判缺失）；禁 order.customerPrice 快照兜底
  let custTotal = form.customerReceivable
  if (custTotal === undefined || custTotal === null) {
    custTotal = form.materials?.length ? form.materials.reduce((s, m) => s + (m.customerSubtotal ?? 0), 0) : 0
  }

  const actProfit = form.actualProfit || order.actualProfit || 0

  defaults.amount = String(custTotal)
  defaults.addonCost = defaults.totalCost = String(custTotal)
  defaults.addonSummary = buildAddonSummary(custTotal, actProfit)

  if (form.materials?.length) {
    const cable = form.materials.find(m => m.name.includes('电缆') || m.name.includes('YJV') || m.name.includes('yjv'))
    if (cable) defaults.actualCable = String(cable.quantity)
  }
  return defaults
}
