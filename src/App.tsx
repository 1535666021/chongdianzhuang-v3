import { useAddressAreaStore } from '@/stores/addressAreaStore'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useEffect, useRef } from 'react'
import { orderRepairRepository } from './features/order/repair/repository'
import { purgeExpiredRecycleBin } from './features/order/utils/recycleBin'
import { useOrderStore } from '@/stores/orderStore'
import { runMeterMismatchFix } from '@/shared/dataFix/meterMismatchFix'
import { runDuanKuanBackfillOnce } from '@/shared/dataFix/backfillDuanKuan'
import { runExpectTimeBackfillOnce } from '@/shared/dataFix/backfillExpectTime' // P0-304：期望时间/原始备注存量回填（幂等，同链静默）
import { runBydPlatformBackfill } from '@/shared/dataFix/backfillBydJunsheng' // P0-304-R1：比亚迪均胜平台回填（幂等）
import { runAddressReleaseBackfill } from '@/shared/dataFix/backfillAddressRelease' // P0-304-R1：隔离区自动出区（幂等）
import { companyHit } from '@/shared/utils/company' // P0-265-B
import { runAddressReextract } from '@/shared/dataFix/anqingAddressFix'
import { ROUTES } from '@/routes/route'
import { useVersionCheck, isAllowedNetwork } from '@/shared/hooks/useVersionCheck'
import { useOfflineStatus } from '@/shared/hooks/useOfflineStatus'
import { OfflineIndicator } from '@/shared/components/OfflineIndicator'
import { useToast, ToastContainer, toast } from '@/shared/hooks/useToast'
import { backfillCompanyByDoneDate, cleanExpectPowerPollution, healMissingAppointments, purgeLegacyAppointmentDates } from '@/features/appointment/repository'
import { addKnownPlatform, getKnownPlatforms } from '@/shared/storage/platformStorage'
import { migrateData, migratePowerKw } from '@/shared/storage/dataMigration'
import { runAppointmentRangeMigration } from '@/shared/dataFix/migrateAppointmentRange'
import { runBreakerRowSelfCheck } from '@/shared/dataFix/breakerRowSelfCheckFix'
import { runCableRouteBackfill } from '@/shared/dataFix/cableRouteBackfill' // P0-348：敷设暗路行存量清洗（幂等+备份）
import BottomTabBar from '@/shared/components/BottomTabBar'
import ReleaseNotesBanner from '@/shared/components/ReleaseNotesBanner' // P0-234：更新通知顶部横幅
import { startChangeQueue } from '@/features/settings/lib/changeQueue' // P0-253-4：变更监听防抖打包
import { useUIStore } from '@/stores/uiStore' // P0-265-B

// 导出全局 toast
export { toast }

// P0-217 G1c：启动修复链统一入口——逐 phase try/catch + console.time 计时，末段输出总耗时
async function runStartupMaintenance() {
  const t0 = performance.now()
  const phases: [string, () => void][] = [
    ['migrateData', () => { migrateData() }],
    ['migratePowerKw', () => { const m = migratePowerKw(); if (m) useOrderStore.getState().setOrders(m) }],
    ['purgeLegacyAppointmentDates', () => { purgeLegacyAppointmentDates() }], // P0-229-R1 存量清洗：旧解析器遗留非空 appointmentDate 一律清空（须在 P0-160 自愈之前，先清日期再降级）
    ['cleanExpectPowerPollution', () => { const r = cleanExpectPowerPollution(); if (r.hits.length) console.log(`[启动修复] P0-315 清除 ${r.hits.length} 条功率假预约`, r.hits) }], // P0-315：expect 功率假预约清洗（紧随 R1 清洗段；幂等）
    ['backfillCompanyByDoneDate', () => { backfillCompanyByDoneDate() }], // P0-230-R2 重做：京东平台存量单按完工日三段回填（10/1-11/2→到每家、<10/1→本杨、≥11/3 不动），挂于清洗之后
    ['healMissingAppointments', () => healMissingAppointments()], // P0-160 存量自愈（原 main.tsx 顶层，并入统一入口）
    ['runAppointmentRangeMigration', () => runAppointmentRangeMigration()], // P0-142-R3
    ['repairGroupNoticeNames', () => { orderRepairRepository.repairGroupNoticeNames() }], // P0-123
    ['repairMistakenBrands', () => { orderRepairRepository.repairMistakenBrands() }], // P0-136
    ['repairWailianContacts', () => { orderRepairRepository.repairWailianContacts() }], // P0-138
    ['purgeExpiredRecycleBin', () => purgeExpiredRecycleBin()], // P0-139-R1
    ['repairWanlianFlowOrders', () => { orderRepairRepository.repairWanlianFlowOrders() }], // P0-140-R3
    ['runBreakerRowSelfCheck', () => { runBreakerRowSelfCheck() }], // P0-210 G3
  ]
  for (const [name, fn] of phases) {
    console.time(`[启动修复] ${name}`)
    try { fn() } catch (error) { console.warn(`[启动修复] ${name} 失败（已跳过，不影响其他段）`, error) }
    console.timeEnd(`[启动修复] ${name}`)
    await new Promise((r) => setTimeout(r, 0)) // G1e：phase 间让出主线程
  }
  console.log(`[启动修复] 全部完成，总耗时 ${(performance.now() - t0).toFixed(1)}ms`)
}

// P0-336-R2（甲方12-28令）：uiStore.toast 保底渲染——复制/更新双通道toast的独立可见层（内联样式+高zIndex，零CSS变量依赖）
function GlobalUIToast() {
  const uiToast = useUIStore((s) => s.toast)
  const hideToast = useUIStore((s) => s.hideToast)
  useEffect(() => {
    if (!uiToast) return
    const t = window.setTimeout(hideToast, 2600)
    return () => window.clearTimeout(t)
  }, [uiToast, hideToast])
  if (!uiToast) return null
  const bg = uiToast.type === 'success' ? '#3e8e5a' : uiToast.type === 'error' ? '#bf5340' : 'rgba(43,42,38,0.85)'
  return (
    <div style={{ position: 'fixed', top: '20%', left: '50%', transform: 'translateX(-50%)', zIndex: 999999, background: bg, color: '#fff', padding: '12px 24px', borderRadius: 8, fontSize: 14, boxShadow: '0 6px 20px rgba(0,0,0,0.25)', maxWidth: '80%', pointerEvents: 'auto' }}>
      {uiToast.message}
    </div>
  )
}

export default function App() {
  const location = useLocation()
  const navigate = useNavigate()
  // P0-334：手动链只经设置页版本号行驱动（App 壳零更新 UI / 零自动触发源）
  const versionCheck = useVersionCheck()
  const isOffline = useOfflineStatus()
  const orders = useOrderStore((s) => s.orders)
  const { toast: appToast, toasts, removeToast } = useToast()

  useEffect(() => {
    startChangeQueue()
  }, [])

  // P0-310（甲方 17:20 令）：SW 更新网络门同步——启动 isAllowedNetwork 判定后经 postMessage 同步门值（fire-and-forget）；
  // 回前台再同步（中途可能切流量）；同步失败维持 SW 默认 closed=安全默认。门只挡 SW 更新类网络动作，本地缓存服务任何网络照常用
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return
    const syncGate = async () => {
      try {
        const open = await isAllowedNetwork()
        navigator.serviceWorker.controller?.postMessage({ type: 'SET_UPDATE_GATE', open })
      } catch { /* 维持默认 closed */ }
    }
    void syncGate()
    const onVisible = () => { if (document.visibilityState === 'visible') void syncGate() }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [])

  useEffect(() => {
    // P0-294：首屏渲染完成即移除骨架屏（稳定 id，与路由无关）
    document.getElementById('cdz-splash')?.remove()
  }, [])

  useEffect(() => {
    // P0-299：启动即用全量订单自动学习小区→区映射（零填写；冲突取最近一单）
    useAddressAreaStore.getState().learnFromOrders(useOrderStore.getState().orders)
  }, [])

  useEffect(() => {
    // P0-217 G1b：修复链整体延后到首屏渲染完成后调度（requestIdleCallback 缺省 setTimeout 兜底，禁裸用）
    const schedule = window.requestIdleCallback?.bind(window) ?? ((cb: () => void) => setTimeout(cb, 0))
    schedule(() => setTimeout(() => { void runStartupMaintenance() }, 0))
    // P0-247 件3：米数不一致存量错单自动修正——仅首次进入执行一次（RUN_AT_KEY 幂等），同链调度不阻断首屏；toast 静默报数
    schedule(() => setTimeout(() => {
      const n = runMeterMismatchFix(orders)
      if (n > 0) appToast?.success?.(`已自动修正 ${n} 单成本`)
    }, 0))
    // P0-250 v2 件3（甲方裁示④）：存量从原始记录重跑重新提取地址——首进一次（RUN_AT_KEY 幂等），同链调度；toast 静默报数
    schedule(() => setTimeout(() => {
      const r2 = runAddressReextract(orders)
      if (r2.fixed > 0) appToast?.success?.(`已重新提取 ${r2.fixed} 单地址${r2.otherDirty ? `（另 ${r2.otherDirty} 单其他字段有脏已记日志）` : ''}`)
    }, 0))
    // P0-298-R1：存量订单 D款补抽+广汽丰田品牌补全（MIGRATION_KEY 幂等，同链静默）
    schedule(() => setTimeout(() => {
      const n3 = runDuanKuanBackfillOnce()
      if (n3 > 0) appToast?.success?.(`已补抽 ${n3} 单D款/品牌`)
    }, 0))
    // P0-304：期望安装时间+原始备注存量回填（MIGRATION_KEY 幂等；排在 P0-298-R1 后=时序在 purgeLegacyAppointmentDates 之后，expect 标记豁免清洗）
    schedule(() => setTimeout(() => {
      const n4 = runExpectTimeBackfillOnce()
      if (n4 > 0) appToast?.success?.(`已回填 ${n4} 单期望时间/原始备注`)
    }, 0))
    // P0-304-R1：比亚迪=均胜平台存量回填（幂等：已有平台值的单跳过；识别值优先，缺省均胜）
    schedule(() => setTimeout(() => {
      const n5 = runBydPlatformBackfill()
      if (n5 > 0) appToast?.success?.(`已回填 ${n5} 单比亚迪平台（均胜）`)
    }, 0))
    // P0-304-R1：地址待整理隔离区自动出区（幂等：重跑 rawText 过 sanity 才出区，保守修正空/脏字段）
    schedule(() => setTimeout(() => {
      const n6 = runAddressReleaseBackfill()
      if (n6 > 0) appToast?.success?.(`地址待整理出区 ${n6} 单`)
    }, 0))
    // P0-348：勘测材料行"超米敷设"暗路存量清洗（MIGRATION_KEY 幂等+首跑备份，钱只走距离路）
    schedule(() => setTimeout(() => {
      const n7 = runCableRouteBackfill()
      if (n7 > 0) appToast?.success?.(`已清理 ${n7} 单勘测敷设暗路行`)
    }, 0))
  }, [])

  useEffect(() => {
    const known = getKnownPlatforms()
    orders
      .filter((order) => order.status === '已完成')
      .map((order) => {
        const platformName = order.platformName?.trim()
        return platformName && platformName !== '其他' ? platformName : (order.platform !== '其他' ? order.platform : order.brandName)
      })
      .filter((platform): platform is string => typeof platform === 'string' && platform.length > 0 && !known.includes(platform))
      .forEach(addKnownPlatform)
  }, [orders])

  // P0-326 件1-4 转场方向：render 期比对前后路径（ref 同步，免 effect 二次渲染）；Tab 序靠左=反向（左滑入），其余统一右滑入
  const TAB_ORDER = ['/', '/scheduled', '/completed', '/stats', '/mine']
  const prevPathRef = useRef(location.pathname)
  let routeBack = false
  if (prevPathRef.current !== location.pathname) {
    const pi = TAB_ORDER.indexOf(prevPathRef.current)
    const ci = TAB_ORDER.indexOf(location.pathname)
    routeBack = pi >= 0 && ci >= 0 && ci < pi
    prevPathRef.current = location.pathname
  }
  const currentCompany = useUIStore((st) => st.currentCompany) // P0-265-B：徽章公司口径
  // 底部气泡：首页=当前公司口径总数（P0-265-B），已预约=已预约数（老系统同款红点提示）
  const badgeMap: Record<string, number> = {
    '待办': orders.filter((o) => o.status === '待办').length,
    '已预约': orders.filter((o) => o.status === '已预约').length,
    首页: orders.filter((o) => companyHit(o, currentCompany)).length, // P0-265-B：首页徽章=当前公司口径可见订单总数
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col" data-network={isOffline ? 'offline' : 'online'}>
      {/* 离线状态提示 */}
      <OfflineIndicator />

      {/* Toast 通知 */}
      <ToastContainer toasts={toasts} removeToast={removeToast} />

      {/* P0-336-R2：uiStore 通道独立渲染器（useToast 通道壳内疑似失效时的保底；内联样式零 CSS 依赖，2.6s 自隐） */}
      <GlobalUIToast />

      {/* P0-234：更新通知顶部横幅（已读条数比对，增量提示，非遮罩） */}
      <ReleaseNotesBanner />

      {/* P0-326 件1-4：key=路径强制重挂载跑进场动画；方向由 Tab 顺序判定 */}
      <main className="app-main flex-1 overflow-auto">
        <div key={location.pathname} className={`cdz-route-anim${routeBack ? ' cdz-route-anim--back' : ''}`}>
          <Outlet context={{ versionCheck, toast: appToast }} />
        </div>
      </main>
      {/* P0-173：底部 Tab 栏（抽屉退役；徽章同源=badgeMap；安全区见 .app-tabbar） */}
      <BottomTabBar badgeMap={badgeMap} />
    </div>
  )
}
