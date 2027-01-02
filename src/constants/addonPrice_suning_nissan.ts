import type { Material, MaterialCategory, MaterialCategoryCode } from '@/types/material'
import { CATEGORY_MAP, type AddonPriceItem } from './addonPrice_wanbang_geely'

/**
 * 渠道×品牌客户价表「苏宁日产」31 条（P0-343）。
 * 数字照抄任务书 specs/2026-12-30-P0-343-suning-nissan-pricelist/TASK.md 表格（禁止图片OCR）；
 * 来源=《新日产工单（全）苏宁 2025.5.21》未税单价。
 * 命中判定/导入覆盖唯一出口 = src/shared/utils/channelPricelist.ts：
 * 命中（订单预排安装含「苏宁」且「日产」）→ localStorage cdz_channel_pricelist_v1
 * 同名导入表优先，否则用本内置 31 条；未命中单本文件零作用。
 * 分类注记（P0-348-R2 修正）：按米计费的线缆敷设条目归「线缆铺设」(CABLE 码)——钱只走距离路；
 * 仅按次/按项条目（立柱/安装服务/套包等）维持辅材/服务。
 */
export const CHANNEL_NAME_SUNING_NISSAN = '苏宁日产'

const SUNING_NISSAN_BASE: AddonPriceItem[] = [
  { id: 'sn-01', name: '含管材线缆', spec: 'YJV-ZR/ZC 3*6，含线缆套管', unit: '米', customerPrice: 40, category: '线缆铺设' }, // P0-348-R2：按米敷设费归CABLE码，钱走距离路（原辅材=暗路直收，完工总结「线缆0米」实证）
  { id: 'sn-02', name: '立柱', spec: '高度≥1.5m', unit: '个', customerPrice: 200, category: '立柱' },
  { id: 'sn-03', name: '立柱安装服务', spec: '', unit: '项', customerPrice: 50, category: '立柱' },
  { id: 'sn-04', name: '桥架 50*50mm 1mm厚', spec: '', unit: '米', customerPrice: 40, category: '桥架' },
  { id: 'sn-05', name: '桥架 100*50mm 1mm厚', spec: '', unit: '米', customerPrice: 45, category: '桥架' },
  { id: 'sn-06', name: '空气开关 40A单相', spec: '施耐德/西门子/ABB', unit: '个', customerPrice: 100, category: '辅材' },
  { id: 'sn-07', name: '空气开关 40A单相', spec: '正泰/德力西', unit: '个', customerPrice: 50, category: '辅材' },
  { id: 'sn-08', name: '漏保 40A', spec: '施耐德/西门子/ABB', unit: '个', customerPrice: 200, category: '辅材' },
  { id: 'sn-09', name: '漏保 40A', spec: '德力西/正泰', unit: '个', customerPrice: 60, category: '辅材' },
  { id: 'sn-10', name: '路面开槽 普通土', spec: '宽200mm×深500mm', unit: '米', customerPrice: 40, category: '开挖' },
  { id: 'sn-11', name: '路面开槽 绿化', spec: '宽200mm×深500mm', unit: '米', customerPrice: 40, category: '开挖' },
  { id: 'sn-12', name: '路面开槽 水泥/沥青', spec: '宽100mm×深200mm', unit: '米', customerPrice: 100, category: '开挖' },
  { id: 'sn-13', name: '穿墙打孔 水钻', spec: '', unit: '个', customerPrice: 100, category: '开孔' },
  { id: 'sn-14', name: '穿墙打孔 普通', spec: '', unit: '个', customerPrice: 80, category: '开孔' },
  { id: 'sn-15', name: '二次勘测费', spec: '标准次数外上门服务', unit: '项', customerPrice: 150, category: '服务' },
  { id: 'sn-16', name: '混凝土基础', spec: '地面安装需额外浇筑', unit: '个', customerPrice: 210, category: '基础' },
  { id: 'sn-17', name: '配电箱混凝土基础', spec: '落地配电箱高出地面200mm', unit: '个', customerPrice: 280, category: '基础' },
  { id: 'sn-18', name: '浪涌保护器及安装', spec: '2P 20KA', unit: '个', customerPrice: 70, category: '辅材' },
  { id: 'sn-19', name: '高空作业', spec: '高度＞5米电缆敷设', unit: '米', customerPrice: 35, category: '高空', remark: '1000元封顶' },
  { id: 'sn-20', name: '保护箱', spec: '', unit: '个', customerPrice: 250, category: '保护箱' },
  { id: 'sn-21', name: '保护箱安装服务', spec: '', unit: '项', customerPrice: 50, category: '保护箱' },
  { id: 'sn-22', name: '电表安装', spec: '客户提供电表', unit: '项', customerPrice: 50, category: '服务' },
  { id: 'sn-23', name: '充电桩拆除（移桩）', spec: '不含拆电缆及附件', unit: '项', customerPrice: 150, category: '服务' },
  { id: 'sn-24', name: '电缆管道拆除（移桩）', spec: '不含复原', unit: '米', customerPrice: 10, category: '服务' },
  { id: 'sn-25', name: '充电桩挂桩（移桩）', spec: '仅挂桩+调试', unit: '项', customerPrice: 200, category: '服务' },
  { id: 'sn-26', name: '电缆管道敷设（移桩）', spec: '人工+辅材', unit: '米', customerPrice: 20, category: '服务' },
  { id: 'sn-27', name: '防护箱安装', spec: '客户提供防护箱', unit: '项', customerPrice: 50, category: '保护箱' },
  { id: 'sn-28', name: '套包内线缆升级', spec: '升 YJV 3*10mm²', unit: '项', customerPrice: 300, category: '服务' },
  { id: 'sn-29', name: '套包外线缆升级', spec: 'YJV 3*10mm²，适用100-140米', unit: '米', customerPrice: 50, category: '服务' },
  { id: 'sn-30', name: '上门维修人工费', spec: '质保外/人为损坏', unit: '次', customerPrice: 150, category: '服务' },
  { id: 'sn-31', name: '4G通讯服务', spec: '超出3年后', unit: '年', customerPrice: 20, category: '服务' },
]

const SUNING_NISSAN_MATERIALS_BASE: Material[] = SUNING_NISSAN_BASE.map((item) => {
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
    brand: CHANNEL_NAME_SUNING_NISSAN,
    freeQuota: 0,
    source: 'addon',
    stock: 0,
    minStock: 0,
    isFixed: true,
  }
})

// 并轨口径同万帮吉利：内置=初始数据；导入覆盖（cdz_channel_pricelist_v1）在 channelPricelist.ts 出口处理
export const SUNING_NISSAN_ADDON_PRICES: AddonPriceItem[] = SUNING_NISSAN_BASE
export const SUNING_NISSAN_ADDON_MATERIALS: Material[] = SUNING_NISSAN_MATERIALS_BASE
