import { useMemo, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { useOrderStore } from '@/stores/orderStore'
import {
  planCustomerFeeAnomalyClean,
  runCustomerFeeAnomalyClean,
  anomalyTypeLabel,
  CUSTOMER_FEE_CLEAN_VERSION_KEY,
} from '@/shared/dataFix/customerFeeAnomalyClean'
import { formatCurrency } from '@/shared/utils/format'

/**
 * P0-328 件2：客户付费异常实收清洗工具（设置页入口=甲方确认通道）。
 * 命中清单只在本机展示（单号禁出仓红线）；甲方扫一眼→点执行（二次弹窗）→ 备份+清洗+版本号。
 */
export default function CustomerFeeCleanTool() {
  const orders = useOrderStore((s) => s.orders)
  const { toast } = useOutletContext<{ toast: { success: (m: string) => void; error: (m: string) => void } }>()
  const [busy, setBusy] = useState(false)
  const plan = useMemo(() => planCustomerFeeAnomalyClean(orders), [orders])
  const lastRunAt = useMemo(() => Number(localStorage.getItem(CUSTOMER_FEE_CLEAN_VERSION_KEY) || 0), [plan])

  const doClean = () => {
    if (plan.length === 0) {
      toast.success('无异常单（0 命中，幂等）')
      return
    }
    if (!window.confirm(`确认清洗 ${plan.length} 单异常实收？\n动作：清幽灵实收+客户付费按公式重算写回\n执行前自动备份，可凭备份键回滚。`)) return
    setBusy(true)
    try {
      const r = runCustomerFeeAnomalyClean(orders, { confirmed: true })
      if (r.cleaned > 0) toast.success(`已清洗 ${r.cleaned} 单（备份 ${r.backupKey}）`)
      else toast.error('清洗未执行（详见控制台）')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div style={{ padding: '12px', border: '1px solid var(--color-border)', borderRadius: '8px', marginTop: '12px' }}>
      <h3 style={{ margin: '0 0 8px', fontSize: '15px' }}>客户付费异常清洗（P0-328）</h3>
      <p style={{ margin: '0 0 8px', fontSize: '13px', color: 'var(--color-text-aux)' }}>
        两类异常：公式=0却实收&gt;0；实收恰=当单安装费档位。真讨价单（0&lt;实收≤公式）不动。
        清单仅本机展示；数据全程本地。
      </p>
      {lastRunAt > 0 && (
        <p style={{ margin: '0 0 8px', fontSize: '12px', color: 'var(--color-text-aux)' }}>
          上次执行：{new Date(lastRunAt).toLocaleString('zh-CN')}（版本号已落，重跑零命中即幂等）
        </p>
      )}
      {plan.length > 0 ? (
        <div style={{ margin: '0 0 8px', maxHeight: 200, overflowY: 'auto', fontSize: '12px', border: '1px solid var(--color-border)', borderRadius: '6px' }}>
          {plan.map((a) => (
            <div key={a.orderId} style={{ padding: '6px 8px', borderBottom: '1px solid var(--color-border)' }}>
              单号 {a.orderId.slice(0, 10)}…｜{anomalyTypeLabel(a.type)}｜原值 {formatCurrency(a.original)} → 公式值 {formatCurrency(a.formulaValue)}
            </div>
          ))}
        </div>
      ) : (
        <p style={{ margin: '0 0 8px', fontSize: '12px', color: 'var(--color-text-aux)' }}>当前无命中单 ✅</p>
      )}
      <button type="button" className="modal-confirm" disabled={busy} onClick={doClean}>
        {busy ? '执行中…' : `执行清洗（${plan.length} 单）`}
      </button>
    </div>
  )
}
