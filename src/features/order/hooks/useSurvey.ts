import { useState, useMemo, useCallback } from 'react'
import { PLATFORM_FEE_RATE } from '@/constants/policy'
import { useOrderStore } from '@/stores/orderStore'
import { isGeelyBrand, calcOverFee, calcSurveyTotal, calcInstallFee, resolveOrderPackageMeters, findWanbangMeteredCable, calcFullMaterialCost, calcOrderServiceFee, isBreakerBoxRow, isBreakerMaterial, isCableLikeSurveyCharge } from '@/shared/utils/orderCalc'
import { useSettingsStore } from '@/stores/settingsStore'
import { addonMaterialsData, brandList as hardcodedBrandList } from '@/constants/materialData'
import { isHardcodedVehicleBrand } from '@/constants/brands'
import { getCustomBrands } from '@/shared/storage/customBrandStorage'
import { getBrandAddonsWithOverrides } from '@/shared/storage/brandAddonOverrides'
import { WANBANG_GEELY_ADDON_MATERIALS, isWanbangGeelyOrder } from '@/constants/addonPrice_wanbang_geely'
import { ZHIDA_WULING_ADDON_MATERIALS, isZhidaWulingOrder } from '@/constants/addonPrice_zhida_wuling'
import { isChangchengOrder } from '@/constants/addonPrice_changcheng'
import { isZhidaEcommerceOrder } from '@/constants/addonPrice_zhida_ecommerce'
import { JD_ADDON_MATERIALS } from '@/constants/addonPrice_jd'
import { getChannelAddonMaterials } from '@/shared/utils/channelPricelist' // P0-343：渠道客户价表「苏宁日产」唯一出口
import { isDaomeiOrder } from '@/shared/utils/company'
import { getAllAddonMaterials, isCustomAddonMaterial } from '@/shared/utils/addonMaterialsResolver'
import type { Material } from '@/types/material'
import type { Order } from '@/types'
import type { SurveyFormData, SurveyMaterialItem } from '../types/survey'

/** P0-114：勘测实收口径——空=按预估；有值=按实收（仅作用客户侧，成本/利润侧不受影响）。非法值保守回退预估。 */
export function resolveSurveyFinalFee(actualReceiveInput: string, estimatedFee: number): number {
  const t = (actualReceiveInput || '').trim()
  if (t === '') return estimatedFee
  const v = Number(t)
  return Number.isFinite(v) && v > 0 ? v : estimatedFee
}

/** P0-114：实收校验——null=合法（空或正数）；否则返回错误信息（拦截0/负数/非数字），保存前调用 */
export function validateSurveyActualReceive(input: string): string | null {
  const t = (input || '').trim()
  if (t === '') return null
  const v = Number(t)
  if (!Number.isFinite(v)) return '实收金额格式不正确'
  if (v <= 0) return '实收金额必须大于0，请清空或填写正数'
  return null
}

export function useSurvey(order: Order) {
  const updateOrder = useOrderStore((s) => s.updateOrder)

  const [selectedBrand, setSelectedBrand] = useState('')
  const [form, setForm] = useState<SurveyFormData>({
    estimatedMaterials: order.survey?.estimatedMaterials || [],
    powerSource: order.survey?.powerSource || '国网取电',
    wiringParty: order.survey?.wiringParty || '我方布线', // P0-224
    cableSpec: order.survey?.cableSpec || '',
    cableDistance: order.survey?.cableDistance || 0,
    estimatedCableCost: order.survey?.estimatedCableCost || 0,
    installMethod: order.survey?.installMethod || '壁挂安装',
    meterStatus: order.survey?.meterStatus || '已安装',
    needBlueprint: order.survey?.needBlueprint || '否',
    surveyResult: order.survey?.surveyResult || '勘测完成',
    locationInfo: order.survey?.locationInfo || '',
  })

  const effectiveBrand = order.brandName || selectedBrand

  // P0-240：下拉品牌=硬编码20个+自定义品牌库（运行时合并）
  const brandList = useMemo(() => [...new Set([...hardcodedBrandList, ...getCustomBrands()])], [])

  const materialUsageCount = useSettingsStore((s) => s.materialUsageCount)
  const platformRate = isGeelyBrand(order.brandName || '') ? 0 : PLATFORM_FEE_RATE // P0-204：费率唯一来源
  // P0-188-R1：收入侧同源口径（calcOrderServiceFee：勘测50/勘察50/维修60/常规套餐分档，与完工核算同表同值）
  const serviceFee = calcOrderServiceFee({ notes: order.notes || '', packageMeters: resolveOrderPackageMeters(order) })
  const notesText = order.notes || ''
  const feeLabel = /维修/.test(notesText) ? '维修费' : /勘察/.test(notesText) ? '勘察费' : /勘测/.test(notesText) ? '勘测费' : '安装费（米数分档）'

  // P0-244：先声明版本号（下方 memo 引用）
  const [ovVersion, setOvVersion] = useState(0)
  const refreshBrandOverrides = useCallback(() => setOvVersion((v) => v + 1), [])
  // P0-244 唯一合并点：全集 catalog=基础表⊕覆盖层（isCableMat/查表/brandAddons 同源）
  // P0-291：定向选表唯一出口——候选(brandAddons)与计费(mergedAddonCatalog)同源，禁第二份选表逻辑
  const addonSource = useMemo<Material[]>(() => {
    // P0-343：渠道客户价表命中（含 localStorage 导入版）——最高优先，未命中=null 不触发
    const channelItems = getChannelAddonMaterials(order)
    if (channelItems) return channelItems
    const daomeiHit = isDaomeiOrder(order)
    const wanbangHit = !daomeiHit && isWanbangGeelyOrder(order.brandName, order.platformName || order.platform, order.rawText)
    return daomeiHit
      ? JD_ADDON_MATERIALS
      : wanbangHit
        ? WANBANG_GEELY_ADDON_MATERIALS
        : isZhidaEcommerceOrder(order.brandName, order.platformName || order.platform, order.packageMeters)
          ? addonMaterialsData.filter((m) => m.brand === '挚达电商')
          : isZhidaWulingOrder(order.brandName, order.platformName || order.platform, order.rawText)
            ? ZHIDA_WULING_ADDON_MATERIALS
            : isChangchengOrder(order.brandName)
              ? addonMaterialsData.filter((m) => m.brand === '长城')
              : addonMaterialsData
  }, [order, order.brandName, order.platformName, order.platform, order.rawText, order.packageMeters, order.remark, order.cardNote])
  // P0-343：渠道价表命中时不套品牌覆盖层（导入条目 brand='苏宁日产'，与 effectiveBrand 不互含，套层属误伤）
  const channelHit = addonSource.length > 0 && (addonSource[0] as { id?: string }).id?.startsWith('sn-')
  const mergedAddonCatalog = useMemo(() => channelHit ? addonSource : getBrandAddonsWithOverrides(effectiveBrand, addonSource), [effectiveBrand, addonSource, ovVersion, channelHit])

  // P0-103：万帮"线缆 X*Ymm²"行与电缆同口径（按布线距离超米计费），勘测/完工全链路同源
  // P0-247 v4 件1：isCableMat 判定统一——categoryCode 短路（有码只看码，禁回退名字正则）；
  // 无码行文本兜底正则去空格（原 /电缆敷设 | 线缆敷设/ 字面空格几乎全灭）；万帮按表计量电缆判定不动
  // P0-251：判定唯一出口 orderCalc.isCableLikeSurveyCharge（CABLE 码/freeQuota>0/无码去空格兜底/万帮表），
  // useSurvey 与 SurveyModal 同源，禁第二份判定
  const isCableMat = (name: string) => isCableLikeSurveyCharge(mergedAddonCatalog.find((a) => a.name === name), name)

  // P0-188-R1：成本侧统一出口 calcFullMaterialCost（电缆全量+PVC+漏保盒+漏保器矩阵自动计入；
  // 列表内电缆/漏保盒/漏保器行由出口统一处理故过滤；未绑定→unmatched 橙色警示 §5.3）
  // P0-191-R2：改绑/绑定后 bump 版本触发重算（金额实时刷新）
  const [costVersion, setCostVersion] = useState(0)
  const refreshCost = useCallback(() => setCostVersion((v) => v + 1), [])
  const fullCost = useMemo(() => calcFullMaterialCost({
    brandName: effectiveBrand,
    powerKw: order.powerKw,
    cableMeters: form.cableDistance || 0,
    extraItems: (form.estimatedMaterials || []).filter((m) => !isCableMat(m.name) && !isBreakerBoxRow(m.name) && !isBreakerMaterial(m.name)).map((m) => ({ name: m.name, quantity: m.quantity })),
  }), [effectiveBrand, order.powerKw, form.cableDistance, form.estimatedMaterials, costVersion, ovVersion])

  const calcCableCost = (name: string, distance: number) => {
    const mat = mergedAddonCatalog.find((a) => a.name === name)
    const unitPrice = mat?.settlementPrice ?? findWanbangMeteredCable(name)?.customerPrice
    if (!unitPrice) return 0
    // P0-251：显式免费额度（套包外线缆敷设 freeQuota=套餐内含米数）优先于套餐米数；
    // 无额度行仍按套餐米数口径（order.packageMeters 优先，品牌默认兜底，禁组件硬编码）
    const fq = mat?.freeQuota ?? 0
    const quota = fq > 0 ? Math.min(fq, resolveOrderPackageMeters(order)) : resolveOrderPackageMeters(order)
    const { overFee } = calcOverFee(distance, quota, unitPrice)
    return overFee
  }

  const brandAddons = useMemo<Material[]>(() => {
    const usageCount = materialUsageCount
    const daomeiHit = isDaomeiOrder(order)
    const wanbangHit = !daomeiHit && isWanbangGeelyOrder(order.brandName, order.platformName || order.platform, order.rawText)
    // P0-220：京东（到美）单走京东价表（判定优先级最高，P0-113 互斥逻辑零改动）
    const source = addonSource.length === addonMaterialsData.length
      ? (() => {
          const filtered = addonMaterialsData.filter((m) => {
            if (!effectiveBrand) return false
            const b = m.brand || ''
            // P0-113-R1：旧brand过滤分支排除挚达价表项——平台未命中挚达门槛时不得混入（验收④⑤⑥）
            if (b === '挚达/五菱') return false
            return b.includes(effectiveBrand) || effectiveBrand.includes(b)
          })
          // P0-240：自定义品牌（不在硬编码名单）无专属价表 → 辅材兜底=全部增项材料全量（可搜索可全选）
          if (filtered.length === 0 && effectiveBrand && !isHardcodedVehicleBrand(effectiveBrand)) return addonMaterialsData
          return filtered
        })()
      : addonSource
    // P0-128：用户新增增项(custom_addon_)按品牌组并入候选（与订单平台/品牌同组才出现；通用分支放行未分组项）
    const zhidaHitNow = isZhidaWulingOrder(order.brandName, order.platformName || order.platform, order.rawText)
    const customTarget = daomeiHit ? '京东' : wanbangHit ? '万帮吉利' : zhidaHitNow ? '挚达/五菱' : effectiveBrand
    const sourceWithCustoms = [
      ...source,
      ...getAllAddonMaterials().filter((m) => isCustomAddonMaterial(m.id) && (m.brand === customTarget || (!wanbangHit && !zhidaHitNow && !m.brand))),
    ]
    // P0-244：出口唯一合并点（删/改价/增），弹窗选项源同源
    const mergedSource = getBrandAddonsWithOverrides(effectiveBrand, sourceWithCustoms)
    return [...mergedSource].sort((a, b) => {
      const countA = usageCount[a.name] || 0
      const countB = usageCount[b.name] || 0
      if (countB !== countA) return countB - countA
      return a.name.localeCompare(b.name)
    })
  }, [effectiveBrand, materialUsageCount, order.brandName, order.platformName, order.platform, order.rawText, ovVersion])

  const totalEstimatedCost = useMemo(() => {
    // P0-348-R4：仅"被选中走距离路"的那一条电缆行剔除出明细小计；其余带 CABLE 码的条目
    // （升级/桥架/高空/拆除等）照常按 数量×单价 计入——修复多线缆条目同单时后者静默丢钱
    const cableItem = form.estimatedMaterials.find((m) => isCableMat(m.name))
    const items = form.estimatedMaterials.map((m) => ({
      name: m.name,
      quantity: m.quantity,
      unitPrice: m.unitPrice,
      isCable: cableItem ? m.name === cableItem.name : false,
    }))
    const cableCost = cableItem ? calcCableCost(cableItem.name, form.cableDistance || 0) : 0
    return calcSurveyTotal(items, cableCost)
  }, [form.estimatedMaterials, form.cableDistance, order, ovVersion])

  const toggleAddon = useCallback((mat: Material) => {
    setForm((prev) => {
      const exists = prev.estimatedMaterials.find((m) => m.name === mat.name)
      if (exists) {
        const removed = prev.estimatedMaterials.filter((m) => m.name !== mat.name)
        // 如果移除的是电缆材料，清空相关字段
        const isCableRemoved = isCableLikeSurveyCharge(mat) // P0-251：同一唯一出口
        return {
          ...prev,
          estimatedMaterials: removed,
          ...(isCableRemoved ? { cableDistance: 0, estimatedCableCost: 0 } : {}),
        }
      }
      // P0-161：新增材料行数量默认空(0=未填待填)，含电缆行(数量随布线距离联动)
      const item: SurveyMaterialItem = {
        name: mat.name,
        spec: '',
        quantity: 0,
        unit: mat.unit,
        unitPrice: mat.settlementPrice,
      }
      return {
        ...prev,
        estimatedMaterials: [...prev.estimatedMaterials, item],
      }
    })
  }, [])

  const removeAddon = useCallback((name: string) => {
    setForm((prev) => ({
      ...prev,
      estimatedMaterials: prev.estimatedMaterials.filter((m) => m.name !== name),
    }))
  }, [])

  const updateForm = useCallback((updates: Partial<SurveyFormData>) => {
    setForm((prev) => {
      let next = { ...prev, ...updates }
      if (updates.wiringParty === '客户自布线') {
        // P0-224：客户自布线——距离/费用锁 0、电缆行数量归零（复用现有电缆行 quantity 联动写法）
        next = {
          ...next,
          cableDistance: 0,
          estimatedCableCost: 0,
          estimatedMaterials: prev.estimatedMaterials.map((m) =>
            isCableMat(m.name) ? { ...m, quantity: 0 } : m
          ),
        }
      }
      if (updates.cableDistance !== undefined) {
        const cableItem = prev.estimatedMaterials.find((m) => isCableMat(m.name))
        if (cableItem) {
          next = {
            ...next,
            estimatedMaterials: prev.estimatedMaterials.map((m) =>
              m.name === cableItem.name ? { ...m, quantity: Math.max(0, updates.cableDistance!) } : m
            ),
            estimatedCableCost: calcCableCost(cableItem.name, Math.max(0, updates.cableDistance!)),
          }
        }
      }
      return next
    })
  }, [])

  const updateQuantity = useCallback((name: string, quantity: number) => {
    setForm((prev) => {
      const cable = isCableMat(name)
      // P0-161：0=空态(未填)，非电缆行不再强制最低1；非法输入(NaN/负数)清空归零
      const q = Number.isFinite(quantity) ? Math.max(0, quantity) : 0
      const next = {
        ...prev,
        estimatedMaterials: prev.estimatedMaterials.map((m) =>
          m.name === name ? { ...m, quantity: q } : m
        ),
      }
      if (cable) {
        return {
          ...next,
          cableDistance: q,
          estimatedCableCost: calcCableCost(name, q),
        }
      }
      return next
    })
  }, [])

  const save = useCallback(() => {
    // P0-161：未填即未选——数量为空(0)的非电缆行保存时剔除，不进订单materials、不计费；电缆行数量=布线距离联动，保留既有语义
    // P0-224：自布线时电缆行也剔除（与报告 billedMaterials 口径一致）
    const materials = form.estimatedMaterials.filter((m) => (form.wiringParty !== '客户自布线' && isCableMat(m.name)) || m.quantity > 0)
    updateOrder(order.id, { survey: { ...form, estimatedMaterials: materials } } as any)
    return true
  }, [order.id, form, updateOrder])

  return {
    form,
    effectiveBrand,
    brandList,
    brandAddons,
    selectedBrand,
    setSelectedBrand,
    updateForm,
    toggleAddon,
    removeAddon,
    updateQuantity,
    totalEstimatedCost,
    calcCableCost,
    addonCatalog: mergedAddonCatalog,
    refreshBrandOverrides,
    serviceFee,
    feeLabel,
    fullCost,
    refreshCost,
    platformRate,
    save,
  }
}
