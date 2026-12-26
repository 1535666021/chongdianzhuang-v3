/**
 * P0-328 件2：客户付费异常实收清洗（2026-12-26 甲方 13:13 增补口径·机械清洗）
 * 只两类异常（已完成单）：① 公式=0 且实收>0；② 实收恰=当单安装费档位（calcInstallFee(套餐米数)）。
 * 真讨价单（0<实收≤公式）一律保留不动。
 * 清洗动作：异常单清 surveyActualReceive（幽灵实收根，件1a 裁决链保留但该单此值系幽灵）+ customerPrice 按公式重算写回。
 * 模板=RULES §9 修正器：plan/run 分离 + 执行前 localStorage 备份 + 版本号幂等 + 设置页入口（甲方点击=确认动作）。
 * 注意：本工具不经手真实数据出仓——清单仅供甲方在设置页本机过目（红线：单号禁入仓库/交付书）。
 */
import type { Order } from '@/types'
import { calcPolicyReceivable, calcInstallFee, resolveOrderPackageMeters } from '@/shared/utils/orderCalc'
import { useOrderStore } from '@/stores/orderStore'

export const CUSTOMER_FEE_CLEAN_VERSION_KEY = 'cdz_customer_fee_anomaly_clean_v1'
export const CUSTOMER_FEE_CLEAN_BACKUP_PREFIX = 'cdz_v3_customerfee_backup_'

export type CustomerFeeAnomalyType = 'FORMULA_ZERO_POSITIVE_RECEIVE' | 'RECEIVE_EQ_INSTALL_FEE'

export interface CustomerFeeAnomaly {
  orderId: string
  type: CustomerFeeAnomalyType
  /** 原 customerPrice 存值 */
  original: number
  /** 清洗后公式值 */
  formulaValue: number
}

const TYPE_LABEL: Record<CustomerFeeAnomalyType, string> = {
  FORMULA_ZERO_POSITIVE_RECEIVE: '公式=0且实收>0',
  RECEIVE_EQ_INSTALL_FEE: '实收=安装费档位',
}

export const anomalyTypeLabel = (t: CustomerFeeAnomalyType): string => TYPE_LABEL[t]

/** 单条检测：实收>0 且命中两类之一 → 异常；公式与清洗写回同源（calcPolicyReceivable 唯一出口） */
export function detectCustomerFeeAnomaly(order: Order): { type: CustomerFeeAnomalyType; formulaValue: number } | null {
  const s = order.surveyActualReceive
  if (typeof s !== 'number' || !Number.isFinite(s) || s <= 0) return null
  const formulaValue = calcPolicyReceivable(order)
  if (formulaValue === 0) return { type: 'FORMULA_ZERO_POSITIVE_RECEIVE', formulaValue }
  const installFee = calcInstallFee(resolveOrderPackageMeters(order))
  if (Math.abs(s - installFee) < 0.005) return { type: 'RECEIVE_EQ_INSTALL_FEE', formulaValue }
  return null
}

/** plan：只扫已完成单（TASK 件2 口径：已完成单 customerPrice 按公式重算写回），纯函数零写入 */
export function planCustomerFeeAnomalyClean(orders: Order[]): CustomerFeeAnomaly[] {
  const out: CustomerFeeAnomaly[] = []
  for (const order of orders) {
    try {
      if (order.status !== '已完成') continue
      const hit = detectCustomerFeeAnomaly(order)
      if (!hit) continue
      out.push({ orderId: order.id, type: hit.type, original: order.customerPrice ?? 0, formulaValue: hit.formulaValue })
    } catch (error) {
      console.warn('[客户付费异常清洗] 单条检测失败已跳过', order.id, error)
    }
  }
  return out
}

export interface CustomerFeeCleanReport { total: number; cleaned: number; backedUp: boolean; backupKey: string; runAt: number }

/**
 * run：opts.confirmed=true 才执行（设置页按钮+二次弹窗=甲方确认动作；未确认一律零写入）。
 * 幂等：清洗后异常单实收已清，重跑自然零命中；版本号键记录执行时点。
 */
export function runCustomerFeeAnomalyClean(orders: Order[], opts?: { confirmed?: boolean }): CustomerFeeCleanReport {
  const plan = planCustomerFeeAnomalyClean(orders)
  const zero: CustomerFeeCleanReport = { total: plan.length, cleaned: 0, backedUp: false, backupKey: '', runAt: 0 }
  if (plan.length === 0) return zero
  if (!opts?.confirmed) {
    console.log('[客户付费异常清洗] 未确认，仅列出清单不执行', plan)
    return zero
  }
  const runAt = Date.now()
  const backupKey = `${CUSTOMER_FEE_CLEAN_BACKUP_PREFIX}${runAt}`
  try {
    localStorage.setItem(backupKey, JSON.stringify(plan.map((a) => ({ ...a }))))
  } catch (error) {
    console.warn('[客户付费异常清洗] 备份失败，中断执行', error)
    return zero
  }
  const patch = new Map(plan.map((a) => [a.orderId, a.formulaValue]))
  const allOrders = useOrderStore.getState().orders
  useOrderStore.getState().setOrders(allOrders.map((o) => (patch.has(o.id)
    ? { ...o, surveyActualReceive: undefined, customerPrice: patch.get(o.id)! }
    : o)))
  localStorage.setItem(CUSTOMER_FEE_CLEAN_VERSION_KEY, String(runAt))
  console.log('[客户付费异常清洗] 已执行', { cleaned: plan.length, backupKey, plan })
  return { total: plan.length, cleaned: plan.length, backedUp: true, backupKey, runAt }
}
