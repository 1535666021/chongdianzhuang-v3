/**
 * 老系统数据读取器（R7修复版）
 * 兼容 v32.1 快照数据格式 + 历史分桶格式
 */

export interface LegacyOrderData {
  id: string
  customerName: string
  phone: string
  address: string
  platform: string
  status: string
  region: string
  appointmentDate?: string
  appointmentTime?: string
  materialCost: number
  laborCost: number
  platformFee: number
  actualProfit: number
  notes: string
  meterStatus: string
  createdAt: number
}
