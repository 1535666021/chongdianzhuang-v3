import { useState } from 'react'
import { addonMaterialsData } from '@/constants/materialData'
import { getAllCostMaterials } from '@/shared/utils/costMaterialsResolver'
import { getAllAddonMaterials } from '@/shared/utils/addonMaterialsResolver'
import { isFreeQuotaMaterial } from '@/constants/package'
import { DEFAULT_PACKAGE_METERS } from '@/shared/utils/orderCalc'
import { Plus, Trash2, Search } from 'lucide-react'
import { useSettingsStore } from '@/stores/settingsStore'
import { getCostMapping } from '@/shared/storage/costMappingStorage'
import AddMaterialsSheet from './AddMaterialsSheet'
import { useToast } from '@/shared/hooks/useToast'
import { useMaterialStore } from '@/stores/materialStore'
import { adaptiveNameFontSize } from '../../order/utils/surveyUtils'
import type { MaterialInput, FixedAuxInput } from '../types/completion'
import type { Material } from '@/types/material' // P0-343：渠道价表候选类型
import { formatCurrency } from '@/shared/utils/format'
import StockTag from '@/shared/components/StockTag'
import { JD_ADDON_MATERIALS } from '@/constants/addonPrice_jd'
import { getMaterialFrequency, sortMaterialsByFrequency } from '@/features/material/hooks/useMaterialFrequency'

interface Props {
  materials: MaterialInput[]
  fixedAux: FixedAuxInput
  onAdd: () => void
  onUpdate: (index: number, updates: Partial<MaterialInput>) => void
  onRemove: (index: number) => void
  onUpdateFixedAux: (updates: Partial<FixedAuxInput>) => void
  showWanbangTemplate?: boolean
  onApplyWanbangTemplate?: () => void
  /** P0-113：挚达/五菱单候选列表仅显示挚达价表22项 */
  showZhidaTemplate?: boolean
  zhidaEcommerce?: boolean // P0-288：挚达电商0米单候选=挚达电商表
  showChangchengTemplate?: boolean // P0-287：长城系（欧拉/坦克）候选=长城表
  /** P0-220：京东（到美）单候选=京东价表（含存储注入条目） */
  showJdTemplate?: boolean
  onApplyJdTemplate?: () => void
  /** P0-217：点击"成本"区请求绑定/改绑（未传=纯展示兼容） */
  onRequestCostBind?: (materialName: string) => void
  /** P0-241件2：添加材料弹窗批量进单（useCompletion.addMaterials）；P0-255：载荷=客户价 */
  onBatchAdd?: (list: { name: string; unit: string; quantity: number; settlementPrice: number }[]) => void
  /** P0-255：当前订单有效品牌（透传批量弹窗，候选=该品牌客户价表） */
  brandName?: string
  /** P0-343：渠道客户价表命中（如「苏宁日产」）——候选/批量弹窗整体换本表，未命中=null 零侵入 */
  channelItems?: Material[] | null
  channelBrand?: string | null
  /** P0-241件1：改价成功后通知父级刷新该行显示价 */
  onPriceChanged?: () => void
}

export function MaterialPicker({ materials, fixedAux, onAdd, onUpdate, onRemove, onUpdateFixedAux, showWanbangTemplate, onApplyWanbangTemplate, showZhidaTemplate, showChangchengTemplate, zhidaEcommerce, showJdTemplate, onApplyJdTemplate, onRequestCostBind, onBatchAdd, brandName, channelItems, channelBrand, onPriceChanged }: Props) {
  const [searchQuery, setSearchQuery] = useState('')
  const [showPicker, setShowPicker] = useState<number | null>(null)
  // P0-241件1：行内改价态 {index, value}；件2：添加材料弹窗
  const [priceEdit, setPriceEdit] = useState<{ index: number; value: string } | null>(null)
  const [showAddSheet, setShowAddSheet] = useState(false)
  const toast = useToast()
  const setCostPrice = useSettingsStore((st) => st.setCostPrice)
  // P0-241件1：行内改价——目标=映射目标条目，无映射=同名条目；确认轻提示"以后所有单都按新价"
  const costEntryOf = (name: string) => {
    const target = getCostMapping(name) || name
    return allCostMaterials.find((m) => m.name === target) || null
  }
  const applyPriceEdit = (index: number, raw: string) => {
    const m = materials[index]
    const entry = costEntryOf(m.name)
    if (!entry) { toast.toast.error('未绑定成本条目，请先点成本区绑定'); return }
    const v = Number(raw)
    if (!Number.isFinite(v) || v < 0) { toast.toast.error('价格必须≥0'); return }
    setCostPrice(entry.id, v) // 价格唯一写入源=成本表（cdz 覆盖层），findCostPrice 唯一来源不动
    toast.toast.success('已改成本表，以后所有单都按新价')
    onUpdate(index, { costPrice: v })
    setPriceEdit(null)
  }

  // P0-113：挚达/五菱单候选=挚达价表（brand键过滤，与万帮同模式）；两判定互斥（品牌词不重叠）
  // P0-128：增项候选=resolver同源（含custom_addon_新增项）；品牌过滤逻辑保留
  const allAddons = getAllAddonMaterials()
  // P0-343：渠道专用价表命中优先（导入版/内置 31 条）；未命中=null 回落原链，未命中单一字不变
  const catalog = channelItems && channelItems.length > 0
    ? channelItems
    : showJdTemplate
    ? JD_ADDON_MATERIALS
    : showWanbangTemplate
      ? allAddons.filter((m) => m.brand === '万帮吉利')
      : showZhidaTemplate
        ? zhidaEcommerce
          ? allAddons.filter((m) => m.brand === '挚达电商')
          : allAddons.filter((m) => m.brand === '挚达/五菱')
        : showChangchengTemplate
          ? allAddons.filter((m) => m.brand === '长城')
          : allAddons
  // P0-255·D：候选按使用频率排序（工具=useMaterialFrequency，禁新写）；搜索过滤后也按频率排再截断
  const frequency = getMaterialFrequency()
  const filtered = searchQuery
    ? sortMaterialsByFrequency(catalog.filter((m) => m.name.includes(searchQuery)), frequency).slice(0, 30)
    : sortMaterialsByFrequency(catalog, frequency).slice(0, 20)

  const selectMaterial = (index: number, material: typeof addonMaterialsData[0]) => {
    onUpdate(index, {
      name: material.name,
      unit: material.unit,
      settlementPrice: material.settlementPrice || 0,
      costPrice: material.costPrice || material.settlementPrice || 0,
      spec: material.brand || '',
    })
    setShowPicker(null)
    setSearchQuery('')
  }

  // P0-126-R1：成本材料候选=resolver同源（含custom_cost_新增项）；订阅store即时重渲染
  useMaterialStore((st) => st.materials)
  const allCostMaterials = getAllCostMaterials()
  // 固定辅材：仍命中底表项（底表在数组前部，find先中；新增项重名不抢占）
  const cable = allCostMaterials.find((m) => m.name === '电缆')
  const pvc = allCostMaterials.find((m) => m.name === 'PVC')
  const breaker = allCostMaterials.find((m) => m.name === '漏保盒')
  const getBreakerCost = (type: string) => allCostMaterials.find(m => m.name === type)?.costPrice || 0
  const pkgMeters = DEFAULT_PACKAGE_METERS

  return (
    <div className="space-y-4">
      {/* 增项材料 */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-sm font-semibold text-gray-700">增项材料</h3>
          <div className="flex items-center gap-2">
            {showWanbangTemplate && onApplyWanbangTemplate && (
              <button
                onClick={onApplyWanbangTemplate}
                className="text-xs text-emerald-700 bg-emerald-50 px-2 py-1 rounded-lg"
              >
                带入万帮增项表
              </button>
            )}
            {showJdTemplate && onApplyJdTemplate && (
              <button
                onClick={onApplyJdTemplate}
                className="text-xs text-blue-700 bg-blue-50 px-2 py-1 rounded-lg"
              >
                带入京东增项表
              </button>
            )}
              <button
                onClick={() => (onBatchAdd ? setShowAddSheet(true) : onAdd())}
                className="flex items-center gap-1 text-xs text-blue-600 bg-blue-50 px-2 py-1 rounded-lg"
              >
                <Plus size={14} /> 添加材料{onBatchAdd ? '（全量·批量）' : ''}
              </button>
          </div>
        </div>

        {materials.length === 0 && (
          <div className="text-center text-gray-400 text-sm py-4">暂无材料</div>
        )}

        {materials.map((m, index) => (
          <div key={m.id} className="bg-gray-50 rounded-lg p-3 space-y-2 mb-2">
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={m.name}
                style={{ fontSize: adaptiveNameFontSize(m.name) }}
                onClick={() => setShowPicker(index)}
                onChange={(e) => onUpdate(index, { name: e.target.value })}
                placeholder="点击选择材料"
                className="flex-1 text-sm border border-gray-200 rounded px-2 py-1.5 bg-white"
              />
              <button onClick={() => onRemove(index)} className="p-1.5 text-red-400 hover:text-red-600">
                <Trash2 size={14} />
              </button>
            </div>

            {showPicker === index && (
              <div className="bg-white border border-gray-200 rounded-lg p-2 shadow-sm">
                <div className="relative mb-2">
                  <Search size={14} className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="搜索材料..."
                    className="w-full pl-7 pr-2 py-1.5 text-xs border border-gray-200 rounded"
                    autoFocus
                  />
                </div>
                <div className="max-h-32 overflow-y-auto space-y-1">
                  {filtered.map((mat) => (
                    <button
                      key={mat.id}
                      onClick={() => selectMaterial(index, mat)}
                      className="w-full text-left text-xs px-2 py-1.5 hover:bg-gray-50 rounded flex justify-between"
                    >
                      <span style={{ minWidth: 0, flexShrink: 1, fontSize: adaptiveNameFontSize(mat.name), wordBreak: 'break-all', whiteSpace: 'normal' }}>{mat.name} {mat.brand || ''}</span>
                      <span className="text-gray-400" style={{ flexShrink: 0 }}>¥{mat.settlementPrice}/{mat.unit}</span>
                    </button>
                  ))}
                  {filtered.length === 0 && <div className="text-xs text-gray-400 text-center py-2">无匹配</div>}
                </div>
              </div>
            )}

            <div className="flex items-center gap-2 text-xs">
              <span className="text-gray-500">客户价: {formatCurrency(m.settlementPrice)}</span>
              <span className="flex items-center gap-1 shrink-0">
                {priceEdit?.index === index ? (
                  <>
                    <input
                      autoFocus
                      type="number"
                      value={priceEdit.value}
                      onChange={(e) => setPriceEdit({ index, value: e.target.value })}
                      className="w-14 text-right border border-blue-300 rounded px-1 py-0.5 text-xs"
                    />
                    <button type="button" className="text-[10px] text-white bg-blue-600 rounded px-1 py-0.5" onClick={() => applyPriceEdit(index, priceEdit.value)}>存</button>
                    <button type="button" className="text-[10px] text-gray-400" onClick={() => setPriceEdit(null)}>×</button>
                  </>
                ) : (
                  <button
                    type="button"
                    className="text-blue-600 underline text-[10px]"
                    title="点价改（写成本表，全局生效）"
                    onClick={() => setPriceEdit({ index, value: String(m.costPrice ?? 0) })}
                  >
                    改价
                  </button>
                )}
              </span>
              {onRequestCostBind ? (
                <button
                  type="button"
                  className="text-gray-500 hover:underline"
                  style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', fontSize: 'inherit', color: 'inherit' }}
                  title="点击绑定/改绑成本"
                  onClick={() => onRequestCostBind(m.name)}
                >
                  成本: {formatCurrency(m.costPrice)}
                </button>
              ) : (
                <span className="text-gray-500">成本: {formatCurrency(m.costPrice)}</span>
              )}
              <input
                type="number"
                value={m.quantity}
                onChange={(e) => onUpdate(index, { quantity: parseFloat(e.target.value) || 0 })}
                className="w-14 text-right border border-gray-200 rounded px-1 py-0.5"
              />
              <span className="text-gray-400">{m.unit}</span>
              <StockTag name={m.name} quantity={m.quantity || 0} />
              {isFreeQuotaMaterial(m.name) && m.quantity > 0 ? (
                <span className="ml-auto font-medium text-green-600">
                  超出{m.quantity - pkgMeters}米 {formatCurrency(Math.max(0, m.quantity - pkgMeters) * m.settlementPrice)}
                </span>
              ) : (
                <span className="ml-auto font-medium text-gray-700">
                  应收{formatCurrency(m.customerSubtotal)}
                </span>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* 固定辅材 */}
      <div className="bg-white rounded-xl border border-gray-200 p-4">
        <h3 className="text-sm font-semibold text-gray-700 mb-3">固定辅材</h3>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs text-gray-500">电缆(米)</label>
            <input
              type="number"
              value={Number(fixedAux.cableMeters) || ''}
              onChange={(e) => onUpdateFixedAux({ cableMeters: parseFloat(e.target.value) || 0 })}
              className="w-full text-sm border border-gray-200 rounded px-2 py-1.5"
            />
            <span className="text-[10px] text-gray-400">成本¥{cable?.costPrice || 16}/米</span>
          </div>
          <div>
            <label className="text-xs text-gray-500">PVC(米)</label>
            <input
              type="number"
              value={Number(fixedAux.pvcMeters) || ''}
              onChange={(e) => onUpdateFixedAux({ pvcMeters: parseFloat(e.target.value) || 0 })}
              className="w-full text-sm border border-gray-200 rounded px-2 py-1.5"
            />
            <span className="text-[10px] text-gray-400">成本¥{pvc?.costPrice || 1}/米</span>
          </div>
          <div>
            <label className="text-xs text-gray-500 flex items-center gap-1">漏保盒
              <button type="button" title="删除=本单没用（重算后账上0；新单默认照常）" onClick={() => onUpdateFixedAux({ breakerCount: 0 })} className="text-gray-300 hover:text-red-500"><Trash2 size={10} /></button>
            </label>
            <div className="w-full text-sm border border-gray-200 rounded px-2 py-1.5 bg-white flex items-center gap-1">
              <input type="number" min={0} value={fixedAux.breakerCount} onChange={(e) => onUpdateFixedAux({ breakerCount: Math.max(0, parseInt(e.target.value) || 0) })} className="w-16 text-right border border-gray-200 rounded px-1 py-0.5 text-xs" />
              <span className="text-gray-700">个</span>
            </div>
            <span className="text-[10px] text-gray-400">成本¥{breaker?.costPrice || 5}/个</span>
          </div>
          <div>
            <label className="text-xs text-gray-500">漏保</label>
            <select
              value={fixedAux.breakerType}
              onChange={(e) => onUpdateFixedAux({ breakerType: e.target.value as 'C25' | 'C40' | 'C40A' | '' })}
              className="w-full text-sm border border-gray-200 rounded px-2 py-1.5"
            >
              <option value="">无（本单没用）</option>
              <option value="C25">C25 (¥{getBreakerCost('C25')})</option>
              <option value="C40">C40 (¥{getBreakerCost('C40')})</option>
              <option value="C40A">C40A (¥{getBreakerCost('C40A')})</option>
            </select>
          </div>
        </div>

        <div className="mt-3 pt-3 border-t border-gray-100">
          <div className="flex justify-between text-xs">
            <span className="text-gray-500">辅材成本合计</span>
            <span className="font-medium text-orange-600">
              {formatCurrency((fixedAux.cableMeters * (cable?.costPrice || 16) + fixedAux.pvcMeters * (pvc?.costPrice || 1) + (breaker?.costPrice || 5) + getBreakerCost(fixedAux.breakerType)))}
            </span>
          </div>
        </div>
      </div>
      {showAddSheet && onBatchAdd && (
        <AddMaterialsSheet
          channelBrand={channelBrand}
          items={channelItems}
          brandName={showZhidaTemplate ? (zhidaEcommerce ? '挚达电商' : '挚达/五菱') : showWanbangTemplate ? '万帮吉利' : showChangchengTemplate ? '长城' : brandName}
          onClose={() => setShowAddSheet(false)}
          onConfirm={(list) => { onBatchAdd?.(list); setShowAddSheet(false) }}
        />
      )}
    </div>
  )
}
