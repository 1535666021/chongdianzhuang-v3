import { HashRouter, Routes, Route } from 'react-router-dom'
import { RoutePath } from './route'
import App from '@/App'
import { ErrorBoundary } from '@/shared/components/ErrorBoundary'
// P0-301（甲方12-21令）：全量打包回滚懒加载——四页面静态 import，离线全 Tab 秒开
import OrderList from '@/features/order/pages/OrderList'
import OrderDetail from '@/features/order/pages/OrderDetail'
import OrderForm from '@/features/order/pages/OrderForm'
import BatchParser from '@/features/batchParser/pages/BatchParser'

import MaterialList from '@/features/material/pages/MaterialList' // P0-301 全量打包（甲方令：离线任何页面秒开）
import Statistics from '@/features/statistics/pages/Statistics' // P0-301 全量打包（甲方令：离线任何页面秒开）
import SettingsPage from '@/features/settings/pages/SettingsPage' // P0-301 全量打包（甲方令：离线任何页面秒开）
import MinePage from '@/features/settings/pages/MinePage' // P0-301 全量打包（甲方令：离线任何页面秒开）
import DupCheckPage from '@/features/settings/pages/DupCheckPage' // P0-301 全量打包（甲方令：离线任何页面秒开）
import DupQuarantinePage from '@/features/settings/pages/DupQuarantinePage' // P0-301 全量打包（甲方令：离线任何页面秒开）
import ParseDiffPage from '@/features/settings/pages/ParseDiffPage' // P0-305 全量打包（与 P0-301 同口径）
import FinancePage from '@/features/finance/pages/FinancePage' // P0-301 全量打包（甲方令：离线任何页面秒开）
import OrderComplete from '@/features/order/pages/OrderComplete' // P0-301 全量打包（甲方令：离线任何页面秒开）
import RecycleBinPage from '@/features/order/pages/RecycleBinPage' // P0-301 全量打包（甲方令：离线任何页面秒开）
import OrderSurvey from '@/features/order/pages/OrderSurvey' // P0-301 全量打包（甲方令：离线任何页面秒开）
import BackupImport from '@/features/settings/components/BackupImport' // P0-301 全量打包（甲方令：离线任何页面秒开）
import InventoryPage from '@/features/material/pages/InventoryPage' // P0-301 全量打包（甲方令：离线任何页面秒开）

function LoadingFallback() {
  return <div className="p-4 text-center text-gray-400">加载中...</div>
}

export default function AppRoutes() {
  return (
    <HashRouter>
      <ErrorBoundary>
        <Routes>
          <Route path="/" element={<App />}>
            <Route index element={<OrderList key="todo" fixedStatus="待办" allowTrash />} />
            <Route path={RoutePath.SCHEDULED} element={<OrderList key="scheduled" fixedStatus="已预约" />} />
            <Route path={RoutePath.COMPLETED} element={<OrderList key="completed" fixedStatus="已完成" />} />
            <Route path="orders/:id" element={<OrderDetail />} />
            <Route path="order/new" element={<OrderForm />} />
            <Route path="order/edit/:id" element={<OrderForm />} />
            <Route
              path="order/complete/:id"
              element={
                  <OrderComplete />
              }
            />
            <Route
              path="order/survey/:id"
              element={
                  <OrderSurvey />
              }
            />
            <Route path="batch-parser" element={<BatchParser />} />
            <Route
              path={RoutePath.MATERIALS}
              element={
                  <MaterialList />
              }
            />
            <Route
              path={RoutePath.STATS}
              element={
                  <Statistics />
              }
            />
            <Route
              path="/finance"
              element={
                  <FinancePage />
              }
            />
            <Route
              path="/inventory"
              element={
                  <InventoryPage />
              }
            />
            <Route
              path={RoutePath.MINE}
              element={
                  <MinePage />
              }
            />
            <Route
              path="/settings/dupcheck"
              element={
                  <DupCheckPage />
              }
            />
            <Route
              path="/settings/quarantine"
              element={
                  <DupQuarantinePage />
              }
            />
            <Route
              path="/settings/parse-diff"
              element={
                  <ParseDiffPage />
              }
            />
            <Route
              path={RoutePath.SETTINGS}
              element={
                  <SettingsPage />
              }
            />
            <Route
              path="settings/backup"
              element={
                  <BackupImport />
              }
            />
          </Route>
                  <Route
                    path="/recycle"
                    element={
                        <RecycleBinPage />
                    }
                  />
        </Routes>
      </ErrorBoundary>
    </HashRouter>
  )
}
