import { useMemo, useState } from 'react'
import CompanyFilter from '@/shared/components/CompanyFilter'
import { useUIStore } from '@/stores/uiStore'
import { companyHit } from '@/shared/utils/company'
import { useNavigate } from 'react-router-dom'
import { FileText } from 'lucide-react'
import { useOrderStore } from '@/stores/orderStore'
import { activeOrders } from '@/features/order/utils/recycleBin'
import PlatformBreakdown from '../components/PlatformBreakdown'
import { DailyBreakdownSection, ProfitBoardSection } from '../components/MonthDetailSections'
import ProfitDetailModal from '../components/ProfitDetailModal'
import LedgerReconcileModal from '../components/LedgerReconcile/LedgerReconcileModal'
import { exportReconciliationCsv } from '@/shared/utils/exportExcel'
import { getCompletedOrderFinancials, getOrderBusinessDate, calcReconciliationProfit, calcActualProfitByPolicy } from '@/shared/utils/orderCalc'
import { formatCurrency } from '@/shared/utils/format'

function getOrderMonth(order: Parameters<typeof getOrderBusinessDate>[0]) {
  return getOrderBusinessDate(order).slice(0, 7)
}

function getAmountFontClass(value: number) {
  const len = Math.floor(Math.abs(value)).toString().length
  if (len <= 3) return 'text-lg'
  if (len <= 5) return 'text-sm'
  return 'text-xs'
}

const ALL_MONTHS = '__ALL__' // P0-252：统计范围「全部」哨兵值（真实年月不可能等于它）

function formatMonth(month: string) {
  const [year, value] = month.split('-')
  return `${year}年${value}月`
}

function Metric({ label, value, color, onClick, amount = true }: { label: string; value: number; color: string; onClick?: () => void; amount?: boolean }) {
  const valueClass = amount ? getAmountFontClass(value) : 'text-lg'
  return <button type="button" onClick={onClick} disabled={!onClick} className={`min-w-0 text-center ${onClick ? 'cursor-pointer' : 'cursor-default'}`}><div className={`mb-1 text-xs text-gray-500 ${onClick ? 'whitespace-nowrap text-[11px]' : ''}`}>{label}</div><div className={`${valueClass} whitespace-nowrap font-bold ${color}`}>{amount ? `${formatCurrency(value)}` : value}</div></button>
}

export default function Statistics() {
  // P0-139-R1：回收站排除
  const orders = activeOrders(useOrderStore((s) => s.orders))
  const navigate = useNavigate()
  const now = new Date()
  const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
  const [selectedMonth, setSelectedMonth] = useState(currentMonth)
  const [detailType, setDetailType] = useState<'reconciliation' | 'actual' | null>(null)
  const [showLedger, setShowLedger] = useState(false)

  const months = useMemo(() => Array.from(new Set([currentMonth, ...orders.map(getOrderMonth)])).sort((a, b) => b.localeCompare(a)), [currentMonth, orders])
  // P0-252：「全部」不按月份过滤，范围=当前 CompanyFilter 数据源 orders（activeOrders）
  const selectedOrders = useMemo(() => selectedMonth === ALL_MONTHS ? orders : orders.filter((order) => getOrderMonth(order) === selectedMonth), [orders, selectedMonth])
  // P0-252：导出/明细弹窗的月份文案——ALL 传「全部」，文件名=对账单_全部.xlsx
  const exportMonth = selectedMonth === ALL_MONTHS ? '全部' : selectedMonth
  const currentCompany = useUIStore((st) => st.currentCompany)
  const completedOrders = useMemo(() => selectedOrders.filter((order) => order.status === '已完成' && companyHit(order, currentCompany)), [selectedOrders, currentCompany])
  const stats = useMemo(() => completedOrders.reduce((total, order) => {
    const financials = getCompletedOrderFinancials(order)
    return {
      orderCount: total.orderCount + 1,
      customerPay: total.customerPay + financials.customerPay, // P0-185-R2：内部合计（增项+安装费）仅留存不屏显，禁称客户付费
      customerPriceTotal: total.customerPriceTotal + financials.customerPrice, // P0-185：客户付费=ΣcustomerPrice（增项，唯一定义）
      netIncome: total.netIncome + financials.customerPrice - Math.abs(financials.platformFee || 0),
      reconciliationProfit: total.reconciliationProfit + calcReconciliationProfit(order),
      actualProfit: total.actualProfit + calcActualProfitByPolicy(order),
      addonCost: total.addonCost + financials.materialCost + (order.laborCost || 0),
    }
  }, { orderCount: 0, customerPay: 0, customerPriceTotal: 0, netIncome: 0, reconciliationProfit: 0, actualProfit: 0, addonCost: 0 }), [completedOrders])
  const averageProfit = stats.orderCount ? stats.actualProfit / stats.orderCount : 0
  const averageAddon = stats.orderCount ? stats.addonCost / stats.orderCount : 0

  return (
    <div className="min-h-screen bg-gray-50 pb-24">
      <div className="sticky top-0 z-10 bg-gray-50 px-4 pb-2 pt-4">
        <h1 className="text-xl font-bold">数据统计</h1>
      <CompanyFilter />
      </div>
      <main className="space-y-4">
        <div className="mx-4 flex justify-center">
          <select aria-label="选择统计月份" value={selectedMonth} onChange={(event) => setSelectedMonth(event.target.value)} className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-700 shadow-sm">
            <option value={ALL_MONTHS}>全部</option>
            {months.map((month) => <option key={month} value={month}>{formatMonth(month)}</option>)}
          </select>
        </div>
        <div className="mx-4 space-y-4 rounded-2xl bg-white p-4 shadow-sm">
          <div className="grid grid-cols-3 gap-4">
            <Metric label="当月完成" value={stats.orderCount} color="text-blue-600" amount={false} />
            <Metric label="客户总付费（增项）" value={stats.customerPriceTotal} color="text-purple-600" />
            <Metric label="扣点后收入" value={stats.netIncome} color="text-purple-600" />
          </div>
          <div className="flex justify-between px-2 text-xs text-gray-400"><span>安装/维修：待数据支撑</span><span>已扣平台点</span></div>
          <div className="grid grid-cols-2 gap-4">
            <Metric label="对账利润（点击查看）" value={stats.reconciliationProfit} color="text-green-600" onClick={() => setDetailType('reconciliation')} />
            <Metric label="实际利润（点击查看）" value={stats.actualProfit} color="text-green-600" onClick={() => setDetailType('actual')} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Metric label="平均利润" value={averageProfit} color="text-green-600" />
            <Metric label="台均增项" value={averageAddon} color="text-blue-600" />
          </div>
          <div className="flex justify-between px-2 text-xs text-gray-400"><span>维修统计：待数据支撑</span><span>勘测统计：待数据支撑</span></div>
          <button type="button" onClick={() => exportReconciliationCsv(selectedOrders, exportMonth)} className="w-full rounded-xl bg-green-600 py-3 text-sm font-medium text-white">导出Excel对账单</button>
          <button type="button" onClick={() => setShowLedger(true)} className="w-full rounded-xl border border-blue-600 py-3 text-sm font-medium text-blue-600">台账对账</button>
        </div>

        {/* P0-153-R1：按天明细 + 逐单盈亏榜（月份下拉联动：共用 completedOrders） */}
        <DailyBreakdownSection orders={completedOrders} rangeLabel={selectedMonth === ALL_MONTHS ? '当前范围' : '该月'} />
        <ProfitBoardSection orders={completedOrders} rangeLabel={selectedMonth === ALL_MONTHS ? '当前范围' : '该月'} />
        <div className="mx-4"><PlatformBreakdown orders={completedOrders} /></div>
        <div className="mx-4"><button onClick={() => navigate('/finance')} className="flex w-full items-center justify-between rounded-xl border border-gray-200 bg-white p-3 transition-colors hover:bg-gray-50"><span className="flex items-center gap-2 text-sm font-medium text-gray-800"><FileText size={16} className="text-blue-600" />查看财务对账</span><span className="text-xs font-medium text-blue-600">进入 →</span></button></div>

      </main>
      {detailType && <ProfitDetailModal month={exportMonth} orders={completedOrders} type={detailType} onClose={() => setDetailType(null)} />}
      {showLedger && <LedgerReconcileModal orders={orders} onClose={() => setShowLedger(false)} />}
    </div>
  )
}
