/**
 * 挚达电商增项价表（P0-288，甲方 2026-12-13 提供挚达官方《安装增项收费标准明细》图誊录）。
 * 与 addonPrice_zhida_wuling.ts 价格体系不同（30/48/65 vs 40/55/65）——挚达电商/0米套包单专用。
 */
import type { Material, MaterialCategory, MaterialCategoryCode } from '@/types/material'
import { CATEGORY_MAP, type AddonPriceItem } from './addonPrice_wanbang_geely'
import { liveAddonPrices } from '@/shared/utils/addonPriceMerge'

const ZHIDA_ECOMMERCE_BASE: AddonPriceItem[] = [
  { id: 'ze-01', name: '线缆 3*6mm²', spec: '无障碍明线穿管排线 220V', unit: '米', customerPrice: 30, category: '线缆铺设' },
  { id: 'ze-02', name: '线缆 3*10mm²', spec: '无障碍明线穿管排线 220V', unit: '米', customerPrice: 48, category: '线缆铺设' },
  { id: 'ze-03', name: '线缆 3*16mm²', spec: '无障碍明线穿管排线 220V', unit: '米', customerPrice: 65, category: '线缆铺设' },
  { id: 'ze-04', name: '线缆 5*6mm²', spec: '无障碍明线穿管排线 380V', unit: '米', customerPrice: 48, category: '线缆铺设' },
  { id: 'ze-05', name: '线缆 5*10mm²', spec: '无障碍明线穿管排线 380V', unit: '米', customerPrice: 70, category: '线缆铺设' },
  { id: 'ze-06', name: '线缆 5*16mm²', spec: '无障碍明线穿管排线 380V', unit: '米', customerPrice: 115, category: '线缆铺设' },
  { id: 'ze-07', name: '漏电保护器 单相7KW AC型', spec: '含PZ30漏保盒 人工及辅助工具', unit: '个', customerPrice: 70, category: '辅材' },
  { id: 'ze-08', name: '漏电保护器 三相11KW AC型', spec: '含PZ30漏保盒 人工及辅助工具', unit: '个', customerPrice: 100, category: '辅材' },
  { id: 'ze-09', name: '漏电保护器 三相21KW AC型', spec: '含PZ30漏保盒 人工及辅助工具', unit: '个', customerPrice: 150, category: '辅材' },
  { id: 'ze-10', name: '套管升级 JDG025', spec: 'PVC管升级镀锌管 厚度1.6mm±0.15', unit: '米', customerPrice: 7, category: '辅材', remark: '升级项' },
  { id: 'ze-11', name: '套管升级 JDG032', spec: 'PVC管升级镀锌管 厚度1.6mm±0.15', unit: '米', customerPrice: 13, category: '辅材', remark: '升级项' },
  { id: 'ze-12', name: '套餐内升级线缆 3*6升3*10', spec: '原套餐6mm²升级', unit: '米', customerPrice: 18, category: '线缆铺设', remark: '升级项' },
  { id: 'ze-13', name: '套餐内升级线缆 5*6升5*10', spec: '原套餐6mm²升级', unit: '米', customerPrice: 22, category: '线缆铺设', remark: '升级项' },
  { id: 'ze-14', name: '镀锌桥架架设 CT50*50*1.0', spec: '含主材辅材人工', unit: '米', customerPrice: 45, category: '桥架' },
  { id: 'ze-15', name: '立柱/保护箱安装费', spec: '仅服务费 不含柱和箱 不含混凝土浇筑', unit: '项', customerPrice: 50, category: '立柱' },
  { id: 'ze-16', name: '充电桩立柱混凝土基础浇筑', spec: '含基坑挖填/预埋螺栓', unit: '个', customerPrice: 250, category: '基础' },
  { id: 'ze-17', name: '土路开挖及恢复', spec: '', unit: '米', customerPrice: 40, category: '开挖' },
  { id: 'ze-18', name: '普通水泥路面开挖及恢复', spec: '', unit: '米', customerPrice: 100, category: '开挖' },
  { id: 'ze-19', name: '承重水泥路面开挖及恢复', spec: '', unit: '米', customerPrice: 150, category: '开挖' },
  { id: 'ze-20', name: '普通砖面开挖及恢复', spec: '', unit: '米', customerPrice: 100, category: '开挖' },
  { id: 'ze-21', name: '沥青柏油路面开挖及恢复', spec: '承重路面 水泥恢复', unit: '米', customerPrice: 250, category: '开挖' },
  { id: 'ze-22', name: '安装开孔', spec: '孔径≤35mm 墙厚≤500mm', unit: '个', customerPrice: 100, category: '开孔' },
  { id: 'ze-23', name: '墙面开槽及恢复', spec: '', unit: '米', customerPrice: 50, category: '开挖' },
  { id: 'ze-24', name: '吊筋敷设', spec: '固定架空线管 含材料人工', unit: '根', customerPrice: 20, category: '辅材' },
  { id: 'ze-25', name: '工作接地', spec: '接地设备深埋1.5米', unit: '次', customerPrice: 150, category: '接地' },
  { id: 'ze-26', name: '高空作业', spec: '离地高度5米或以上', unit: '米', customerPrice: 40, category: '高空' },
  { id: 'ze-27', name: '更换漏保 单相20A/40A', spec: 'AC型更换A型 含安装', unit: '个', customerPrice: 300, category: '辅材' },
  { id: 'ze-28', name: '更换漏保 三相20A/40A', spec: 'AC型更换A型 含安装', unit: '个', customerPrice: 450, category: '辅材' },
  { id: 'ze-29', name: '特殊安装地点费用', spec: '景区岛屿等 以实际费用为准', unit: '次', customerPrice: 0, category: '服务' },
]

/** 挚达电商判定：平台挚达 且 套餐0米（基础套包单） */
export function isZhidaEcommerceOrder(brand?: string, platformName?: string, packageMeters?: string): boolean {
  void brand
  const p = (platformName || '').toLowerCase()
  return /挚达/.test(p) && String(packageMeters ?? '') === '0'
}

const ZHIDA_ECOMMERCE_MATERIALS_BASE: Material[] = ZHIDA_ECOMMERCE_BASE.map((item) => {
  const mapped = CATEGORY_MAP[item.category] || { category: '其他' as MaterialCategory, categoryCode: 'OTHER' as MaterialCategoryCode }
  return {
    id: item.id,
    name: item.name,
    category: mapped.category,
    categoryCode: mapped.categoryCode,
    unit: item.unit,
    costPrice: null,
    settlementPrice: item.customerPrice,
    customerPrice: item.customerPrice,
    brand: '挚达电商',
    freeQuota: 0,
    source: 'addon',
    stock: 0,
    minStock: 0,
    isFixed: true,
  }
})

export const ZHIDA_ECOMMERCE_ADDON_PRICES: AddonPriceItem[] = liveAddonPrices(ZHIDA_ECOMMERCE_BASE)
export const ZHIDA_ECOMMERCE_ADDON_MATERIALS: Material[] = liveAddonPrices(ZHIDA_ECOMMERCE_MATERIALS_BASE) as unknown as Material[]
