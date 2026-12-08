import { useState } from 'react'
import { Building2, Check, Ruler, ShoppingCart, Tag, X, Zap } from 'lucide-react'
import type { Order } from '@/types'
import { useOrderStore } from '@/stores/orderStore'
import { resolveCompany } from '@/shared/utils/company'
import { toast } from '@/shared/hooks/useToast'
import { INSTALL_TYPE_COLORS } from '@/constants/order'
import { getBrandLabel } from '@/constants/brands'
import { getPlatformLabel } from '@/constants/platforms'
import { getPowerLabel, POWER_OPTIONS } from '@/constants/power'
import { effectiveRestock, isInstallOrder } from '../restock'
import { isWanbangGeelyOrder } from '@/constants/addonPrice_wanbang_geely'
import { DEFAULT_GEELY_POWER_KW } from '@/constants/brands'

interface OrderCardTagsProps {
  order: Order
  onEditPlatform?: (order: Order) => void
  onPowerChange: (powerKw: string) => void
  onRestockToggle?: (status: 'needed' | 'done') => void
  /** P0-156：套餐米数就地编辑保存（''=清字段回落品牌默认） */
  onPackageMetersSave?: (value: string) => void
  /** P0-165-R8：出差就地切换（true=出差橙态/false=不出差灰态） */
  onTripToggle?: (isTrip: boolean) => void
  /** P0-201-R2：品牌缺失槽点击编辑（OrderList 层品牌选择器） */
  onEditBrand?: (order: Order) => void
  hideBrand?: boolean // P0-276：已完成页隐藏品牌胶囊（甲方口径）
}

export default function OrderCardTags({ order, onEditPlatform, onPowerChange, onRestockToggle, onPackageMetersSave, onTripToggle, onEditBrand, hideBrand }: OrderCardTagsProps) {
  const powerKw = order.powerKw?.toString().match(/\d+(?:\.\d+)?/)?.[0]
  const installType = order.installType || '其他'
  const typeColors = INSTALL_TYPE_COLORS[installType] || INSTALL_TYPE_COLORS['其他'] // P0-201-R3：恢复防御回退（脏值不白屏）
  // P0-201-R2：五固定槽缺失判定；米数红胶囊点击唤就地编辑（initialEditing swap）
  const slots = tagSlotStates(order)
  const [metersEditing, setMetersEditing] = useState(false)
  const [powerEditing, setPowerEditing] = useState(false)
  const missingStyle: React.CSSProperties = { background: '#fff', color: '#dc2626', border: '1px solid #dc2626', cursor: 'pointer' }
  return (
    <div className="order-card__tags">
      {/* ===== 固定槽位顺序：品牌｜功率｜米数｜平台｜已补桩；缺失=白底红字红框胶囊，点击唤同槽既有编辑入口 ===== */}
      {!hideBrand && (slots.brand ? (
        <BrandTag brand={order.brandName} />
      ) : (
        <span className="order-card__tag" style={missingStyle} title="缺品牌，点击选择"
          onClick={(event) => { event.stopPropagation(); onEditBrand?.(order) }}>缺 品牌</span>
      ))}
      {powerEditing ? (
        <PowerTag order={order} initialEditing onPowerChange={(v) => { setPowerEditing(false); onPowerChange?.(v) }} onCancel={() => setPowerEditing(false)} />
      ) : slots.power ? (
        <PowerTag order={order} onPowerChange={onPowerChange} />
      ) : (
        <span className="order-card__tag" style={missingStyle} title="缺功率，点击选择"
          onClick={(event) => { event.stopPropagation(); setPowerEditing(true) }}>缺 功率</span>
      )}
      {metersEditing ? (
        <PackageMetersTag value={order.packageMeters ?? ''} initialEditing onSave={(v) => { setMetersEditing(false); onPackageMetersSave?.(v) }} onCancel={() => setMetersEditing(false)} />
      ) : slots.meters ? (
        <PackageMetersTag value={order.packageMeters ?? ''} onSave={onPackageMetersSave} />
      ) : (
        <span className="order-card__tag" style={missingStyle} title="缺米数，点击填写"
          onClick={(event) => { event.stopPropagation(); setMetersEditing(true) }}>缺 米数</span>
      )}
      {slots.platform ? (
        <PlatformTag order={order} onEditPlatform={onEditPlatform} />
      ) : (
        <span className="order-card__tag" style={missingStyle} title="缺平台，点击选择"
          onClick={(event) => { event.stopPropagation(); onEditPlatform?.(order) }}>缺 平台</span>
      )}
      {order.status === '待办' && (effectiveRestock(order) === 'needed' ? (
        <span className="order-card__tag order-card__tag--pile" title="点击标记为已补桩"
          onClick={(event) => { event.stopPropagation(); onRestockToggle?.('done') }}>需补桩</span>
      ) : effectiveRestock(order) === 'done' ? (
        <span className="order-card__tag order-card__tag--restock-done" title="点击打回需补桩"
          onClick={(event) => { event.stopPropagation(); onRestockToggle?.('needed') }}>已补桩</span>
      ) : (
        <span className="order-card__tag" style={missingStyle} title="缺补桩标记，点击标记已补桩"
          onClick={(event) => { event.stopPropagation(); onRestockToggle?.('done') }}>缺 已补桩</span>
      ))}
      {/* 出差/安装类型=固定槽位表外，保持原渲染（尾附） */}
      <span
        className={`order-card__tag ${order.isBusinessTrip === true ? '' : 'order-card__tag--meters'}`}
        style={order.isBusinessTrip === true ? { backgroundColor: '#f97316', color: '#fff', cursor: 'pointer' } : { cursor: 'pointer', borderStyle: 'dashed' }}
        title={order.isBusinessTrip === true ? '点击切回不出差' : '点击标记出差（免扣点+补助30/台）'}
        onClick={(event) => { event.stopPropagation(); onTripToggle?.(order.isBusinessTrip !== true) }}
      >{order.isBusinessTrip === true ? '出差' : '不出差'}</span>
      {installType !== '其他' && <span className="order-card__tag" style={{ backgroundColor: typeColors.bg, color: typeColors.text }}><Tag size={10} />{installType}</span>}
      {/* P0-218 任务4：待补态标（无字段块原文保留，可编辑补齐） */}
      {order.status === '待补' && <span className="order-card__tag" style={{ backgroundColor: '#fef3c7', color: '#b45309' }}><Tag size={10} />待补</span>}
      {/* P0-216→P0-218 任务5：公司胶囊放开到全量订单（交互零改动：未完成可点浮层，已完成只读） */}
      <CompanyCapsule order={order} />
    </div>
  )
}
/** P0-201-R3：功率"有值"判定与渲染同源（禁两处各写一份）——含万邦吉利默认功率兜底链。 */
export function resolveShownPowerKw(order: Order): string {
  if (order.powerKw) return order.powerKw
  return isWanbangGeelyOrder(order.brandName, order.platformName || order.platform, order.rawText) ? DEFAULT_GEELY_POWER_KW : ''
}

/** P0-201-R2：五固定槽缺失判定（品牌/功率/米数/平台/已补桩）。geelyDefault 功率显示默认标签=非缺失；非待办无补桩槽。 */
/** P0-210 G5：槽位填充判定——值 trim 后精确等值'其他'一律视为缺槽（品牌/功率/米数/平台四槽同口径） */
const isSlotFilled = (v: unknown): boolean => {
  const s = String(v ?? '').trim()
  return s !== '' && s !== '其他'
}

export function tagSlotStates(order: Order): { brand: boolean; power: boolean; meters: boolean; platform: boolean; restock: boolean } {
  const brand = isSlotFilled(order.brandName) // P0-210 G5：'其他'→缺槽
  const power = isSlotFilled(resolveShownPowerKw(order)) // P0-201-R3：与 PowerTag 渲染同源（含万邦吉利兜底）；G5：'其他'→缺槽
  const meters = isSlotFilled(order.packageMeters ?? '') // P0-210 G5：'其他'→缺槽
  const platform = isSlotFilled(order.platformName || order.platform) // P0-210 G5：'其他'→缺槽
  const restock = order.status !== '待办' || !!order.restockStatus
  return { brand, power, meters, platform, restock }
}

function PackageMetersTag({ value, onSave, initialEditing = false, onCancel }: { value: string; onSave?: (value: string) => void; initialEditing?: boolean; onCancel?: () => void }) {
  const [editing, setEditing] = useState(initialEditing)
  const [draft, setDraft] = useState('')
  const [invalid, setInvalid] = useState(false)

  const commit = () => {
    const pkg = draft.trim()
    if (pkg) {
      const n = Number(pkg)
      if (!Number.isFinite(n) || n < 0) {
        setInvalid(true)
        toast.error('套餐米数须为正数，或留空按品牌默认')
        return
      }
    }
    onSave?.(pkg)
    setEditing(false)
    setInvalid(false)
  }
  const cancel = () => { setEditing(false); setInvalid(false); onCancel?.() } // P0-201-R3：取消复位外部编辑态（红胶囊重现）
  // P0-271：0米胶囊醒目化——套餐米数精确等于0时红底白字（仅等于0触发，负数/空/其它值不变）
  const zeroNum = Number(value)
  const isZero = value !== '' && Number.isFinite(zeroNum) && zeroNum === 0

  if (!editing) {
    return (
      <span
        className="order-card__tag order-card__tag--meters"
        style={isZero ? { backgroundColor: '#dc2626', color: '#fff', cursor: 'pointer' } : value ? { cursor: 'pointer' } : { cursor: 'pointer', opacity: 0.7, borderStyle: 'dashed' }}
        title={value ? '点击修改套餐米数（留空=按品牌默认）' : '未填米数：点击直接填写（留空=按品牌默认）'}
        onClick={(event) => { event.stopPropagation(); setDraft(value); setInvalid(false); setEditing(true) }}
      >
        <Ruler size={10} />{value ? `${value}米` : '未填米数'}
      </span>
    )
  }
  return (
    <span
      className="order-card__tag order-card__tag--meters"
      onClick={(event) => event.stopPropagation()}
      onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node)) cancel() }}
    >
      <Ruler size={10} />
      <input
        type="text"
        inputMode="decimal"
        autoFocus
        aria-label="修改套餐米数"
        aria-invalid={invalid}
        placeholder="留空=默认"
        className={`order-card__tag-input${invalid ? ' order-card__tag-input--error' : ''}`}
        value={draft}
        onChange={(event) => { setDraft(event.target.value); setInvalid(false) }}
        onKeyDown={(event) => { if (event.key === 'Enter') commit(); if (event.key === 'Escape') cancel() }}
      />
      <button type="button" aria-label="确认米数" title="确认" className="order-card__tag-btn" onClick={commit}><Check size={12} /></button>
      <button type="button" aria-label="取消米数编辑" title="取消" className="order-card__tag-btn" onClick={cancel}><X size={12} /></button>
    </span>
  )
}

function PlatformTag({ order, onEditPlatform }: Pick<OrderCardTagsProps, 'order' | 'onEditPlatform'>) {
  const platform = order.platformName || order.platform
  if (!platform) return null
  const label = getPlatformLabel(platform)
  return <span className="order-card__tag order-card__tag--platform" style={{ cursor: 'pointer' }} onClick={(event) => { event.stopPropagation(); onEditPlatform?.(order) }}><ShoppingCart size={10} />{label}{label === '其他' && <span style={{ marginLeft: 2, fontSize: 10 }}>✎</span>}</span>
}

function BrandTag({ brand }: { brand?: string }) {
  if (!brand) return null
  return <span className="order-card__tag order-card__tag--brand"><Tag size={10} />{getBrandLabel(brand)}</span>
}

// P0-135：吉利系空功率默认7kW标签（样式同有功率），点击可展开下拉改选；有功率标签同样点击可改
function PowerTag({ order, onPowerChange, initialEditing = false, onCancel }: { order: Order; onPowerChange: (powerKw: string) => void; initialEditing?: boolean; onCancel?: () => void }) {
  const [editing, setEditing] = useState(initialEditing)
  const shown = resolveShownPowerKw(order) // P0-201-R3：同源（含万邦吉利默认功率兜底）
  const geelyDefault = shown === DEFAULT_GEELY_POWER_KW && !order.powerKw
  if (shown && !editing) {
    return (
      <span
        className="order-card__tag order-card__tag--power"
        style={{ cursor: 'pointer' }}
        title={geelyDefault ? '吉利默认7kW，点击改选' : '点击改选功率'}
        onClick={(event) => { event.stopPropagation(); setEditing(true) }}
      >
        <Zap size={10} />{getPowerLabel(shown)}
      </span>
    )
  }
  return <span className="order-card__tag order-card__tag--power"><Zap size={10} /><select aria-label="选择功率" className="bg-transparent outline-none" defaultValue="" autoFocus onClick={(event) => event.stopPropagation()} onBlur={() => { setEditing(false); onCancel?.() /* P0-201-R3：取消复位外部编辑态 */ }} onChange={(event) => { onPowerChange(event.target.value); setEditing(false) }}><option value="" disabled>选择功率</option>{POWER_OPTIONS.map((value) => <option key={value} value={value}>{getPowerLabel(value)}</option>)}</select></span>
}

/** P0-216：速家公司归属胶囊（灰=未分/雾蓝=本杨/暖橙=到每家），浮层二选一分配 */
function CompanyCapsule({ order }: { order: Order }) {
  const resolved = resolveCompany(order)
  const [open, setOpen] = useState(false)
  const updateOrder = useOrderStore((s) => s.updateOrder)
  const frozen = order.status === '已完成'
  const cfg = resolved === 'unassigned'
    ? { bg: '#f3f4f6', color: '#6b7280', label: '未分' }
    : resolved === 'benyang'
      ? { bg: '#e8f1fb', color: '#2563eb', label: '本杨' }
      : { bg: '#fdf3e3', color: '#b45309', label: '到每家' }
  const pick = (v: 'benyang' | 'daomei') => {
    updateOrder(order.id, { company: v })
    setOpen(false)
  }
  return (
    <span style={{ position: 'relative', display: 'inline-flex' }} onClick={(e) => e.stopPropagation()}>
      <span
        className="order-card__tag"
        style={{ background: cfg.bg, color: cfg.color, cursor: frozen ? 'default' : 'pointer' }}
        title={frozen ? '公司归属（已完成冻结）' : '点击分配公司'}
        onClick={() => { if (!frozen) setOpen(!open) }}
      >
        <Building2 size={10} />{cfg.label}
      </span>
      {open && (
        <span style={{ position: 'absolute', top: '100%', left: 0, zIndex: 20, display: 'flex', gap: 4, background: '#fff', padding: 4, borderRadius: 6, boxShadow: '0 2px 8px rgba(0,0,0,.15)' }}>
          <button type="button" style={{ background: '#e8f1fb', color: '#2563eb', border: 'none', borderRadius: 4, padding: '2px 8px', fontSize: 11 }} onClick={() => pick('benyang')}>本杨</button>
          <button type="button" style={{ background: '#fdf3e3', color: '#b45309', border: 'none', borderRadius: 4, padding: '2px 8px', fontSize: 11 }} onClick={() => pick('daomei')}>到每家</button>
        </span>
      )}
    </span>
  )
}
