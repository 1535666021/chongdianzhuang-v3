import { useNavigate, useOutletContext } from 'react-router-dom'
import { useState } from 'react'
import { History, Package, Settings } from 'lucide-react'
import { RELEASE_NOTES } from '@/constants/releaseNotes'
import { useVersionCheck } from '@/shared/hooks/useVersionCheck'
import { getShellUpdaterBridge } from '@/shared/shell/updaterBridge'
import { APP_NAME, APP_VERSION } from '@/constants/common'
import { RoutePath } from '@/routes/route'

/** P0-173「我的」页：材料领用/设置入口（抽屉退役后迁入）；P0-233：追加更新记录（本页弹层，不走路由） */
export default function MinePage() {
  const navigate = useNavigate()
  const { versionCheck, toast } = useOutletContext<{ versionCheck: ReturnType<typeof useVersionCheck>; toast: { success: (m: string) => void } }>()
  const [showNotes, setShowNotes] = useState(false)
  const entries = [
    { label: '材料领用', desc: '材料库存与领用登记', Icon: Package, path: RoutePath.MATERIALS },
    { label: '设置', desc: '话术模板 / 数据修正 / 备份', Icon: Settings, path: RoutePath.SETTINGS },
    { label: '更新记录', desc: '每次更新内容', Icon: History, path: null },
  ]
  return (
    <div className="min-h-full bg-gray-50">
      <div className="px-4 pt-8 pb-4 text-center">
        <div className="w-16 h-16 mx-auto rounded-full bg-blue-100 flex items-center justify-center text-blue-500 text-xl font-bold">
          桩
        </div>
        <p className="mt-2 text-sm text-gray-500">充电桩订单助手</p>
      </div>
      <div className="px-4 space-y-3">
        {entries.map(({ label, desc, Icon, path }) => (
          <button
            key={path}
            type="button"
            onClick={() => (path ? navigate(path) : setShowNotes(true))}
            className="w-full flex items-center gap-3 bg-white rounded-xl px-4 py-4 shadow-sm active:bg-gray-50"
          >
            <span className="w-10 h-10 rounded-lg bg-blue-50 flex items-center justify-center text-blue-500">
              <Icon size={20} />
            </span>
            <span className="flex-1 text-left">
              <span className="block text-sm font-medium text-gray-900">{label}</span>
              <span className="block text-xs text-gray-400 mt-0.5">{desc}</span>
            </span>
            <span className="text-gray-300">›</span>
          </button>
        ))}
      </div>

      {/* 甲方12-27 18:20直令：关于信息块从设置页移至「我的」页底部（原面板整体平移；版本号=唯一更新入口，P0-334/335 链零改动） */}
      <div className="px-4 pt-6 pb-4 text-center space-y-2">
        {/* 甲方12-27直令：APP徽标仅壳内显示——桥由壳注入=真APP；网页版无桥自动隐藏，便于截图一眼分辨运行端 */}
        {getShellUpdaterBridge() && (
          <span className="inline-block px-3 py-1 rounded-full bg-green-600 text-white text-xs font-bold tracking-widest">APP · 壳内运行</span>
        )}
        <div className="w-16 h-16 rounded-2xl bg-blue-500 flex items-center justify-center mx-auto mb-3">
          <Settings size={28} className="text-white" />
        </div>
        <h3 className="text-lg font-bold text-gray-800">{APP_NAME}</h3>
        {/* P0-334：版本号行=唯一更新入口（行内态：检查中... / 下载中 X% / 已就绪再点确认 / 下载失败点重试） */}
        <button type="button" onClick={() => void (async () => { if (!(await versionCheck.handleVersionRowClick())) toast.success('当前已是最新版本') })()} style={{ color: 'var(--color-primary)', textDecoration: 'underline' }}>
          {versionCheck.phase === 'checking' ? '检查中...'
            : versionCheck.phase === 'downloading'
              ? (versionCheck.progress && versionCheck.progress.total > 0
                ? `下载中 ${Math.round((versionCheck.progress.done / versionCheck.progress.total) * 100)}% (${versionCheck.progress.done}/${versionCheck.progress.total})`
                : (versionCheck.latest ? `发现新版本 v${versionCheck.latest.version}，下载中...` : '下载中...'))
              : versionCheck.phase === 'ready'
                ? `v${versionCheck.latest?.version} 已就绪，再点一次确认换版`
                : versionCheck.phase === 'failed'
                  ? '下载失败，点重试'
                  : `版本 v${APP_VERSION}`}
        </button>
        {/* 甲方12-27 13:01直令：下载中可视化进度条——绿色细条跟随行内百分比（纯显示层） */}
        {versionCheck.phase === 'downloading' && versionCheck.progress && versionCheck.progress.total > 0 && (
          <div className="mx-auto w-56 h-1.5 rounded-full bg-gray-200 overflow-hidden">
            <div
              className="h-full rounded-full bg-green-500 transition-all duration-300"
              style={{ width: `${Math.min(100, Math.round((versionCheck.progress.done / versionCheck.progress.total) * 100))}%` }}
            />
          </div>
        )}
        <p className="text-xs text-gray-400 mt-4">专为充电桩安装工打造</p>
      </div>

      {/* P0-233：更新记录弹层——列出全部 RELEASE_NOTES（新在上），点遮罩或关闭键退出 */}
      {showNotes && (
        <div
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}
          onClick={() => setShowNotes(false)}
        >
          <div
            style={{ background: '#fff', borderRadius: 12, padding: '16px 20px', maxWidth: 360, width: '88%', maxHeight: '70vh', overflow: 'auto' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ fontSize: 16, fontWeight: 600, marginBottom: 8 }}>更新记录</div>
            <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, lineHeight: 1.8, color: '#374151' }}>
              {RELEASE_NOTES.map((n, i) => (
                <li key={i}>{n}</li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() => setShowNotes(false)}
              style={{ marginTop: 12, width: '100%', padding: '8px 0', borderRadius: 8, border: 'none', background: '#2563eb', color: '#fff', fontSize: 14 }}
            >
              关闭
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
