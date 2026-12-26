// P0-293 台账对账弹窗：双栏可视化对比（只核人、不核价格，金额一律不出现）
import { useEffect, useMemo, useState } from 'react'
import { X, ClipboardCopy, Search } from 'lucide-react'
import type { Order } from '@/types'
import { getOrderBusinessDate } from '@/shared/utils/orderCalc'
import { companyHit } from '@/shared/utils/company'
import { useUIStore } from '@/stores/uiStore'
import { useLedgerReconcileStore } from './ledgerReconcileStore'
import * as XLSX from 'xlsx' // P0-293-R1：静态打包（SW precache 全量缓存，弱网点开即用，甲方13:09定案）
import { parseLedgerWorkbook, type LedgerPerson } from './parseLedger'
import { buildSysPerson, reconcilePeople, searchLedgerForOrder, rawTextOf, alignPairedRows, type SysPerson, type ReconcileResult, type AlignedRow, type BadField } from './matchLedger'
import '@/shared/components/Modal.css'

interface Props {
  /** 统计页 activeOrders（回收站/隔离箱已排除） */
  orders: Order[]
  onClose: () => void
}

const GROUP_COLS = ['日期', '姓名', '电话', '地址', '作业项目', '品牌', '单号'] as const

function prevMonth(d = new Date()): string {
  const x = new Date(d.getFullYear(), d.getMonth() - 1, 1)
  const p = (n: number) => String(n).padStart(2, '0')
  return `${x.getFullYear()}-${p(x.getMonth() + 1)}`
}

function nextMonthOf(month: string): string {
  const [y, m] = month.split('-').map(Number)
  return m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, '0')}`
}

function sysRowCells(sys: SysPerson): string[] {
  const o = sys.order
  return [
    getOrderBusinessDate(o).slice(0, 10),
    o.customerName ?? '',
    o.phone ?? '',
    o.address ?? '',
    o.serviceType || o.installType || o.nature || '',
    o.brandName ?? '',
    o.orderNo ?? '',
  ]
}

function ledgerRowCells(l: LedgerPerson): string[] {
  return [l.date, l.name, l.phone, l.address, l.jobType, l.brand, l.orderNo]
}

function TsvTable({ title, color, rows, note, onCopy, extra }: {
  title: string
  color: string
  rows: string[][]
  note?: string
  onCopy: () => void
  extra?: (rowIdx: number) => React.ReactNode
}) {
  const [expanded, setExpanded] = useState(title.startsWith('🔴'))
  return (
    <div className="rounded-lg border border-gray-200">
      <div className="flex items-center justify-between px-3 py-2">
        <button type="button" onClick={() => setExpanded((v) => !v)} className="text-sm font-medium text-gray-700">
          {expanded ? '▾' : '▸'} <span className={color}>{title}</span>
        </button>
        <button type="button" onClick={onCopy} className="flex items-center gap-1 rounded border border-gray-300 px-2 py-1 text-xs text-gray-600"><ClipboardCopy size={12} />复制</button>
      </div>
      {note && <p className="px-3 pb-1 text-xs text-gray-400">{note}</p>}
      {expanded && rows.length > 0 && (
        <table className="w-full text-xs">
          <thead><tr className="bg-gray-50 text-gray-500">{GROUP_COLS.map((c) => <th key={c} className="px-2 py-1 text-left font-medium">{c}</th>)}</tr></thead>
          <tbody>
            {rows.map((cells, i) => (
              <tr key={i} className="border-t border-gray-100 align-top text-gray-700">
                {cells.map((c, j) => <td key={j} className="px-2 py-1">{c || '—'}</td>)}
                {extra && <td className="px-2 py-1">{extra(i)}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {expanded && rows.length === 0 && <p className="px-3 py-2 text-xs text-gray-400">无</p>}
    </div>
  )
}

function FieldLine({ label, value, bad }: { label: string; value: string; bad?: boolean }) {
  return <p className="truncate"><span className="text-gray-400">{label} </span><span className={bad ? 'font-semibold text-red-600' : 'text-gray-700'}>{value || '—'}</span></p>
}

const KIND_STYLE: Record<AlignedRow['kind'], string> = {
  ok: 'border-green-200 bg-green-50/50',
  mismatch: 'border-orange-300 bg-orange-50/60',
  sysOnly: 'border-red-200 bg-red-50/50',
  ledgerOnly: 'border-yellow-300 bg-yellow-50/60',
}

/** P0-293-R1-B：配对对齐行——左=系统人，右=其配对台账人；🟠不符字段（姓名/电话/地址）标红 */
function AlignedRowView({ row }: { row: AlignedRow }) {
  const badSet = new Set<BadField>(row.bad)
  return (
    <div className={`grid grid-cols-2 gap-1 rounded-lg border px-2 py-1 text-xs ${KIND_STYLE[row.kind]}`}>
      <div className="min-w-0">
        {row.sys ? (
          <>
            <FieldLine label="姓名" value={row.sys.order.customerName ?? ''} bad={badSet.has('name')} />
            <FieldLine label="电话" value={row.sys.order.phone ?? ''} bad={badSet.has('phone')} />
            <FieldLine label="地址" value={row.sys.order.address ?? ''} bad={badSet.has('address')} />
          </>
        ) : (
          <p className="py-2 text-center font-medium text-yellow-600">— 系统无 —</p>
        )}
      </div>
      <div className="min-w-0">
        {row.ledger ? (
          <>
            <FieldLine label="姓名" value={row.ledger.name} bad={badSet.has('name')} />
            <FieldLine label="电话" value={row.ledger.phone} bad={badSet.has('phone')} />
            <FieldLine label="地址" value={row.ledger.address} bad={badSet.has('address')} />
          </>
        ) : (
          <p className="py-2 text-center font-medium text-red-500">— 台账无 —</p>
        )}
      </div>
    </div>
  )
}

export default function LedgerReconcileModal({ orders, onClose }: Props) {
  useEffect(() => {
    document.body.classList.add('modal-open')
    return () => document.body.classList.remove('modal-open')
  }, [])
  const showToast = useUIStore((s) => s.showToast)
  const currentCompany = useUIStore((st) => st.currentCompany)
  const { records, addRecord } = useLedgerReconcileStore()
  const [month, setMonth] = useState(() => {
    const last = [...records].sort((a, b) => a.month.localeCompare(b.month)).pop()
    return last ? nextMonthOf(last.month) : prevMonth()
  })
  const [ledger, setLedger] = useState<LedgerPerson[] | null>(null)
  const [parsing, setParsing] = useState(false)
  const [rawOpen, setRawOpen] = useState<Record<number, boolean>>({})
  const [rawHints, setRawHints] = useState<Record<number, LedgerPerson[]>>({})

  const monthNum = Number(month.split('-')[1])
  const sysList = useMemo(() => {
    // P0-293 增补：系统侧仅取已完成订单参与核对（甲方12-17令，别的不用管）
  const list = orders.filter((o) => companyHit(o, currentCompany) && o.status === '已完成' && getOrderBusinessDate(o).startsWith(month))
    return list.map(buildSysPerson)
  }, [orders, currentCompany, month])
  const ledgerMonth = useMemo(() => (ledger ?? []).filter((l) => l.month === monthNum), [ledger, monthNum])
  const result: ReconcileResult | null = useMemo(
    () => (ledger ? reconcilePeople(sysList, ledgerMonth) : null),
    [ledger, sysList, ledgerMonth],
  )

  const aligned = useMemo(() => (result ? alignPairedRows(sysList, result, ledgerMonth) : null), [result, sysList, ledgerMonth])

  const handleFile = async (file: File) => {
    setParsing(true)
    try {
      const buf = await file.arrayBuffer()
      const people = parseLedgerWorkbook(buf, XLSX) // P0-293-R1：静态导入直接用
      setLedger(people)
      setRawOpen({})
      setRawHints({})
      const n = people.filter((l) => l.month === monthNum).length
      showToast(`解析完成：${people.length} 条记录，本月命中 ${n} 条`, 'success')
    } catch (err) {
      showToast(`解析失败：${err instanceof Error ? err.message : '未知错误'}`, 'error')
    } finally {
      setParsing(false)
    }
  }

  const copyTsv = (rows: string[][], label: string) => {
    const tsv = [GROUP_COLS.join('\t'), ...rows.map((r) => r.join('\t'))].join('\n')
    void navigator.clipboard.writeText(tsv).then(() => showToast(`${label}已复制，可直接粘贴微信/Excel`, 'success'))
  }

  const finishCheck = () => {
    if (!result) return
    addRecord({
      month,
      checkedAt: Date.now(),
      sysCount: sysList.length,
      ledgerCount: ledgerMonth.length,
      ok: result.ok.length,
      mismatch: result.mismatch.length,
      sysOnly: result.sysOnly.length,
      ledgerOnly: result.ledgerOnly.length,
    })
    showToast(`${month} 核对记录已保存`, 'success')
  }

  const toggleRaw = (idx: number) => {
    setRawOpen((prev) => {
      const next = { ...prev, [idx]: !prev[idx] }
      if (next[idx] && result && !rawHints[idx]) {
        const hits = searchLedgerForOrder(result.sysOnly[idx].sys, ledgerMonth)
        setRawHints((h) => ({ ...h, [idx]: hits }))
      }
      return next
    })
  }

  return (
    <div className="modal-overlay" onClick={onClose} role="presentation">
      <div className="modal-content !max-w-3xl" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="台账对账">
        <div className="modal-header">
          <div>
            <h2 className="modal-title">台账对账</h2>
            <p className="text-xs text-gray-400">只核人、不核价格</p>
          </div>
          <button type="button" className="modal-close" onClick={onClose} aria-label="关闭"><X size={20} /></button>
        </div>
        <div className="modal-body space-y-3 p-4">
          <div className="flex items-center gap-2">
            <label className="text-xs text-gray-500">核对月份</label>
            <input type="month" value={month} onChange={(e) => { setMonth(e.target.value); setRawHints({}); setRawOpen({}) }} className="rounded border border-gray-300 px-2 py-1 text-sm" />
            <button type="button" onClick={finishCheck} disabled={!result} className="ml-auto rounded bg-green-600 px-3 py-1 text-xs font-medium text-white disabled:bg-gray-300">完成核对</button>
          </div>
          {records.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {records.slice(0, 6).map((r) => (
                <button key={r.month} type="button" onClick={() => setMonth(r.month)} className={`rounded px-2 py-1 text-[11px] ${r.month === month ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-500'}`}>
                  已核 {r.month} @ {new Date(r.checkedAt).toLocaleDateString('zh-CN')} · ✔{r.ok}/🟠{r.mismatch}/🔴{r.sysOnly}/🟡{r.ledgerOnly}
                </button>
              ))}
            </div>
          )}
          <label className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-6 text-sm ${parsing ? 'border-blue-300 text-blue-500' : 'border-gray-300 text-gray-500'}`}>
            {parsing ? '解析中…' : ledger ? '重新上传台账 xlsx' : '上传师傅台账（.xlsx / .xls）'}
            <input type="file" accept=".xlsx,.xls" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) void handleFile(f); e.target.value = '' }} />
          </label>
          {result && (
            <>
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs">
                  <span className="rounded bg-blue-100 px-2 py-1 font-semibold text-blue-700">系统 {sysList.length} 单</span>
                  <span className={`rounded px-2 py-1 font-semibold ${sysList.length === ledgerMonth.length ? 'bg-blue-100 text-blue-700' : 'bg-red-100 text-red-600'}`}>台账 {ledgerMonth.length} 单</span>
                  {sysList.length !== ledgerMonth.length && <span className="font-medium text-orange-600">{sysList.length > ledgerMonth.length ? `台账少 ${sysList.length - ledgerMonth.length} 单` : `系统少 ${ledgerMonth.length - sysList.length} 单`}</span>}
                </div>
                {(aligned ?? []).map((row, i) => (
                  <AlignedRowView key={i} row={row} />
                ))}
              </div>
              <div className="space-y-2">
                <TsvTable
                  title={`🔴 台账少了 ${result.sysOnly.length} 人`}
                  color="text-red-600"
                  rows={result.sysOnly.map((r) => sysRowCells(r.sys))}
                  note="台账里找不到的人——只针对这人回查原始记录"
                  onCopy={() => copyTsv(result.sysOnly.map((r) => sysRowCells(r.sys)), '🔴台账少了清单')}
                  extra={(i) => (
                    <div>
                      <button type="button" onClick={() => toggleRaw(i)} className="flex items-center gap-1 rounded border border-gray-300 px-2 py-0.5 text-[11px] text-gray-600"><Search size={11} />查原始记录</button>
                      {rawOpen[i] && (
                        <div className="mt-1 max-w-md rounded bg-gray-50 p-2 text-[11px] text-gray-600">
                          <p className="mb-1 whitespace-pre-wrap break-all">{rawTextOf(result.sysOnly[i].sys.order)}</p>
                          {(rawHints[i]?.length ?? 0) > 0 ? (
                            <div className="mt-1 rounded border border-red-200 bg-red-50 p-1">
                              <p className="font-medium text-red-600">⚠️ 台账疑似有其人、写法不同（待甲方裁定）</p>
                              {rawHints[i].map((h, j) => (
                                <p key={j} className="mt-1 text-red-500">台账行：{ledgerRowCells(h).join(' | ')}<br /><span className="text-gray-500">系统行：{sysRowCells(result.sysOnly[i].sys).join(' | ')}</span></p>
                              ))}
                            </div>
                          ) : <p className="text-gray-400">台账中未搜到疑似同人，维持「台账少了这人」结论</p>}
                        </div>
                      )}
                    </div>
                  )}
                />
                <TsvTable
                  title={`🟡 系统少了 ${result.ledgerOnly.length} 人`}
                  color="text-yellow-600"
                  rows={result.ledgerOnly.map((r) => ledgerRowCells(r.ledger))}
                  onCopy={() => copyTsv(result.ledgerOnly.map((r) => ledgerRowCells(r.ledger)), '🟡系统少了清单')}
                />
                <TsvTable
                  title={`🟠 信息不符 ${result.mismatch.length} 条`}
                  color="text-orange-500"
                  rows={result.mismatch.map((r) => [...sysRowCells(r.sys), `↔ 台账：${ledgerRowCells(r.ledger).join(' | ')}（${r.reasons.join('、')}）`])}
                  onCopy={() => copyTsv(result.mismatch.map((r) => [...sysRowCells(r.sys), ledgerRowCells(r.ledger).join(' | ')]), '🟠信息不符清单')}
                />
                <TsvTable
                  title={`✔ 对上 ${result.ok.length} 条`}
                  color="text-green-600"
                  rows={result.ok.map((r) => [...sysRowCells(r.sys), `↔ 台账：${ledgerRowCells(r.ledger).join(' | ')}`])}
                  onCopy={() => copyTsv(result.ok.map((r) => sysRowCells(r.sys)), '✔对上清单')}
                />
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
