import { useState } from 'react'
import { FileDown, Check, AlertTriangle, Share2 } from 'lucide-react'
import { useOrderStore } from '@/stores/orderStore'
import { buildFullSyncPackage, validateFullSyncPackage, FULL_SYNC_SCHEMA_VERSION } from '../lib/fullSync'
import { toast } from '@/shared/hooks/useToast'

// P0-325 件1 数据导出：全量订单 JSON（云同步协议格式），可分享/下载；幂等可重复导
export default function ExportDataTool() {
  const [last, setLast] = useState<{ total: number; active: number; deleted: number } | null>(null)
  const [error, setError] = useState('')
  const [sharing, setSharing] = useState(false)

  const handleExport = async () => {
    setError('')
    setSharing(false)
    const pkg = buildFullSyncPackage(useOrderStore.getState().orders)
    // 出厂自校验：导出的包必须能过自己的离线 schema 校验
    const check = validateFullSyncPackage(pkg)
    if (!check.ok) {
      setError(`自校验失败：${check.errors.join('；')}`)
      return
    }
    const blob = new Blob([JSON.stringify(pkg)], { type: 'application/json;charset=utf-8' })
    const filename = `cdz-data-${pkg.exportedAt.slice(0, 10)}.json`
    // 可分享：移动端优先系统分享面板（可发微信/QQ/存网盘），不支持则降级下载
    const nav = navigator as Navigator & { canShare?: (d: { files: File[] }) => boolean; share?: (d: { files: File[] }) => Promise<void> }
    if (nav.canShare?.({ files: [new File([blob], filename, { type: 'application/json' })] })) {
      try {
        await nav.share({ files: [new File([blob], filename, { type: 'application/json' })] })
        setSharing(true)
      } catch (e) {
        if ((e as Error).name === 'AbortError') return // 用户取消分享，不降级下载
        download(blob, filename)
      }
    } else {
      download(blob, filename)
    }
    setLast(pkg.counts)
  }

const shellWriter = () =>
  (window as unknown as { Capacitor?: { Plugins?: Record<string, { writeFile?: (o: { name: string; data: string }) => Promise<{ ok?: boolean; path?: string }> }> } })
    .Capacitor?.Plugins?.CdzUpdater?.writeFile

/** 直令修（甲方12-27）：壳内 WebView 无下载监听器——blob+a.download 静默蒸发（无任何提示、无文件）。
 *  壳插件在=走原生写「下载/充电桩订单助手/」并回执完整路径；网页=浏览器下载。两路均弹 toast。 */
const downloadWithFeedback = (blob: Blob, filename: string) => {
  const writer = shellWriter()
  if (writer) {
    const reader = new FileReader()
    reader.onload = () => {
      const dataUrl = String(reader.result || '')
      writer({ name: filename, data: dataUrl.slice(dataUrl.indexOf(',') + 1) })
        .then((r) => toast.success(r?.ok ? `已导出到：${r.path || filename}` : '导出失败，请重试'))
        .catch(() => toast.error('导出失败，请重试'))
    }
    reader.onerror = () => toast.error('导出失败，请重试')
    reader.readAsDataURL(blob)
    return
  }
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  toast.success(`已导出 ${filename}（浏览器下载目录）`)
}
  const download = (blob: Blob, filename: string) => downloadWithFeedback(blob, filename)

  return (
    <div className="p-4 space-y-4">
      <div className="flex items-start gap-3 bg-blue-50 border border-blue-200 rounded-lg p-3">
        <FileDown size={18} className="text-blue-500 mt-0.5 shrink-0" />
        <div>
          <p className="text-sm font-medium text-blue-700">导出数据（全量）</p>
          <p className="text-xs text-blue-500 mt-1">
            全量订单 JSON，云同步协议格式（每单 id/orderNo/updatedAt/deleted 软删标记，缺失自动生成），含回收站单；可重复导出、结果幂等。换机/重装流程：导出存好 → 卸装 → 装正式版 → 导入。
          </p>
        </div>
      </div>
      {error && (
        <div className="flex items-start gap-3 bg-red-50 border border-red-200 rounded-lg p-3">
          <AlertTriangle size={18} className="text-red-500 mt-0.5 shrink-0" />
          <p className="text-xs text-red-600">{error}</p>
        </div>
      )}
      <button
        onClick={handleExport}
        className="w-full py-2.5 text-sm text-white rounded-lg flex items-center justify-center gap-1.5"
        style={{ backgroundColor: 'var(--color-primary)' }}
      >
        {sharing ? <Share2 size={14} /> : <FileDown size={14} />}
        导出数据 JSON
      </button>
      {last && (
        <div className="flex items-start gap-2 text-xs text-green-700 bg-green-50 border border-green-200 rounded-lg p-3">
          <Check size={15} className="mt-0.5 shrink-0" />
          <p>已导出并通过自校验：共 {last.total} 单（在册 {last.active} / 回收站 {last.deleted}），schema v{FULL_SYNC_SCHEMA_VERSION}</p>
        </div>
      )}
    </div>
  )
}
