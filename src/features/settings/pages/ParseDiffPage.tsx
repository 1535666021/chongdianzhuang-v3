import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, GitCompare } from 'lucide-react'
import { useOrderStore } from '@/stores/orderStore'
import { isDualTrackCompareOn, setDualTrackCompareOn } from '@/lib/parserNormalize'

/** P0-305 双轨对拍：新轨解析结果 vs 老轨逐字段对拍。
 * 业务永远用老轨值；本页只展示差异供人工复核（字段名/老值/新值/原因）。
 * 顶部总开关默认开；关闭后解析零开销、不再产生新差异。
 */
export default function ParseDiffPage() {
  const navigate = useNavigate()
  const orders = useOrderStore((s) => s.orders)
  const [on, setOn] = useState(isDualTrackCompareOn())
  const withDiff = useMemo(
    () => orders.filter((o) => (o.parseDiff ?? []).length > 0),
    [orders],
  )
  const FIELD_LABEL: Record<string, string> = {
    orderNo: '订单号',
    meterStatus: '电表状态',
    vin: '车架号',
    contacts: '联系人',
    rawRemark: '原始备注',
    appointmentDate: '期望安装时间',
    addressIsolate: '地址隔离',
  }
  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      <div className="bg-white px-4 py-3 shadow-sm sticky top-0 z-10 flex items-center gap-2">
        <button onClick={() => navigate('/settings')} aria-label="返回"><ArrowLeft size={20} /></button>
        <h1 className="text-lg font-bold text-gray-800">对拍差异{withDiff.length > 0 && <span className="ml-2 text-sm text-red-600">（{withDiff.length}）</span>}</h1>
      </div>
      <div className="px-4 py-3 space-y-3">
        <div className="bg-white rounded-xl border border-gray-100 p-3 flex items-center gap-3">
          <GitCompare size={18} className="text-blue-600" />
          <div className="flex-1">
            <p className="text-sm font-medium text-gray-800">双轨对拍总开关</p>
            <p className="text-xs text-gray-400">开启时新轨与老轨逐字段对拍，差异进本页；关闭后零开销。业务始终用老轨值。</p>
          </div>
          <button
            onClick={() => { const v = !on; setDualTrackCompareOn(v); setOn(v) }}
            className={`w-12 h-7 rounded-full transition-colors ${on ? 'bg-blue-600' : 'bg-gray-300'}`}
            aria-label="对拍开关"
          >
            <span className={`block w-5 h-5 rounded-full bg-white shadow transform transition-transform ${on ? 'translate-x-6' : 'translate-x-1'}`} />
          </button>
        </div>
        {withDiff.length === 0 && (
          <p className="text-center text-sm text-gray-400 py-10">
            {on ? '新轨与老轨全部一致，暂无差异' : '对拍已关闭，开启后录入/导入的订单才会产生对拍结果'}
          </p>
        )}
        {withDiff.map((o) => (
          <div key={o.id} className="bg-white rounded-xl border border-gray-100 p-3">
            <p className="text-sm font-medium text-gray-800">{o.orderNo || '（无单号）'}｜{o.customerName || '—'}｜{o.phone || '—'}</p>
            <div className="mt-2 space-y-1.5">
              {(o.parseDiff ?? []).map((d, i) => (
                <div key={i} className="rounded-lg bg-amber-50 border border-amber-100 px-2 py-1.5 text-xs">
                  <p className="font-medium text-amber-800">{FIELD_LABEL[d.field] ?? d.field}<span className="ml-2 font-normal text-amber-600">{d.reason}</span></p>
                  <p className="text-gray-500 mt-0.5">老值：{d.oldValue || '（空）'}</p>
                  <p className="text-gray-700">新值：{d.newValue || '（空）'}</p>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
