import { useRef, useState } from 'react'
import { Upload, Check, AlertTriangle, FileJson } from 'lucide-react'
import { useOrderStore } from '@/stores/orderStore'
import { validateFullSyncPackage, unwrapFullSyncOrders, FullSyncPackage } from '../lib/fullSync'
import type { Order } from '@/types'

// P0-325 件2 数据导入：选 JSON → 校验 → 预览（单数+冲突清单）→ 合并入库 → 报告；按 id 去重新值覆盖，重复导入幂等
export default function ImportDataTool() {
  const [pkg, setPkg] = useState<FullSyncPackage | null>(null)
  const [fileName, setFileName] = useState('')
  const [error, setError] = useState('')
  const [result, setResult] = useState<{ added: number; overwritten: number; conflicts: { id: string; orderNo: string }[] } | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const existingCount = useOrderStore((s) => s.orders.length)

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setError(''); setResult(null); setPkg(null)
    setFileName(file.name)
    const reader = new FileReader()
    reader.onload = (ev) => {
      let parsed: unknown
      try {
        parsed = JSON.parse(String(ev.target?.result || ''))
      } catch {
        setError('不是合法 JSON 文件')
        return
      }
      const check = validateFullSyncPackage(parsed)
      if (!check.ok) {
        setError(`校验失败：${check.errors.slice(0, 5).join('；')}${check.errors.length > 5 ? ` 等 ${check.errors.length} 项` : ''}`)
        return
      }
      setPkg(parsed as FullSyncPackage)
    }
    reader.readAsText(file)
    e.target.value = '' // 允许重复选同一文件
  }

  const handleImport = () => {
    if (!pkg) return
    const orders = unwrapFullSyncOrders(pkg)
    const r = useOrderStore.getState().importFullSyncOrders(orders as Order[])
    setResult(r)
    setPkg(null)
  }

  return (
    <div className="p-4 space-y-4">
      <div className="flex items-start gap-3 bg-blue-50 border border-blue-200 rounded-lg p-3">
        <Upload size={18} className="text-blue-500 mt-0.5 shrink-0" />
        <div>
          <p className="text-sm font-medium text-blue-700">导入数据（全量）</p>
          <p className="text-xs text-blue-500 mt-1">
            选择「导出数据」生成的 JSON：自动校验 → 预览单数与冲突清单 → 合并入库。按 id 去重、新值覆盖；同一文件重复导入结果不变（幂等）。当前本机 {existingCount} 单。
          </p>
        </div>
      </div>
      <input ref={fileInputRef} type="file" accept="application/json,.json" className="hidden" onChange={handleFile} />
      <button
        onClick={() => fileInputRef.current?.click()}
        className="w-full py-2.5 text-sm rounded-lg flex items-center justify-center gap-1.5 border"
        style={{ borderColor: 'var(--color-primary)', color: 'var(--color-primary)' }}
      >
        <FileJson size={14} />
        选择 JSON 文件
      </button>
      {fileName && !error && (
        <p className="text-xs text-gray-500">已选择：{fileName}</p>
      )}
      {error && (
        <div className="flex items-start gap-3 bg-red-50 border border-red-200 rounded-lg p-3">
          <AlertTriangle size={18} className="text-red-500 mt-0.5 shrink-0" />
          <p className="text-xs text-red-600">{error}</p>
        </div>
      )}
      {pkg && (
        <div className="space-y-3">
          <div className="text-xs bg-gray-50 border border-gray-200 rounded-lg p-3 space-y-1">
            <p className="font-medium text-gray-700">校验通过，待合并 {pkg.orders.length} 单（在册 {pkg.counts.active} / 回收站 {pkg.counts.deleted}），导出于 {pkg.exportedAt.slice(0, 19).replace('T', ' ')}</p>
            <p className="text-gray-500">与本机同 id 的订单将按新值覆盖，差异单列入冲突清单。</p>
          </div>
          <button
            onClick={handleImport}
            className="w-full py-2.5 text-sm text-white rounded-lg flex items-center justify-center gap-1.5"
            style={{ backgroundColor: 'var(--color-primary)' }}
          >
            <Check size={14} />
            确认导入
          </button>
        </div>
      )}
      {result && (
        <div className="flex items-start gap-2 text-xs bg-green-50 border border-green-200 rounded-lg p-3">
          <Check size={15} className="mt-0.5 shrink-0 text-green-600" />
          <div className="text-green-700 space-y-1">
            <p>导入完成：新增 {result.added} 单 / 覆盖 {result.overwritten} 单{result.conflicts.length > 0 ? `，其中冲突 ${result.conflicts.length} 单（已按新值覆盖）：` : '，无冲突。'}</p>
            {result.conflicts.length > 0 && (
              <p className="text-gray-600">冲突单：{result.conflicts.slice(0, 10).map((c) => c.orderNo || c.id).join('、')}{result.conflicts.length > 10 ? ` 等 ${result.conflicts.length} 单` : ''}</p>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
