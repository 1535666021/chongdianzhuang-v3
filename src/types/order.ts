import type { BaseEntity, Platform, OrderStatus, Region, InstallType } from './common'
export interface OrderMaterialItem { name: string; spec?: string; quantity: number; unit: string; unitPrice: number }
export interface OrderPayment { paid: boolean; paidDate?: string }
export interface OrderSurvey {
  estimatedMaterials?: OrderMaterialItem[]
  powerSource?: '国网取电' | '物业配电' | '自家电表' | '其他'
  cableSpec?: string; cableDistance?: number; estimatedCableCost?: number
  /** P0-224：布线方（存量无此字段=我方布线，展示与计费零迁移） */
  wiringParty?: '我方布线' | '客户自布线'
  installMethod?: '壁挂安装' | '立柱安装' | '吊装' | '其他'
  meterStatus?: '已安装' | '未安装'; needBlueprint?: '是' | '否'
  surveyResult?: '勘测完成' | '符合安装' | '不符合安装' | '需整改' | '待定'
  locationInfo?: string
}
export interface Order extends BaseEntity {
  /** P0-216：公司归属显式分配（速家等双公司平台用；老数据无此字段=走平台规则零迁移） */
  company?: 'benyang' | 'daomei'
  customerName: string
  phone: string
  address: string
  platform: Platform
  status: OrderStatus
  /** P0-199-R1：重复隔离箱标记（true=隔离中，主页/已完成/统计/查重均视为不存在） */
  dupQuarantine?: boolean
  region: Region
  appointmentDate?: string; appointmentTime?: string; appointmentNote?: string
  materialCost: number; laborCost: number
  platformFee: number
  actualProfit: number
  notes: string
  /** P0-140-R3：万联流式变体——车型/桩名称/安装方式（可空） */
  vehicleModel?: string
  pileName?: string
  installMode?: string
  meterStatus: '已安装' | '未安装'
  meterNumber?: string
  completeDate?: string
  /** P0-302：点完工时刻（本地时区 YYYY-MM-DD HH:mm），已完成页按天+时分倒序用 */
  completionDateTime?: string
  /** P0-311：手改完成时间（本地时区 YYYY-MM-DD HH:mm），空=未改沿用 completionDateTime；改过以改后为准，全库消费走 resolveCompleteTime 唯一出口 */
  customCompleteTime?: string
  /** P0-304：原始备注全文留存（解析留痕，一字不丢；不上卡片展示） */
  rawRemark?: string
  /** P0-304：地址待整理隔离标记（rawText 缺失的存量单靠此标；其余派生判定自修复） */
  addressIsolate?: boolean
  /** P0-304：appointmentDate 来源=解析提炼的期望安装时间（P0-229-R2 存量清洗对此豁免，互保幂等） */
  appointmentDateSource?: 'expect'
  /** P0-305 双轨对拍差异（字段名/老值/新值/原因）；业务永远用老轨值 */
  parseDiff?: Array<{ field: string; oldValue: string; newValue: string; reason: string }>
  /** P0-305 新轨 normalize 结果袋（纯增量） */
  track2?: import('../lib/parser-core').Track2Fields
  actualInstallDate?: string
  customerPrice?: number
  /** P0-328 件1d：完工落库客户付费手改值（客户付费展示重算裁决链用，与 customerPrice 成对写入） */
  customerPriceOverride?: number
  serviceFee?: number
  installer?: string
  materials?: OrderMaterialItem[]
  payment?: OrderPayment
  survey?: OrderSurvey
  /* ---- 解析原始字段（可选） ---- */
  orderNo?: string
  vin?: string
  brandName?: string
  /** P0-142：可约时间窗口（绝对日期 YYYY-MM-DD，设档锁定，预约成功自动清除） */
  /** P0-142-R3：预约区间（起止绝对日期；老 appointmentDate 单由一次性迁移补为同日区间） */
  appointmentFrom?: string
  appointmentTo?: string
  /** P0-142-R3：预约时段（上午/下午） */
  appointmentPeriod?: string
  /** P0-139-R1：软删除标记（时间戳）；回收站单，undefined=正常 */
  deletedAt?: number
  /** P0-138：双联系人结构化（外联单车主+联系人）；主字段customerName/phone=车主优先，全链既有消费方零改动 */
  contacts?: Array<{ relation: string; name: string; phone: string }>
  /** P0-133-R2：子品牌/型号 */
  subBrand?: string
  powerKw?: string
  packageMeters?: string
  serviceType?: string
  platformName?: string
  remark?: string
  // P0-243：订单卡片手写跟单备注（与订单备注 remark 平级隔离，不回写/不动 rawText）
  cardNote?: string
  rawText?: string
  installType?: InstallType
  surveyNote?: string
  /** P0-114：勘测实收金额（空=按预估费用计算；有值=按实收计算，仅作用客户侧） */
  surveyActualReceive?: number
  completionNotes?: string
  nature?: string
  /** 补桩状态（仅安装单）：needed=需补桩 / done=已补桩 */
  restockStatus?: 'needed' | 'done'
  /** P0-206-M：完工落库标记（R-11.8 按订单deducted防重；true=库存已按完工扣减，编辑/删除不回滚） */
  stockDeducted?: boolean
  /** 结算编辑最后时间（完工单事后修改留痕） */
  lastEditedAt?: number
  /** 结算编辑次数 */
  editCount?: number
  /** 完工结算-电缆米数（编辑态回填用） */
  completionCableMeters?: number
  /** 完工结算-PVC米数 */
  completionPvcMeters?: number
  /** 完工结算-漏保型号 */
  completionBreakerType?: string
  /** P0-165-R1：出差单标记（修正器按"现扣点=0"判定补写） */
  isBusinessTrip?: boolean
  /** P0-165-R1：出差补助（30/台，普通单=0） */
  tripSubsidy?: number
  /** P0-165-R1：对账利润（应收-扣点+安装费+出差补助，不减材料不减工资） */
  reconciliationProfit?: number
  /** P0-165-R1：政策修正留痕 */
  lastPolicyFixAt?: number
  policyFixVersion?: string
  /** P0-177-R1：利润一致性巡检留痕 */
  lastProfitAuditAt?: number
  /** P0-181：服务费特批覆盖留痕（手改输入框时置真） */
  isServiceFeeOverridden?: boolean
}
export type GroupMode = 'region' | 'time' | 'smart'

export interface OrderFilter {
  status?: OrderStatus
  platform?: string | null
  region?: string
  areaTag?: string | null
  dateRange?: [string, string]
  keyword?: string
  installType?: InstallType | null
  brand?: string | null
  sortBy?: 'createdAt' | 'appointmentDate' | 'completeDate' | 'customerName' | 'businessTime'
  sortOrder?: 'asc' | 'desc'
  groupMode?: GroupMode
}
