import { isAddressMissingArea } from '@/shared/utils/addressArea'
import { useState, useEffect, useCallback, useRef, useMemo, type CSSProperties } from 'react'
import { useNavigate } from 'react-router-dom'
import type { Order } from '@/types'
import { useOrderStore } from '@/stores/orderStore'
import { useSettingsStore } from '@/stores/settingsStore'
import { CollapsePanel } from '@/shared/components/CollapsePanel'
import { InfoSection, InfoItem } from '@/shared/components/InfoSection'
import AppointmentModal from './AppointmentModal'
import ConfirmModal from './ConfirmModal'
import { STATUS_COLORS } from '@/constants/order'
import { Calendar, MapPin, Phone, User, ClipboardList, Check, CheckCircle, ChevronDown, ChevronUp, Copy, StickyNote, FileText, X, PenLine, Edit3 } from 'lucide-react'
import { isGeelyBrand, calcActualProfitByPolicy, calcFullMaterialCost, buildFullMaterialCostInput, getOrderServiceFee, resolveDoneDate, resolveCompleteTime, calcOrderCustomerReceivable } from '@/shared/utils/orderCalc'
import { getPlatformLabel } from '@/constants/platforms'
import { toast } from '@/shared/hooks/useToast'
import { Clipboard } from '@capacitor/clipboard' // P0-327：原生剪贴板兜底（Android WebView writeText 假成功/ROM 拒签场景）
import SwipeActionRow from './SwipeActionRow'
import { getAppointmentCountdown } from '@/features/appointment/repository'
import { useAppointment } from '@/features/appointment/hooks/useAppointment'
import { hapticVibrate } from '@/shared/utils/haptics'
import { isDaomeiOrder } from '@/shared/utils/company'
import OrderRawModals from './OrderRawModals'
import RawTextModal from '@/shared/components/RawTextModal'
import OrderCardTags from './OrderCardTags'
import { PLATFORM_FEE_RATE, TRIP_SUBSIDY_PER_UNIT } from '@/constants/policy'
import '../../../shared/components/OrderCard.css'
import '../../../shared/components/Modal.css'
import { formatCurrency, formatNumber } from '@/shared/utils/format'
import { weekdayCn, lunarCn } from '@/shared/utils/lunarDate' // P0-278：预约日期行周几/农历

interface OrderCardProps {

  order: Order
  onClick?: () => void
  onSurvey?: (order: Order) => void
  onGenerateScript?: (order: Order) => void
  onDelete?: (order: Order) => void
  onEditPlatform?: (order: Order) => void
  /** P0-201-R2：品牌缺失槽点击编辑 */
  onEditBrand?: (order: Order) => void
  isToday?: boolean
}

const dedupeAddress = (address: string) => address.replace(/^(.+?市)\1/, '$1')

// P0-314：手机号复制钮样式（与 P0-313 姓名钮一套语言：Copy 14px/28px触达热区/margin-left 10px/flexShrink 防挤压）
const PHONE_COPY_BTN_STYLE: CSSProperties = { marginLeft: 10, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', padding: 4, minWidth: 28, minHeight: 28, border: 'none', background: 'transparent', color: 'inherit', cursor: 'pointer', flexShrink: 0 }

export default function OrderCard({ order, onClick, isToday = false, onSurvey, onGenerateScript, onDelete, onEditPlatform, onEditBrand }: OrderCardProps) {
  const statusColor = STATUS_COLORS[order.status as keyof typeof STATUS_COLORS] || '#6b7280'
  const isCompleted = order.status === '已完成'
  const isScheduled = order.status === '已预约'
  const appt = useAppointment(order) // P0-160：预约信息唯一读出口
  const countdown = getAppointmentCountdown(order) // P0-145：预约倒计时徽章（每次渲染按当天动态算；P0-160起由预约模块承载）

  // P0-217 G3：成本计算包 useMemo（store 不可变更新，order 引用变化即重算，口径与基准逐字一致）
  const { customerPrice, platformRate, serviceFee, materialCost, profit, platformFee } = useMemo(() => ({
    customerPrice: calcOrderCustomerReceivable(order), // P0-328 件1d：客户应付总额=公式唯一口径（已完成=落库终值，未完成=实时重算），禁快照直读
    platformRate: isGeelyBrand(order.brandName || '') ? 0 : PLATFORM_FEE_RATE, // P0-204：费率唯一来源
    serviceFee: getOrderServiceFee(order),
    materialCost: calcFullMaterialCost(buildFullMaterialCostInput(order)).total, // P0-210 G1：与详情页同源输入同出口实时重算，两屏同数
    profit: calcActualProfitByPolicy(order), // P0-177-A：展示利润唯一化——只读 orderCalc 新政策出口
    platformFee: order.platformFee || 0,
  }), [order])
  const displayAddress = dedupeAddress(order.address || '')
  const addressMissingArea = isAddressMissingArea(order.address || '') // P0-299 静默标黄兜底
  const platformDisplay = order.platformName || order.platform
  const updateOrder = useOrderStore((s) => s.updateOrder)
  const deleteOrder = useOrderStore((s) => s.deleteOrder)
  const navigate = useNavigate()
  const [showProfitDetail, setShowProfitDetail] = useState(false)

  const [showModal, setShowModal] = useState(false)
  const [editRawText, setEditRawText] = useState('')
  const [showAppointment, setShowAppointment] = useState(false)
  const [showConfirmDelete, setShowConfirmDelete] = useState(false)
  const [showFullRemark, setShowFullRemark] = useState(false)
  const [showRawView, setShowRawView] = useState(false)
  const [showQuickMenu, setShowQuickMenu] = useState(false) // P0-326 件1-7：长按卡面空白区快捷菜单
  const longPressFiredRef = useRef(false)
  const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const pendingCopyTextRef = useRef<string | undefined>(undefined) // P0-269-B：定时器只置位，复制在松手时执行
  const touchStartPosRef = useRef<{ x: number; y: number } | null>(null)

  // P0-096/P0-101：复制格式"品牌 姓名"；空品牌补"未知"，空姓名退化为品牌或单号，绝不复制空串
  const customerPart = (order.customerName || '').trim()
  const brandPart = (order.brandName || '').trim()
  const identityText = customerPart ? `${brandPart || '未知'} ${customerPart}` : brandPart || order.orderNo || ''

  // P0-275：甲方口径——点姓名行复制纯客户姓名（空则退化 identityText，守 P0-101 不复制空串）
  const nameText = (order.customerName || '').trim() || identityText

  // P0-269-C：复制失败必须可见——双通道皆败弹「复制失败，请重试」，成功才 toast+震
  // P0-274：三层兜底——①writeText ②legacy(补focus，Android execCommand必需) ③400ms重试(SW claim竞态自愈)
  const copyToClipboard = useCallback(async (text: string | undefined, successMessage: string) => {
    if (!text) return
    // 直令修（甲方12-27 11:06「修」）：WebView 挂死看门狗——writeText/原生插件任一步永不回包时 1.5s 超时跳过，
    // 保证四层链必然走完（成功弹提示/全败弹红条），根治「点复制无任何提示」
    const withTimeout = <T,>(p: Promise<T>, ms: number): Promise<T> =>
      new Promise<T>((resolve, reject) => {
        const t = setTimeout(() => reject(new Error('clip-timeout')), ms)
        p.then(v => { clearTimeout(t); resolve(v) }, e => { clearTimeout(t); reject(e) })
      })
    const write = async (): Promise<boolean> => {
      // P0-339（甲方12-29令）：壳内原生优先——Android WebView 的 navigator.clipboard 挂起白等超时，
      // 壳内 Capacitor 原生插件毫秒级；两环境顺序对调，超时收紧 800ms（正常返回几十 ms，800 足够兜底）
      const inShell = !!(window as unknown as { __CDZ_SHELL__?: unknown }).__CDZ_SHELL__
      if (inShell) {
        try { await withTimeout(Clipboard.write({ string: text }), 1500); return true } catch { /* 原生偶败落 web */ }
        try { await withTimeout(navigator.clipboard.writeText(text), 800); return true } catch { return false }
      }
      try { await withTimeout(navigator.clipboard.writeText(text), 800); return true } catch { /* P0-327①：WebView writeText 假成功/拒签→继续落原生插件 */ }
      try { await withTimeout(Clipboard.write({ string: text }), 1500); return true } catch { return false }
    }
    const legacy = (): boolean => {
      try {
        const ta = document.createElement('textarea')
        ta.value = text
        ta.style.position = 'fixed'
        ta.style.opacity = '0'
        document.body.appendChild(ta)
        ta.focus()
        ta.select()
        ta.setSelectionRange(0, text.length)
        const ok = document.execCommand('copy')
        document.body.removeChild(ta)
        return ok
      } catch { return false }
    }
    let ok = await write()
    if (!ok) ok = legacy()
    if (!ok) {
      await new Promise((resolve) => setTimeout(resolve, 400))
      ok = await write()
    }
    if (!ok) {
      toast.error('复制失败，请重试')
      return
    }
    toast.success(successMessage)
    hapticVibrate() // P0-146：复制成功轻震
  }, [])

  const clearLongPressTimer = useCallback(() => {
    if (longPressTimerRef.current) clearTimeout(longPressTimerRef.current)
    longPressTimerRef.current = null
  }, [])

  // P0-101：长按统一走 copyToClipboard（带toast）；定时器存 ref，避免 state 闭包清不掉导致长按误触发
  const handleLongPressStart = useCallback((text: string | undefined) => {
    if (!text) return
    longPressFiredRef.current = false
    clearLongPressTimer()
    pendingCopyTextRef.current = text
    longPressTimerRef.current = setTimeout(() => {
      longPressTimerRef.current = null
      longPressFiredRef.current = true // 仅置位：复制挪到 handleLongPressEnd（touchend/mouseup）执行
      hapticVibrate() // 500ms 到点即时震动反馈
    }, 500)
  }, [clearLongPressTimer, copyToClipboard])

  // P0-144：点按拨号/长按复制的滑动区分阈值，沿用 P0-143 规范（滑动超10px取消长按，触摸统一起点记录）
  // P0-269-B：touchend/mouseup 时若已长按激活→真正执行复制；ref 保留给 click 守卫消费
  const handleLongPressEnd = useCallback(() => {
    clearLongPressTimer()
    if (longPressFiredRef.current && pendingCopyTextRef.current) {
      const text = pendingCopyTextRef.current
      pendingCopyTextRef.current = undefined
      void copyToClipboard(text, `已复制：${text}`)
    }
  }, [clearLongPressTimer, copyToClipboard])

  const handleTouchMoveCancel = useCallback((event: React.TouchEvent) => {
    const st = touchStartPosRef.current, t = event.touches[0]
    if (st && t && (Math.abs(t.clientX - st.x) > 10 || Math.abs(t.clientY - st.y) > 10)) clearLongPressTimer()
  }, [clearLongPressTimer])
  const startPhoneTouch = useCallback((phone: string | undefined) => (e: React.TouchEvent) => {
    const t = e.touches[0]; if (t) touchStartPosRef.current = { x: t.clientX, y: t.clientY }; if (phone) handleLongPressStart(phone)
  }, [handleLongPressStart])

  // P0-326 件1-7 长按快捷手势：卡面空白区（非按钮/输入/已有长按复制热区）长按 550ms 弹快捷菜单
  const quickPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const clearQuickPressTimer = useCallback(() => {
    if (quickPressTimerRef.current) clearTimeout(quickPressTimerRef.current)
    quickPressTimerRef.current = null
  }, [])
  const QUICK_SKIP_SELECTOR = 'button, input, textarea, a, .order-card__header, .order-card__phone, .order-card__phone-group, .order-card__address, .order-card__actions, .order-card__appointment, .order-card__remark, .order-card__profit, .order-card__tags, .order-card__btn'
  const handleCardTouchStart = useCallback((event: React.TouchEvent) => {
    const t = event.touches[0]
    if (t) touchStartPosRef.current = { x: t.clientX, y: t.clientY }
    const el = event.target as HTMLElement | null
    if (el?.closest(QUICK_SKIP_SELECTOR)) return // 交互元素已有自己的行为，不劫持
    clearQuickPressTimer()
    quickPressTimerRef.current = setTimeout(() => {
      quickPressTimerRef.current = null
      hapticVibrate()
      setShowQuickMenu(true)
    }, 550)
  }, [clearQuickPressTimer])
  const handleCardTouchMove = useCallback((event: React.TouchEvent) => {
    const st = touchStartPosRef.current, t = event.touches[0]
    if (st && t && (Math.abs(t.clientX - st.x) > 10 || Math.abs(t.clientY - st.y) > 10)) clearQuickPressTimer() // 滑动超10px取消
  }, [clearQuickPressTimer])

  const openRawModal = useCallback((e: React.MouseEvent) => {
    e.stopPropagation()
    setEditRawText(order.rawText || '')
    setShowModal(true)
  }, [order.rawText])

  const handleSaveRaw = useCallback(() => {
    updateOrder(order.id, { rawText: editRawText })
    setShowModal(false)
  }, [order.id, editRawText, updateOrder])

  return (
    <>
      <SwipeActionRow order={order} onEditAppointment={() => setShowAppointment(true)} onDelete={() => setShowConfirmDelete(true)}>
      <div
        onClick={() => onClick?.()}
        className={`order-card ${isToday ? 'order-card--today' : ''} ${isCompleted ? 'order-card--completed' : ''}`}
        data-status={order.status}
        onTouchStart={handleCardTouchStart}
        onTouchMove={handleCardTouchMove}
        onTouchEnd={clearQuickPressTimer}
        onTouchCancel={clearQuickPressTimer}
      >
        {/* 第一行：姓名 + 状态 —— P0-118：复制热区扩至整行（姓名+状态标签横条）；状态标签为纯展示无独立点击，随热区一并覆盖 */}
        <div
          className="order-card__header"
          onClick={(event) => {
            event.stopPropagation() // 防冒泡到卡片根onClick（不进详情）
            if (longPressFiredRef.current) { longPressFiredRef.current = false; return } // 长按已复制，跳过点按
            void copyToClipboard(nameText, `已复制：${nameText}`)
          }}
          onMouseDown={() => handleLongPressStart(nameText)}
          onMouseUp={handleLongPressEnd}
          onMouseLeave={clearLongPressTimer}
          onTouchStart={(event) => {
            const t = event.touches[0]
            if (t) { touchStartPosRef.current = { x: t.clientX, y: t.clientY } }
            handleLongPressStart(nameText)
          }}
          onTouchMove={(event) => {
            const s = touchStartPosRef.current, t = event.touches[0]
            if (s && t && (Math.abs(t.clientX - s.x) > 10 || Math.abs(t.clientY - s.y) > 10)) clearLongPressTimer() // 移动超10px取消长按
          }}
          onTouchEnd={handleLongPressEnd}
          onTouchCancel={clearLongPressTimer}
        >
          <div className="order-card__name">
            <User size={16} className="order-card__icon" />
            <span>{order.customerName || '未填写姓名'}</span> {isDaomeiOrder(order) && (
              <span style={{ marginLeft: 6, padding: '1px 5px', borderRadius: 4, background: '#2563eb', color: '#fff', fontSize: 10, lineHeight: '14px', flexShrink: 0 }}>到</span>
            )}
            {/* P0-313：卡片姓名后复制钮（甲方"多多空一点"=margin-left 10px）；P0-331 起全状态显示（核心=首页「全部」Tab 待处理卡片补齐）；
                stopPropagation=防整行热区重复复制+防卡片跳详情；复制口径/写链/toast/震动全复用 P0-275 copyToClipboard(nameText) */}
            {(
              <button
                type="button"
                aria-label="复制客户姓名"
                title="复制客户姓名"
                onClick={(event) => { event.stopPropagation(); void copyToClipboard(nameText, `已复制：${nameText}`) }}
                style={{ marginLeft: 10, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', padding: 4, minWidth: 28, minHeight: 28, border: 'none', background: 'transparent', color: 'inherit', cursor: 'pointer', flexShrink: 0 }}
              >
                <Copy size={14} />
              </button>
            )}
          </div>
          <span
            className="order-card__status"
            style={{ backgroundColor: statusColor }}
          >
            {order.status}
          </span>
        </div>

        <OrderCardTags
          order={order}
          // P0-285：已完成页恢复品牌胶囊（hideBrand prop 接口保留不删）
          onEditPlatform={onEditPlatform}
          onEditBrand={onEditBrand}
          onPowerChange={(powerKw) => updateOrder(order.id, { powerKw })}
          onRestockToggle={(restockStatus) => updateOrder(order.id, { restockStatus })}
          // P0-156：米数标签就地编辑——与 P0-155 同通道同语义；''=清字段（undefined 合并后 JSON 持久化键丢弃）
          onPackageMetersSave={(value) => updateOrder(order.id, { packageMeters: value || undefined })}
          onTripToggle={(isTrip) => updateOrder(order.id, { isBusinessTrip: isTrip, tripSubsidy: isTrip ? TRIP_SUBSIDY_PER_UNIT : 0 })}
        />

        {order.contacts && order.contacts.length > 1 ? (
          <div className="order-card__phone-group" style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            {order.contacts.map((c) => (
              <div
                key={c.relation}
                className="order-card__phone"
                style={{ justifyContent: 'space-between' }}
                onClick={(event) => { event.stopPropagation(); if (longPressFiredRef.current) { longPressFiredRef.current = false; return } if (c.phone) window.location.href = `tel:${c.phone}` }}
                onMouseDown={() => c.phone && handleLongPressStart(c.phone)}
                onTouchStart={startPhoneTouch(c.phone)}
                onTouchMove={handleTouchMoveCancel}
                onTouchEnd={handleLongPressEnd}
              >
                {/* P0-314：左组（图标+文本，minWidth:0+ellipsis 防挤压换行）与右钮 space-between——各联系人钮纵向对齐一条直线（甲方美观令） */}
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--space-sm)', minWidth: 0, flex: 1, overflow: 'hidden' }}>
                  <Phone size={14} className="order-card__icon" />
                  <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{c.relation}：{c.name} {c.phone}</span>
                </span>
                <button
                  type="button"
                  aria-label={`复制联系人手机号 ${c.phone}`}
                  title="复制手机号"
                  onClick={(event) => { event.stopPropagation(); void copyToClipboard(c.phone, `已复制：${c.phone}`) }}
                  style={PHONE_COPY_BTN_STYLE}
                >
                  <Copy size={14} />
                </button>
              </div>
            ))}
          </div>
        ) : (
        <div
          className="order-card__phone"
          onClick={(event) => { event.stopPropagation(); if (longPressFiredRef.current) { longPressFiredRef.current = false; return } window.location.href = `tel:${order.phone}` }}
          onMouseDown={() => handleLongPressStart(order.phone)}
          onMouseUp={handleLongPressEnd}
          onMouseLeave={clearLongPressTimer}
          onTouchStart={startPhoneTouch(order.phone)}
          onTouchMove={handleTouchMoveCancel}
          onTouchEnd={handleLongPressEnd}
        >
          <Phone size={14} className="order-card__icon" />
          <span>{order.phone}</span>
          {/* P0-314：手机号复制钮（全页面卡片均显示；stopPropagation 防触发拨号；复用 copyToClipboard 三层兜底） */}
          <button
            type="button"
            aria-label={`复制手机号 ${order.phone || ''}`}
            title="复制手机号"
            onClick={(event) => { event.stopPropagation(); void copyToClipboard(order.phone, `已复制：${order.phone}`) }}
            style={PHONE_COPY_BTN_STYLE}
          >
            <Copy size={14} />
          </button>
        </div>
        )}

        <div
          className="order-card__address"
          onClick={(event) => { event.stopPropagation(); if (longPressFiredRef.current) { longPressFiredRef.current = false; return } window.open(`https://uri.amap.com/search?keyword=${encodeURIComponent(displayAddress)}&callnative=1`, '_blank') }}
          onMouseDown={() => handleLongPressStart(displayAddress)}
          onMouseUp={handleLongPressEnd}
          onMouseLeave={clearLongPressTimer}
          onTouchStart={() => handleLongPressStart(displayAddress)}
          onTouchEnd={handleLongPressEnd}
        >
          <MapPin size={16} className="order-card__icon order-card__icon--top" />
          <span className={addressMissingArea ? 'rounded bg-yellow-100 px-1 text-yellow-800' : undefined} title={addressMissingArea ? '地址缺区' : undefined}>{displayAddress}</span>
        </div>

        {/* 订单备注：单行截断，点击展开/收起 */}
        {order.remark && (
          <div
            className="order-card__remark"
            onClick={(event) => { event.stopPropagation(); setShowFullRemark((v) => !v) }}
          >
            <StickyNote size={14} className="order-card__icon order-card__icon--top" />
            <span className={showFullRemark ? 'order-card__remark-text--full' : 'order-card__remark-text--clamp'}>{order.remark}</span>
          </div>
        )}

        {/* P0-304：期望安装时间提炼——单独一行醒目显示（甲方16:10令：只显示时间，材料/工艺/邀评/合影不显示）；有值才显示，旧单无值不显示不乱版 */}
        {order.appointmentDate && (
          <div className="order-card__appointment-info" style={{ color: '#2563eb', fontWeight: 600, marginTop: 4 }}>
            <Calendar size={14} />
            <span>预约安装时间 {order.appointmentDate}</span>
          </div>
        )}

        {/* P0-243-R1：手写跟单备注——回收站守卫隔离；空态淡色占位/有内容点击展开收起 */}
        {order.status !== '回收站' && <CardNoteRow order={order} />}

        {/* P0-178-R1：已完成单日期行就地改"实际安装日期"（甲方指令：仅已完成单可改；已预约/待办等分支原样不动） */}
        {isCompleted ? (
          <CardDoneDateRow order={order} />
        ) : (
        <div className="order-card__appointment">
          {appt.isMissingDate ? (
            <div className="order-card__appointment-info" style={{ color: '#f59e0b', fontWeight: 600 }}>
              <Calendar size={14} />
              <span>已预约·日期待补</span>
            </div>
          ) : appt.to ? (
            <div className="order-card__appointment-info">
              <Calendar size={14} />
              <span>{appt.displayText} {weekdayCn(appt.to)} · {lunarCn(appt.to)}</span>
              {countdown && <span className={`order-card__countdown order-card__countdown--${countdown.tone}`}>{countdown.text}</span>}
            </div>
          ) : (
            <div
              className="order-card__appointment-placeholder"
              onClick={openRawModal}
            >
              <Calendar size={14} />
              <span>未预约</span>
            </div>
          )}
        </div>
        )}

        {/* 原始记录查看入口（只读，与编辑通道互不冲突） */}
        <button
          type="button"
          className="order-card__rawview"
          onClick={(e) => { e.stopPropagation(); setShowRawView(true) }}
        >
          <FileText size={14} />
          <span>查看原始记录</span>
        </button>


        {/* P0-229-R1：导入时间小字（甲方口径：导入时间只在卡片小字可见，本地时区 MM-DD） */}
        {/* P0-231：已完成单小字区追加完工时间——只认 actualInstallDate 字段本身，禁走 resolveDoneDate 回退链 */}
        {order.createdAt ? (
          <div style={{ fontSize: 13, marginTop: 4, lineHeight: 1.5 }}>
            {/* P0-273：完工/导入两行双色放大——完工绿加粗、导入灰，字号 13 */}
            {/* P0-302：点完工时刻（月-日 时:分）优先展示；无字段老单回退原 actualInstallDate MM/DD 口径，禁回退链不动 */}
            {isCompleted && resolveCompleteTime(order) && (
              <CardCompleteTimeRow order={order} />
            )}
            {isCompleted && !resolveCompleteTime(order) && order.actualInstallDate && (
              <div style={{ color: '#16a34a', fontWeight: 600 }}>完工 {order.actualInstallDate.slice(5, 7)}/{order.actualInstallDate.slice(8, 10)}</div>
            )}
            <div style={{ color: '#6b7280' }}>导入 {new Date(order.createdAt).toLocaleDateString('zh-CN', { month: '2-digit', day: '2-digit' })}</div>
          </div>
        ) : null}

        {/* 底部按钮区 */}
        {isScheduled ? (
          <div className="order-card__actions">
            <button
              onClick={(e) => {
                e.stopPropagation()
                if (onSurvey) {
                  onSurvey(order)
                } else {
                  navigate(`/orders/${order.id}?survey=true`)
                }
              }}
              className="order-card__btn order-card__btn--survey"
            >
              <ClipboardList size={14} />
              勘测
            </button>
            <button onClick={(event) => { event.stopPropagation(); if (longPressFiredRef.current) { longPressFiredRef.current = false; return } void copyToClipboard([platformDisplay ? getPlatformLabel(platformDisplay) : '', order.brandName, order.customerName].filter(Boolean).join(' '), '水印已复制') }} className="order-card__btn order-card__btn--watermark"><Copy size={14} />复制水印</button>
            <button
              onClick={(e) => { e.stopPropagation(); navigate(`/order/complete/${order.id}`) }}
              className="order-card__btn order-card__btn--complete"
            >
              <CheckCircle size={14} />
              安装完成
            </button>
          </div>
        ) : isCompleted ? (
          <>
            <CollapsePanel
              title={
                <div className="order-card__profit-header">
                  <span>利润详情</span>
                  {showProfitDetail ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                </div>
              }
              defaultExpanded={false}
              onToggle={setShowProfitDetail}
            >
              <div className="order-card__profit-detail space-y-2 text-xs">
                <InfoSection title="收了多少钱">
                  <InfoItem label="客户应付总额" value={`+${formatCurrency(customerPrice)}`} />
                  <InfoItem label="服务费" value={`+${formatCurrency(serviceFee)}`} />
                </InfoSection>
                <InfoSection title="计算费用（成本）">
                  <InfoItem label={`平台扣点 (${formatNumber(platformRate * 100)}%)`} value={`-${formatCurrency(platformFee)}`} />
                  <InfoItem label="材料成本" value={`-${formatCurrency(materialCost)}`} />
                  <InfoItem label="实际利润" value={`${formatCurrency(profit)}`} />
                </InfoSection>
                <div className="order-card__profit-formula">
                  <div className="order-card__profit-formula-label">计算方式</div>
                  <div className="order-card__profit-formula-text">利润 = 客户应付总额 + 服务费 - 材料成本 - 平台扣点</div>
                  <div className="order-card__profit-formula-calc">{formatCurrency(customerPrice)} + {formatCurrency(serviceFee)} - {formatCurrency(materialCost)} - {formatCurrency(platformFee)} = {formatCurrency(profit)}</div>
                </div>
                </div>
              </CollapsePanel>
            <button className="order-card__appointment-btn" onClick={(e) => { e.stopPropagation(); onGenerateScript?.(order) }}>
              <span>生成话术</span>
            </button>
          </>
        ) : order.status === '回收站' ? (
          <button className="order-card__appointment-btn order-card__appointment-btn--delete" onClick={(e) => { e.stopPropagation(); setShowConfirmDelete(true) }}>
            <span>彻底删除</span>
          </button>
        ) : (
          <>
            <div
              className="order-card__appointment-btn"
              onClick={(e) => { e.stopPropagation(); setShowAppointment(true) }}
            >
              <span>预约</span>
            </div>
          </>
        )}

      </div>
      </SwipeActionRow>

      <OrderRawModals
        order={order}
        showModal={showModal}
        editRawText={editRawText}
        onEditRawTextChange={setEditRawText}
        onCloseModal={() => setShowModal(false)}
        onSaveRaw={handleSaveRaw}
      />
      {showRawView && (
        <RawTextModal rawText={order.rawText || ''} onClose={() => setShowRawView(false)} />
      )}

      {showAppointment && <AppointmentModal order={order} onClose={() => setShowAppointment(false)} />}

      {/* P0-326 件1-7 长按快捷菜单：拨号/导航/复制地址/改约/删除（空白区长按触发） */}
      {showQuickMenu && (
        <div className="modal-overlay" onClick={() => setShowQuickMenu(false)}>
          <div className="modal-content" onClick={(event) => event.stopPropagation()}>
            <div className="modal-header"><h3 className="modal-title">快捷操作</h3></div>
            <div className="modal-body">
              <button className="modal-btn modal-btn--secondary w-full mb-2" onClick={() => { setShowQuickMenu(false); if (order.phone) window.location.href = `tel:${order.phone}` }}>拨打电话</button>
              <button className="modal-btn modal-btn--secondary w-full mb-2" onClick={() => { setShowQuickMenu(false); window.open(`https://uri.amap.com/search?keyword=${encodeURIComponent(displayAddress)}&callnative=1`, '_blank') }}>导航到地址</button>
              <button className="modal-btn modal-btn--secondary w-full mb-2" onClick={() => { setShowQuickMenu(false); void copyToClipboard(displayAddress, '已复制地址') }}>复制地址</button>
              <button className="modal-btn modal-btn--secondary w-full mb-2" onClick={() => { setShowQuickMenu(false); setShowAppointment(true) }}>改约时间</button>
              <button className="modal-btn w-full mb-2" style={{ background: '#dc2626', color: '#fff' }} onClick={() => { setShowQuickMenu(false); setShowConfirmDelete(true) }}>删除订单</button>
              <button className="modal-btn modal-btn--secondary w-full" onClick={() => setShowQuickMenu(false)}>取消</button>
            </div>
          </div>
        </div>
      )}


      {showConfirmDelete && (
        <ConfirmModal
          title={order.status === '回收站' ? '确认彻底删除' : '确认删除'}
          message={order.status === '回收站' ? `确定彻底删除【${order.customerName}】的订单吗？删除后无法恢复。` : `确定删除【${order.customerName}】的订单吗？`}
          danger
          confirmText={order.status === '回收站' ? '彻底删除' : '删除'}
          onConfirm={() => { onDelete?.(order) ?? deleteOrder(order.id); setShowConfirmDelete(false) }}
          onCancel={() => setShowConfirmDelete(false)}
        />
      )}
    </>
  )
}

// P0-311：已完成单完成时间手改——入口=点卡片"完工 月-日 时:分"行即改（照 P0-178-R1 CardDoneDateRow 同款行内编辑：日期+时刻两个输入+✓/✗）；
// 改过以改后为准（customCompleteTime 经 updateOrder 唯一通道写入）；有手改时行内提供"默认"钮=清空 customCompleteTime 恢复系统默认；
// 留痕=手改值带「改」小标；显示走 resolveCompleteTime 唯一出口，天级口径经 resolveDoneDate 自动联动（orderCalc）
function CardCompleteTimeRow({ order }: { order: Order }) {
  const updateOrder = useOrderStore((s) => s.updateOrder)
  const [editing, setEditing] = useState(false)
  const [draftDate, setDraftDate] = useState('')
  const [draftTime, setDraftTime] = useState('')
  const display = resolveCompleteTime(order)
  const custom = !!order.customCompleteTime

  const commit = () => {
    const value = `${draftDate} ${draftTime}`
    if (draftDate && draftTime && value !== display) {
      updateOrder(order.id, { customCompleteTime: value })
      toast.success(`完成时间已改为 ${value.replace(/-/g, '/')}`)
    }
    setEditing(false)
  }
  const resetDefault = () => {
    updateOrder(order.id, { customCompleteTime: undefined })
    toast.success('已恢复默认完成时间')
    setEditing(false)
  }
  const cancel = () => setEditing(false)

  if (!editing) {
    return (
      <div
        className="order-card__appointment"
        title="点击修改完成时间"
        onClick={(event) => { event.stopPropagation(); setDraftDate(display.slice(0, 10)); setDraftTime(display.slice(11, 16)); setEditing(true) }}
      >
        <div style={{ color: '#16a34a', fontWeight: 600, cursor: 'pointer' }}>
          完工 {display.slice(5, 7)}-{display.slice(8, 10)} {display.slice(11, 16)}
          {custom && <span style={{ marginLeft: 4, fontSize: 11, color: '#d97706', border: '1px solid #d97706', borderRadius: 3, padding: '0 3px' }}>改</span>}
        </div>
      </div>
    )
  }
  return (
    <div className="order-card__appointment" onClick={(event) => event.stopPropagation()}>
      <div
        className="order-card__appointment-info"
        onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node)) cancel() }}
      >
        <input
          type="date"
          autoFocus
          aria-label="修改完成日期"
          value={draftDate}
          onChange={(event) => setDraftDate(event.target.value)}
          onKeyDown={(event) => { if (event.key === 'Enter') commit(); if (event.key === 'Escape') cancel() }}
          className="order-card__ct-input"
        />
        <input
          type="time"
          aria-label="修改完成时刻"
          value={draftTime}
          onChange={(event) => setDraftTime(event.target.value)}
          onKeyDown={(event) => { if (event.key === 'Enter') commit(); if (event.key === 'Escape') cancel() }}
          className="order-card__ct-input order-card__ct-input--time"
        />
        <button type="button" aria-label="确认完成时间" title="确认" className="order-card__tag-btn" onClick={commit}><Check size={12} /></button>
        {custom && <button type="button" aria-label="恢复默认完成时间" title="恢复默认" className="order-card__tag-btn" onClick={resetDefault}>默认</button>}
        <button type="button" aria-label="取消完成时间编辑" title="取消" className="order-card__tag-btn" onClick={cancel}><X size={12} /></button>
      </div>
    </div>
  )
}


// P0-178-R1：已完成单"实际安装日期"就地编辑——交互照P0-156米数标签同款：
// 点击→行内date输入+✓/✗；✓或失焦保存；✗/Esc取消；stopPropagation防卡片跳转详情；
// 预填=当前显示值（resolveDoneDate：actualInstallDate优先）。保存走 orderStore.updateOrder
// 标准通道写 actualInstallDate；列表分组/统计按天明细经 resolveDoneDate 自动联动归位（P0-167）。
// 甲方指令（2026-10-16）：仅已完成单可改安装时间，已预约/待办单不动。
function CardDoneDateRow({ order }: { order: Order }) {
  const updateOrder = useOrderStore((s) => s.updateOrder)
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState('')
  const doneDate = resolveDoneDate(order) || ''

  const commit = () => {
    const value = draft.trim()
    if (value && value !== doneDate) {
      updateOrder(order.id, { actualInstallDate: value })
      toast.success(`安装日期已改为 ${value.replace(/-/g, '/')}`)
    }
    setEditing(false)
  }
  const cancel = () => setEditing(false)

  if (!editing) {
    return (
      <div
        className="order-card__appointment"
        title="点击修改实际安装日期"
        onClick={(event) => { event.stopPropagation(); setDraft(doneDate); setEditing(true) }}
      >
        <div className="order-card__appointment-info" style={{ cursor: 'pointer' }}>
          <Calendar size={14} />
          <span>{doneDate ? doneDate.replace(/-/g, '/') : '无安装日期'}</span>
        </div>
      </div>
    )
  }
  return (
    <div className="order-card__appointment" onClick={(event) => event.stopPropagation()}>
      <div
        className="order-card__appointment-info"
        onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget as Node)) cancel() }}
      >
        <Calendar size={14} />
        <input
          type="date"
          autoFocus
          aria-label="修改实际安装日期"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => { if (event.key === 'Enter') commit(); if (event.key === 'Escape') cancel() }}
          className="order-card__tag-input"
        />
        <button type="button" aria-label="确认安装日期" title="确认" className="order-card__tag-btn" onClick={commit}><Check size={12} /></button>
        <button type="button" aria-label="取消安装日期编辑" title="取消" className="order-card__tag-btn" onClick={cancel}><X size={12} /></button>
      </div>
    </div>
  )
}


// P0-243-R1：手写跟单备注就地编辑——三态可写（待办/待补/已预约/已完成全状态；回收站由挂点守卫隔离）：
// 显示态=备注行单行截断（点击行=展开/收起，照备注块交互）+行尾小编辑钮（PenLine→编辑态）；
// 空态=淡色占位行（点击进编辑，禁显白底icon钮）；编辑态=行内input+Edit3+✓/✗；
// ✓/Enter/失焦保存（trim+JS slice 双钳 maxLength 50、清空存 undefined）；✗/Esc 取消；
// stopPropagation 防卡片跳转；写通道=orderStore.updateOrder 唯一；与 remark 平级隔离（不回写/不动 rawText）。
function CardNoteRow({ order }: { order: Order }) {
  const updateOrder = useOrderStore((s) => s.updateOrder)
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState('')
  const [showFull, setShowFull] = useState(false)
  const note = order.cardNote || ''

  const commit = () => {
    const value = draft.trim().slice(0, 50)
    if (value !== note) {
      updateOrder(order.id, { cardNote: value || undefined })
      toast.success(value ? '跟单备注已保存' : '跟单备注已清空')
    }
    setEditing(false)
  }
  const cancel = () => setEditing(false)

  // R1-2：空态淡色占位行（点击进编辑），取代操作区 icon 钮
  if (!editing && !note) {
    return (
      <div
        className="order-card__remark"
        title="点击添加跟单备注"
        style={{ opacity: 0.55 }}
        onClick={(event) => { event.stopPropagation(); setDraft(''); setEditing(true) }}
      >
        <PenLine size={14} className="order-card__icon order-card__icon--top" />
        <span>添加备注</span>
      </div>
    )
  }
  if (!editing) {
    // R1-3：显示行点击=展开/收起（照备注块 showFullRemark 交互），行尾小编辑钮进编辑态
    return (
      <div className="order-card__remark order-card__cardnote" onClick={(event) => { event.stopPropagation(); setShowFull((v) => !v) }}>
        <PenLine size={14} className="order-card__icon order-card__icon--top" />
        <span className={`order-card__cardnote-text ${showFull ? 'order-card__remark-text--full' : 'order-card__remark-text--clamp'}`}>{note}</span>
        <button
          type="button"
          aria-label="编辑跟单备注"
          title="编辑"
          className="order-card__tag-btn"
          onClick={(event) => { event.stopPropagation(); setDraft(note); setEditing(true) }}
        >
          <Edit3 size={12} />
        </button>
      </div>
    )
  }
  return (
    <div className="order-card__remark" onClick={(event) => event.stopPropagation()}>
      <Edit3 size={14} className="order-card__icon order-card__icon--top" />
      <input
        autoFocus
        aria-label="修改跟单备注"
        maxLength={50}
        placeholder="跟单备注（50字内）"
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={(event) => { if (event.key === 'Enter') commit(); if (event.key === 'Escape') cancel() }}
        onBlur={commit}
        className="order-card__tag-input"
        style={{ flex: 1 }}
      />
      <button type="button" aria-label="确认跟单备注" title="确认" className="order-card__tag-btn" onClick={commit}><Check size={12} /></button>
      <button type="button" aria-label="取消跟单备注编辑" title="取消" className="order-card__tag-btn" onClick={cancel}><X size={12} /></button>
    </div>
  )
}
