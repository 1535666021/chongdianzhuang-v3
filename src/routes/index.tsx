import { lazy, Suspense } from 'react'
import { HashRouter, Routes, Route } from 'react-router-dom'
import { RoutePath } from './route'
import App from '@/App'
import { ErrorBoundary } from '@/shared/components/ErrorBoundary'
// P0-296 首屏瘦身：四页面静态 import 全转 lazy（原 L8-11，全量进主包致首屏 1MB）
const OrderList = lazy(() => import('@/features/order/pages/OrderList'))
const OrderDetail = lazy(() => import('@/features/order/pages/OrderDetail'))
const OrderForm = lazy(() => import('@/features/order/pages/OrderForm'))
const BatchParser = lazy(() => import('@/features/batchParser/pages/BatchParser'))

const MaterialList = lazy(() => import('@/features/material/pages/MaterialList'))
const Statistics = lazy(() => import('@/features/statistics/pages/Statistics'))
const SettingsPage = lazy(() => import('@/features/settings/pages/SettingsPage'))
const MinePage = lazy(() => import('@/features/settings/pages/MinePage'))
const DupCheckPage = lazy(() => import('@/features/settings/pages/DupCheckPage'))
const DupQuarantinePage = lazy(() => import('@/features/settings/pages/DupQuarantinePage'))
const FinancePage = lazy(() => import('@/features/finance/pages/FinancePage'))
const OrderComplete = lazy(() => import('@/features/order/pages/OrderComplete'))
const RecycleBinPage = lazy(() => import('@/features/order/pages/RecycleBinPage'))
const OrderSurvey = lazy(() => import('@/features/order/pages/OrderSurvey'))
const BackupImport = lazy(() => import('@/features/settings/components/BackupImport'))
const InventoryPage = lazy(() => import('@/features/material/pages/InventoryPage'))

function LoadingFallback() {
  return <div className="p-4 text-center text-gray-400">加载中...</div>
}

export default function AppRoutes() {
  return (
    <HashRouter>
      <ErrorBoundary>
        <Routes>
          <Route path="/" element={<App />}>
            <Route index element={<Suspense fallback={<LoadingFallback />}><OrderList key="todo" fixedStatus="待办" allowTrash /></Suspense>} />
            <Route path={RoutePath.SCHEDULED} element={<Suspense fallback={<LoadingFallback />}><OrderList key="scheduled" fixedStatus="已预约" /></Suspense>} />
            <Route path={RoutePath.COMPLETED} element={<Suspense fallback={<LoadingFallback />}><OrderList key="completed" fixedStatus="已完成" /></Suspense>} />
            <Route path="orders/:id" element={<Suspense fallback={<LoadingFallback />}><OrderDetail /></Suspense>} />
            <Route path="order/new" element={<Suspense fallback={<LoadingFallback />}><OrderForm /></Suspense>} />
            <Route path="order/edit/:id" element={<Suspense fallback={<LoadingFallback />}><OrderForm /></Suspense>} />
            <Route
              path="order/complete/:id"
              element={
                <Suspense fallback={<LoadingFallback />}>
                  <OrderComplete />
                </Suspense>
              }
            />
            <Route
              path="order/survey/:id"
              element={
                <Suspense fallback={<LoadingFallback />}>
                  <OrderSurvey />
                </Suspense>
              }
            />
            <Route path="batch-parser" element={<Suspense fallback={<LoadingFallback />}><BatchParser /></Suspense>} />
            <Route
              path={RoutePath.MATERIALS}
              element={
                <Suspense fallback={<LoadingFallback />}>
                  <MaterialList />
                </Suspense>
              }
            />
            <Route
              path={RoutePath.STATS}
              element={
                <Suspense fallback={<LoadingFallback />}>
                  <Statistics />
                </Suspense>
              }
            />
            <Route
              path="/finance"
              element={
                <Suspense fallback={<LoadingFallback />}>
                  <FinancePage />
                </Suspense>
              }
            />
            <Route
              path="/inventory"
              element={
                <Suspense fallback={<LoadingFallback />}>
                  <InventoryPage />
                </Suspense>
              }
            />
            <Route
              path={RoutePath.MINE}
              element={
                <Suspense fallback={<LoadingFallback />}>
                  <MinePage />
                </Suspense>
              }
            />
            <Route
              path="/settings/dupcheck"
              element={
                <Suspense fallback={<LoadingFallback />}>
                  <DupCheckPage />
                </Suspense>
              }
            />
            <Route
              path="/settings/quarantine"
              element={
                <Suspense fallback={<LoadingFallback />}>
                  <DupQuarantinePage />
                </Suspense>
              }
            />
            <Route
              path={RoutePath.SETTINGS}
              element={
                <Suspense fallback={<LoadingFallback />}>
                  <SettingsPage />
                </Suspense>
              }
            />
            <Route
              path="settings/backup"
              element={
                <Suspense fallback={<LoadingFallback />}>
                  <BackupImport />
                </Suspense>
              }
            />
          </Route>
                  <Route
                    path="/recycle"
                    element={
                      <Suspense fallback={<LoadingFallback />}>
                        <RecycleBinPage />
                      </Suspense>
                    }
                  />
        </Routes>
      </ErrorBoundary>
    </HashRouter>
  )
}
