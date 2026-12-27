import { useAddressAreaStore } from '@/stores/addressAreaStore'
import { useState } from 'react'
import { useNavigate, useOutletContext } from 'react-router-dom'
import { useVersionCheck } from '@/shared/hooks/useVersionCheck'
import { getShellUpdaterBridge } from '@/shared/shell/updaterBridge' // P0-334：版本号行手动链句柄类型源
import {
  Settings,
  Upload,
  DollarSign,
  Package,
  User,
  Sliders,
  RotateCcw,
  ChevronRight,
  ChevronDown,
  ClipboardList,
  MessageSquare,
  Type,
  List,
  Sparkles,
  MapPin,
  Calculator,
  Vibrate,
  Wrench,
  ShieldCheck,
  Inbox,
  GitCompare,
  Link2,
  Tag,
  KeyRound,
  FileDown,
  FileJson,
  Lock,
  CloudUpload,
  DownloadCloud,
  Scale,
} from 'lucide-react'
import { APP_NAME, APP_VERSION } from '@/constants/common'
import { useSettingsStore } from '@/stores/settingsStore'
import CostSheetManager from '../components/CostSheetManager'
import ExtraItemManager from '../components/ExtraItemManager'
import EngineerInfo from '../components/EngineerInfo'
import RestoreFactory from '../components/RestoreFactory'
import FormPresets from '../components/FormPresets'
import BrandTemplates from '../components/BrandTemplates'
import WatermarkTemplate from '../components/WatermarkTemplate'
import LingpaoTemplate from '../components/LingpaoTemplate'
import ScriptManager from '../components/ScriptManager'
import AmapConfig from '../components/AmapConfig'
import SalaryCalculator from '../components/SalaryCalculator'
import { useOrderStore } from '@/stores/orderStore'
import SubBrandFixTool from '../components/SubBrandFixTool'
import CustomerFeeCleanTool from '../components/CustomerFeeCleanTool'
import BindReconcilePanel from '../components/BindReconcilePanel'
import BrandManager from '../components/BrandManager'
import BackupKeyManager from '../components/BackupKeyManager'
import ExportSyncTool from '../components/ExportSyncTool'
import ExportDataTool from '../components/ExportDataTool'
import ImportDataTool from '../components/ImportDataTool'
import LocalAgeTool from '../components/LocalAgeTool'
import ChangeQueueTool from '../components/ChangeQueueTool'
import RepoUploadTool from '../components/RepoUploadTool'
import ImportRestoreTool from '../components/ImportRestoreTool'
import ReconcileTool from '../components/ReconcileTool'
type SettingSection =
  | 'haptics'
  | 'dupcheck'
  | 'cost'
  | 'addon'
  | 'engineer'
  | 'platform'
  | 'backup'
  | 'reset'
  | 'presets'
  | 'brand'
  | 'watermark'
  | 'lingpao'
  | 'scripts'
  | 'map'
  | 'salary' | 'areaHints'
  | 'subbrandfix' | 'customerfeeclean' | 'quarantine' | 'customBrands' | 'bindReconcile' | 'backupkey' | 'exportsync' | 'localage' | 'changequeue' | 'repoupload' | 'importrestore' | 'reconcile' | 'dualtrack' | 'fullexport' | 'fullimport'
  | null

// P0-299 小区区划：只读展示系统学到的映射 + 纠错（纠错权高于学习；不要求录入）
function AreaHintsPanel() {
  const learned = useAddressAreaStore((s) => s.learned)
  const corrections = useAddressAreaStore((s) => s.corrections)
  const correct = useAddressAreaStore((s) => s.correct)
  const reapply = useAddressAreaStore((s) => s.learnFromOrders)
  const orders = useOrderStore((s) => s.orders)
  const [draft, setDraft] = useState<Record<string, string>>({})
  const cities = [...new Set([...Object.keys(learned), ...Object.keys(corrections)])].sort()
  const corrected = (city: string, c: string) => corrections[city]?.[c]
  return (
    <div className="p-4 space-y-3 text-sm">
      <p className="text-xs text-gray-400">数据全部由系统从历史订单自动学习，只读展示；发现学错可纠错，纠错优先于学习结果。</p>
      <button type="button" className="rounded border border-gray-300 px-3 py-1 text-xs" onClick={() => reapply(orders)}>重新学习一遍（{orders.length} 单）</button>
      {cities.length === 0 && <p className="text-gray-400">暂无学习记录</p>}
      {cities.map((city) => (
        <div key={city} className="rounded-lg border border-gray-200">
          <p className="border-b border-gray-100 px-3 py-2 font-medium text-gray-700">{city}</p>
          {Object.keys({ ...learned[city], ...corrections[city] }).sort().map((c) => (
            <div key={c} className="flex items-center gap-2 border-b border-gray-50 px-3 py-1.5 text-xs last:border-0">
              <span className="flex-1 text-gray-700">{c}</span>
              <span className={corrected(city, c) ? 'font-semibold text-blue-600' : 'text-gray-500'}>
                {corrected(city, c) ?? learned[city]?.[c]?.district}{corrected(city, c) ? '（已纠错）' : ''}
              </span>
              <input
                className="w-24 rounded border border-gray-300 px-1 py-0.5"
                placeholder="纠错为…"
                value={draft[`${city}|${c}`] ?? ''}
                onChange={(e) => setDraft((d) => ({ ...d, [`${city}|${c}`]: e.target.value }))}
              />
              <button
                type="button"
                className="rounded bg-blue-600 px-2 py-0.5 text-white disabled:bg-gray-300"
                disabled={!(draft[`${city}|${c}`] ?? '').trim()}
                onClick={() => { correct(city, c, draft[`${city}|${c}`].trim()); setDraft((d) => ({ ...d, [`${city}|${c}`]: '' })) }}
              >纠错</button>
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}

export default function SettingsPage() {
  // P0-199-R1：隔离箱角标=箱内条数
  const qCount = useOrderStore((s) => s.orders).filter((o) => o.dupQuarantine).length
  // P0-305：对拍差异角标=有差异单数
  const dCount = useOrderStore((s) => s.orders).filter((o) => (o.parseDiff ?? []).length > 0).length
  const [activeSection, setActiveSection] = useState<SettingSection>(null)
  const navigate = useNavigate()
  const hapticsEnabled = useSettingsStore((s) => s.hapticsEnabled)
  const setHapticsEnabled = useSettingsStore((s) => s.setHapticsEnabled)
  // P0-334：手动链整柄（App useVersionCheck 唯一实例）——状态机/进度/确认换版全在 hook 内
  const { versionCheck, toast } = useOutletContext<{ versionCheck: ReturnType<typeof useVersionCheck>; toast: { success: (m: string) => void } }>()
  const menuItems = [
    { id: 'backup' as const, label: '数据导入', icon: Upload, desc: '从老系统导入订单数据' },
    { id: 'dupcheck' as const, label: '订单查重', icon: ShieldCheck, desc: '铁重/疑重扫描与自动清理（数据全程本地）' },
    { id: 'subbrandfix' as const, label: '子品牌价格修正', icon: Wrench, desc: '子品牌价格批量修正（数据全程本地）' },
    { id: 'customerfeeclean' as const, label: '客户付费异常清洗', icon: Wrench, desc: '幽灵实收机械清洗，清单本机过目后执行（P0-328）' },
    { id: 'quarantine' as const, label: `重复隔离箱${qCount > 0 ? `（${qCount}）` : ''}`, icon: Inbox, desc: '录入时静默隔离的重复单（主页零污染）' },
    { id: 'dualtrack' as const, label: `对拍差异${dCount > 0 ? `（${dCount}）` : ''}`, icon: GitCompare, desc: '新轨解析 vs 老轨逐字段对拍（业务永远用老轨值）' },
    { id: 'map' as const, label: '地图配置', icon: MapPin, desc: '高德Key、缩放级别' },
    { id: 'cost' as const, label: '成本表管理', icon: DollarSign, desc: '编辑20项辅材成本价' },
    { id: 'addon' as const, label: '增项表管理', icon: Package, desc: '编辑572项增项材料价格' },
    { id: 'engineer' as const, label: '工程师信息', icon: User, desc: '姓名、电话、收货地址' },
    { id: 'presets' as const, label: '表单预设', icon: ClipboardList, desc: '勘测/完工默认值' },
    { id: 'brand' as const, label: '品牌话术', icon: MessageSquare, desc: '各品牌专用话术模板' },
    { id: 'customBrands' as const, label: '品牌管理', icon: Tag, desc: '手动添加的品牌：查看与删除' },
    { id: 'bindReconcile' as const, label: '绑定对账', icon: Link2, desc: '未绑定增项一次清账' },
    { id: 'backupkey' as const, label: '备份密钥', icon: KeyRound, desc: '生成 age 密钥对：公钥本机保存，私钥只下载一次' },
    { id: 'exportsync' as const, label: '导出同步包', icon: FileDown, desc: '手动导出 JSON 同步包（去重计数）' },
    { id: 'fullexport' as const, label: '导出数据', icon: FileDown, desc: '全量订单 JSON（云同步协议，可分享/下载，换机重装用）' },
    { id: 'fullimport' as const, label: '导入数据', icon: FileJson, desc: '选 JSON 校验合并入库，幂等可重复导入' },
    { id: 'localage' as const, label: '本地加解密', icon: Lock, desc: 'age 加密解密同步包（断网可用）' },
    { id: 'changequeue' as const, label: '变更队列', icon: Inbox, desc: '订单变更 30 秒防抖打包今日密文包' },
    { id: 'repoupload' as const, label: '私仓上传', icon: CloudUpload, desc: '上传今日密文包（base+today 两份）' },
    { id: 'importrestore' as const, label: '导入恢复', icon: DownloadCloud, desc: '私仓拉密文本地解密恢复（冲突人工处理）' },
    { id: 'reconcile' as const, label: '本地对账', icon: Scale, desc: '会计账单×系统订单导入比对（零网络）' },
    { id: 'watermark' as const, label: '水印设置', icon: Type, desc: '图片水印文字配置' },
    { id: 'lingpao' as const, label: '零跑模板', icon: List, desc: '零跑品牌增项模板' },
    { id: 'scripts' as const, label: '话术生成', icon: Sparkles, desc: '品牌话术模板管理' },
    { id: 'salary' as const, label: '工资计算器', icon: Calculator, desc: '快速估算单笔订单工资' },
    { id: 'areaHints' as const, label: '小区区划', icon: MapPin, desc: '系统自动学习小区→区映射，可纠错（不要求录入）' },
    { id: 'haptics' as const, label: '触感反馈', icon: Vibrate, desc: '复制/删除/预约成功轻震' },
    { id: 'reset' as const, label: '恢复出厂设置', icon: RotateCcw, desc: '清空所有本地数据' },
  ] as const

  const handleItemClick = (id: SettingSection) => {
    if (id === 'haptics') { setHapticsEnabled(!hapticsEnabled); return } // P0-146：行内开关，不进子面板
    if (id === 'backup') {
      navigate('/settings/backup')
      return
    }
    // P0-196-R2：订单查重独立页
    if (id === 'dupcheck') {
      navigate('/settings/dupcheck')
      return
    }
    if (id === 'quarantine') {
      navigate('/settings/quarantine')
      return
    }
    // P0-305：双轨对拍差异独立页
    if (id === 'dualtrack') {
      navigate('/settings/parse-diff')
      return
    }
    if (id === activeSection) {
      setActiveSection(null)
    } else {
      setActiveSection(id)
    }
  }

  const renderSection = () => {
    switch (activeSection) {
      case 'cost':
        return <CostSheetManager />
      case 'addon':
        return <ExtraItemManager />
      case 'engineer':
        return <EngineerInfo />
      case 'presets':
        return <FormPresets />
      case 'brand':
        return <BrandTemplates />
      case 'customBrands':
        return <BrandManager />
      case 'bindReconcile':
        return <BindReconcilePanel />
      case 'backupkey':
        return <BackupKeyManager />
      case 'exportsync':
        return <ExportSyncTool />
      case 'fullexport':
        return <ExportDataTool />
      case 'fullimport':
        return <ImportDataTool />
      case 'localage':
        return <LocalAgeTool />
      case 'changequeue':
        return <ChangeQueueTool />
      case 'repoupload':
        return <RepoUploadTool />
      case 'importrestore':
        return <ImportRestoreTool />
      case 'reconcile':
        return <ReconcileTool />
      case 'watermark':
        return <WatermarkTemplate />
      case 'lingpao':
        return <LingpaoTemplate />
      case 'scripts':
        return <ScriptManager />
      case 'map':
        return <AmapConfig />
      case 'areaHints':
        return <AreaHintsPanel />
      case 'salary':
        return <SalaryCalculator />
      case 'subbrandfix':
        return <SubBrandFixTool />
      case 'customerfeeclean':
        return <CustomerFeeCleanTool />
      case 'reset':
        return <RestoreFactory />
      default:
        return null
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-20">
      <div className="bg-white px-4 py-3 shadow-sm sticky top-0 z-10">
        <h1 className="text-lg font-bold text-gray-800">设置</h1>
      </div>

      <div className="px-4 py-3 space-y-2">
        {menuItems.map((item) => {
          const isActive = activeSection === item.id
          const Icon = item.icon

          return (
            <div key={item.id}>
              <button
                onClick={() => handleItemClick(item.id)}
                className={`w-full flex items-center justify-between p-3 rounded-xl text-left transition-colors ${
                  isActive
                    ? 'bg-blue-50 border border-blue-200'
                    : 'bg-white border border-gray-100 hover:bg-gray-50'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-9 h-9 rounded-lg flex items-center justify-center ${
                      isActive ? 'bg-blue-100' : 'bg-gray-100'
                    }`}
                  >
                    <Icon
                      size={18}
                      className={isActive ? 'text-blue-600' : 'text-gray-500'}
                    />
                  </div>
                  <div>
                    <div
                      className={`text-sm font-medium ${
                        isActive ? 'text-blue-700' : 'text-gray-700'
                      }`}
                    >
                      {item.label}
                    </div>
                    <div className="text-xs text-gray-400">{item.desc}</div>
                  </div>
                </div>
                {item.id === 'haptics' ? (
                  <span className={`text-xs font-medium px-2 py-1 rounded-full ${hapticsEnabled ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-400'}`}>{hapticsEnabled ? '开' : '关'}</span>
                ) : isActive ? (
                  <ChevronDown size={16} className="text-blue-500" />
                ) : (
                  <ChevronRight size={16} className="text-gray-400" />
                )}
              </button>

              {isActive && (
                <div className="mt-1 mx-1">
                  {renderSection()}
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* 甲方12-27直令：「关于」卡片拆除——原关于面板整体平移至设置页最底部（仅移动零改动；构建时间灰字行按令删除显示，该常量在 constants 后台保留） */}
      <div className="px-4 pt-6 pb-4 text-center space-y-2">
        {/* 甲方12-27直令：APP徽标仅壳内显示——桥由壳注入=真APP；网页版无桥自动隐藏，便于截图一眼分辨运行端 */}
        {getShellUpdaterBridge() && (
          <span className="inline-block px-3 py-1 rounded-full bg-green-600 text-white text-xs font-bold tracking-widest">APP · 壳内运行</span>
        )}
        <div className="w-16 h-16 rounded-2xl bg-blue-500 flex items-center justify-center mx-auto mb-3">
          <Settings size={28} className="text-white" />
        </div>
        <h3 className="text-lg font-bold text-gray-800">{APP_NAME}</h3>
        {/* P0-334：版本号行=唯一更新入口（行内态：检查中... / 下载中 X% (done/total) / 已就绪再点确认 / 下载失败点重试） */}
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
        {/* 甲方12-27 13:01直令：下载中可视化进度条——绿色细条跟随行内百分比（纯显示层，更新链零改动） */}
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
    </div>
  )
}
