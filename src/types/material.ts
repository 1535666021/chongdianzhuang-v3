export type MaterialCategory = '线缆' | '管材' | '辅材' | '工具' | '其他' | '漏保' | '接地' | '保护箱' | '立柱' | '开孔' | '路面' | '桥架' | '吊筋' | '电表' | '浪涌' | '服务' | '拆除' | '安装' | '基础' | '高空'

export type MaterialCategoryCode = 'CABLE' | 'PVC' | 'BREAKER' | 'GROUND' | 'OTHER' | 'BOX' | 'POLE' | 'WALL_DRILL' | 'ROAD_OPEN' | 'BRIDGE' | 'HANGER' | 'METER' | 'SURGE' | 'SERVICE' | 'REMOVE' | 'INSTALL' | 'FOUNDATION' | 'HIGH_ALTITUDE'


export interface Material {
  id: string
  name: string
  category: MaterialCategory
  categoryCode?: MaterialCategoryCode
  unit: string
  costPrice: number | null
  settlementPrice: number
  customerPrice?: number
  brand?: string | null
  freeQuota?: number
  source?: 'cost' | 'addon'
  stock: number
  minStock: number
  isFixed?: boolean
  /** P0-220-R1：价表归属标记（'jd'=京东/到美价表条目） */
  priceScope?: 'jd'
  createdAt?: number
  updatedAt?: number
}


export interface MaterialUsageRecord {
  id: string
  date: string
  name: string
  unit: string
  costPrice: number
  quantity: number
  total: number
  merged?: boolean
}
