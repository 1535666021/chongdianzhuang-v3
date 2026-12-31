import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, CheckCircle, User, Phone, Calendar, FileText, Ruler, MessageCircle } from 'lucide-react'
import { useCompletion } from '../hooks/useCompletion'
import { MaterialPicker } from '../components/MaterialPicker'
import { ProfitPreview } from '../components/ProfitPreview'
import { useOrderStore } from '@/stores/orderStore'
import { useSettingsStore } from '@/stores/settingsStore'
import CostBindModal from '@/features/material/components/CostBindModal'
import { scriptStorage } from '@/shared/storage/scriptStorage'
import { buildScriptVarsFromCompletionForm, renderScript } from '../hooks/useScript'
import { useState, useEffect, useCallback } from 'react'
import { useToast } from '@/shared/hooks/useToast'
import { InfoSection, InfoItem } from '@/shared/components/InfoSection'
import { copyText } from '@/shared/utils/copyText' // P0-331：跨页复制出口（327 四层写链同源）
import { CollapsePanel } from '@/shared/components/CollapsePanel'
import { getBrandLabel } from '@/constants/brands'
import { isChangchengOrder } from '@/constants/addonPrice_changcheng' // P0-287
import { isZhidaEcommerceOrder } from '@/constants/addonPrice_zhida_ecommerce' // P0-288
import { getPlatformLabel } from '@/constants/platforms'
import { getPowerLabel } from '@/constants/power'
import '../../../shared/components/OrderComplete.css'
import { formatCurrency } from '@/shared/utils/format'
import { findCostPrice } from '@/shared/utils/orderCalc'
import { isDaomeiOrder } from '@/shared/utils/company'

export default function OrderComplete() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { order, form, profit, isEditMode, packageMeters, setPackageMeters, packageBreakdown, updateForm, addMaterial, addMaterials, updateMaterial, removeMaterial, updateFixedAux, canApplyWanbangTemplate, applyWanbangAddonTemplate, isZhidaWuling, canApplyJdTemplate, applyJdAddonTemplate, save, pendingCostBind, handleCostBound, handleCostBindClose, channelItems } = useCompletion(id || '')
  const updateOrder = useOrderStore((s) => s.updateOrder)
  const settings = useSettingsStore()
  const toast = useToast()
  const [copiedScript, setCopiedScript] = useState(false)
  // P0-217：手动绑定/改绑入口（点击材料行成本区；既有 pendingCostBind=首个未绑定材料自动弹窗，非死挂载，保留）
  const [manualCostBind, setManualCostBind] = useState<string | null>(null)
  const [engineerPhone, setEngineerPhone] = useState(settings.engineerPhone || '')
  // P0-220：公司维度（到美/本杨）——唯一出口 isDaomeiOrder 判定，入口自动分流
  const companyLabel = order && isDaomeiOrder(order) ? '到每家' : '本杨'

  // P0-217：绑定完成后该行成本价即时重读（复用既有数据流：findCostPrice 唯一出口读绑定价 + updateMaterial 自动重算小计）
  const handleCostBindComplete = useCallback(() => {
    if (manualCostBind) {
      const idx = form.materials.findIndex((m) => m.name === manualCostBind)
      const cp = findCostPrice(manualCostBind)
      if (idx >= 0 && cp !== null) updateMaterial(idx, { costPrice: cp })
    }
    setManualCostBind(null)
    handleCostBound()
  }, [manualCostBind, form.materials, updateMaterial, handleCostBound])

  useEffect(() => {
    if (!form.installer && settings.engineerName) {
      updateForm({ installer: settings.engineerName })
    }
    if (!engineerPhone && settings.engineerPhone) {
      setEngineerPhone(settings.engineerPhone)
    }
  }, [])

  if (!order) return null
  if (!order.survey) return <div className="order-complete-page"><p className="order-complete__hint">该订单尚未勘测，请先完成勘测</p></div>

  const handleSave = () => {
    updateOrder(order.id, { completionNotes: form.notes })
    if (save()) {
      toast.toast.success(isEditMode ? '结算已修改保存' : '完工已保存')
      if (isEditMode) {
        navigate(`/orders/${id}`)
      } else {
        navigate('/completed')
      }
    }
  }

  const handleGenerateScript = async () => {
    const brandName = order.brandName || '通用'
    const all = scriptStorage.getAll()
    const template = all.find(t => t.brand === brandName && t.scene === '安装完成') || all.find(t => t.id === 'default-install-complete')
    if (template) {
      const vars = buildScriptVarsFromCompletionForm(
        { ...form, customerReceivable: profit.customerReceivable, actualProfit: profit.actualProfit },
        order,
        { engineerName: settings.engineerName || '谢责强', engineerPhone: engineerPhone || '' }
      )
      const text = renderScript(template.content, vars)
      try {
        await navigator.clipboard.writeText(text)
        setCopiedScript(true)
        setTimeout(() => setCopiedScript(false), 1500)
        toast.toast.success('话术已复制')
      } catch {
        toast.toast.error('复制失败，请检查浏览器权限')
      }
    }
  }

  return (
    <>
      <div className="order-complete-page">
        <div className="order-complete__header">
          <button onClick={() => navigate(-1)} className="order-complete__back">
            <ArrowLeft size={20} />
          </button>
          <h1 className="order-complete__title">{isEditMode ? '修改完工结算' : `${companyLabel}标记完成`}</h1>
        </div>

        <div className="order-complete__content">
          {/* 订单基本信息 */}
          <InfoSection title="订单信息">
            <InfoItem label="客户" value={order.customerName} copyable onClick={() => void copyText(order.customerName, `已复制：${order.customerName}`)} />
            {/* P0-331：电话行补齐（显示+复制钮，313/314 语言）；空电话显示占位、复制空串静默跳过 */}
            <InfoItem label="电话" value={order.phone || '未填写'} copyable onClick={() => void copyText(order.phone, `已复制：${order.phone}`)} />
            <InfoItem 
              label="平台" 
                value={getPlatformLabel(order.platformName || order.platform)}
            />
            {order.brandName && (
              <InfoItem 
                label="品牌" 
                value={`${getBrandLabel(order.brandName)}${order.powerKw ? ` ${getPowerLabel(order.powerKw)}` : ''}`}
              />
            )}
            <InfoItem label="地址" value={order.address} />
          </InfoSection>

          {/* 表单区 */}
          <div className="order-complete__section">
            <h3 className="order-complete__section-title">完成信息</h3>
            
            <div className="order-complete__form-item">
              <label className="order-complete__label">
                <Calendar size={12} />
                实际安装日期
              </label>
              <input
                type="date"
                value={form.actualInstallDate}
                onChange={(e) => updateForm({ actualInstallDate: e.target.value })}
                className="order-complete__input"
              />
              {/* P0-179：旁注提示——该日期决定列表月分组与统计归属 */}
              <p className="order-complete__hint">决定列表月分组与统计归属</p>
            </div>

            <div className="order-complete__form-item">
              <label className="order-complete__label">
                <User size={12} />
                安装工
              </label>
              <input
                type="text"
                value={form.installer}
                onChange={(e) => updateForm({ installer: e.target.value })}
                placeholder="输入安装工姓名"
                className="order-complete__input"
              />
            </div>

            <div className="order-complete__form-item">
              <label className="order-complete__label">
                <Phone size={12} />
                安装工电话
              </label>
              <input
                type="tel"
                value={engineerPhone}
                onChange={(e) => setEngineerPhone(e.target.value)}
                placeholder="输入安装工电话"
                className="order-complete__input"
              />
            </div>

            <div className="order-complete__form-item">
              <label className="order-complete__label">
                <Ruler size={12} />
                套餐米数（电缆/PVC免费额）
              </label>
              <input
                type="number"
                value={packageMeters}
                onChange={(e) => setPackageMeters(parseFloat(e.target.value) || 0)}
                placeholder="默认 30 米"
                className="order-complete__input"
              />
              <p className="order-complete__hint">
                电缆和 PVC 在{packageMeters}米内不计费
              </p>
            </div>

            <div className="order-complete__form-item">
              <label className="order-complete__label">
                <FileText size={12} />
                备注
              </label>
              <textarea
                value={form.notes}
                onChange={(e) => updateForm({ notes: e.target.value })}
                placeholder="完工备注（会带入话术，允许为空）"
                rows={2}
                className="order-complete__textarea"
              />
            </div>

            <div className="order-complete__form-item">
              <label className="order-complete__label">
                <span>💰</span>
                工资（元）
              </label>
              <input
                type="number"
                value={form.laborCost}
                onChange={(e) => updateForm({ laborCost: parseFloat(e.target.value) || 0 })}
                placeholder="安装工工资，从利润中扣除"
                className="order-complete__input"
              />
            </div>

            <div className="order-complete__form-item">
              <label className="order-complete__label">
                <span>💵</span>
                客户实收（元）
              </label>
              <input
                type="number"
                value={form.customerPriceOverride ?? profit.customerReceivable}
                onChange={(e) => updateForm({ customerPriceOverride: parseFloat(e.target.value) })}
                placeholder="留空=政策应收"
                disabled={!!(order && order.surveyActualReceive && Number.isFinite(order.surveyActualReceive) && order.surveyActualReceive > 0)}
                title={order && order.surveyActualReceive ? "勘测已锁定实收=" + order.surveyActualReceive + "，如需修改请回勘测页改" : "留空=政策应收"}
                className="order-complete__input"
              />
            </div>

            <div className="order-complete__form-item">
              <label className="order-complete__label">
                <span>🏢</span>
                平台扣点（元）
              </label>
              <input
                type="number"
                value={form.platformFeeOverride ?? profit.platformFee}
                onChange={(e) => updateForm({ platformFeeOverride: parseFloat(e.target.value) })}
                placeholder="留空自动计算"
                className="order-complete__input"
              />
            </div>

            <div className="order-complete__form-item">
              <label className="order-complete__label">
                <span>🚗</span>
                安装费（元）
              </label>
              <input
                type="number"
                value={form.serviceFeeOverride ?? profit.serviceFee}
                onChange={(e) => updateForm({ serviceFeeOverride: parseFloat(e.target.value) })}
                placeholder="留空自动计算"
                className="order-complete__input"
              />
            </div>
          </div>

          {/* 勘测信息 */}
          {order.survey && (
            <CollapsePanel title="勘测信息">
              <div className="order-complete__survey-grid">
                <div>
                  <span className="order-complete__survey-label">取电方式</span>
                  <p className="order-complete__survey-value">{order.survey.powerSource || '-'}</p>
                </div>
                <div>
                  <span className="order-complete__survey-label">线缆规格</span>
                  <p className="order-complete__survey-value">{order.survey.cableSpec || '-'}</p>
                </div>
                <div>
                  <span className="order-complete__survey-label">电缆距离</span>
                  <p className="order-complete__survey-value">{order.survey.wiringParty === '客户自布线' ? '客户自布线' : `${order.survey.cableDistance || 0}米`}</p>
                </div>
                <div>
                  <span className="order-complete__survey-label">安装方式</span>
                  <p className="order-complete__survey-value">{order.survey.installMethod || '-'}</p>
                </div>
                <div>
                  <span className="order-complete__survey-label">电表状态</span>
                  <p className="order-complete__survey-value">{order.survey.meterStatus || '-'}</p>
                </div>
                <div>
                  <span className="order-complete__survey-label">勘测结果</span>
                  <p className="order-complete__survey-value">{order.survey.surveyResult || '-'}</p>
                </div>
              </div>
            </CollapsePanel>
          )}

          {/* 材料区 */}
          <div className="order-complete__section">
            <MaterialPicker
              materials={form.materials}
              fixedAux={form.fixedAux}
              onAdd={addMaterial}
              onUpdate={updateMaterial}
              onRemove={removeMaterial}
              onUpdateFixedAux={updateFixedAux}
              showWanbangTemplate={canApplyWanbangTemplate}
              onApplyWanbangTemplate={applyWanbangAddonTemplate}
              showZhidaTemplate={isZhidaWuling}
              showChangchengTemplate={isChangchengOrder(order.brandName)} // P0-287：欧拉/坦克候选=长城表
              zhidaEcommerce={isZhidaEcommerceOrder(undefined, order.platformName, order.packageMeters)} // P0-288：挚达电商0米单
              showJdTemplate={canApplyJdTemplate}
              onApplyJdTemplate={applyJdAddonTemplate}
              onRequestCostBind={(name) => setManualCostBind(name)}
              onBatchAdd={addMaterials}
              brandName={order.brandName}
              channelItems={channelItems} // P0-343：命中=苏宁日产专用价表，未命中=null 零变化
              channelBrand={channelItems && channelItems.length > 0 ? '苏宁日产' : null}
            />
          </div>

          {/* 套餐明细 */}
          {packageBreakdown.freeAmount > 0 && (
            <div className="order-complete__package">
              <h3 className="order-complete__package-title">套餐优惠</h3>
              <div className="order-complete__package-list">
                {packageBreakdown.items.filter((i) => i.freeQuantity > 0).map((item) => (
                  <div key={item.materialName} className="order-complete__package-item">
                    <span className="order-complete__package-name">{item.materialName}</span>
                    <span className="order-complete__package-amount">
                      免费{item.freeQuantity}米 / 超{item.overQuantity}米
                    </span>
                  </div>
                ))}
                <div className="order-complete__package-total">
                  <span className="order-complete__package-total-label">合计优惠</span>
                  <span className="order-complete__package-total-amount">
                    {formatCurrency(packageBreakdown.freeAmount)}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* 利润区 */}
          <ProfitPreview data={profit} onRefresh={handleCostBound} />

          {/* 话术生成 */}
          <button
            onClick={handleGenerateScript}
            className={`order-complete__btn order-complete__btn--script ${copiedScript ? 'copied' : ''}`}
          >
            {copiedScript ? (
              <>
                <CheckCircle size={16} /> 话术已复制
              </>
            ) : (
              <>
                <MessageCircle size={16} /> 生成完工话术
              </>
            )}
          </button>

          {/* 确认按钮 */}
          <button onClick={handleSave} className="order-complete__btn order-complete__btn--primary">
            <CheckCircle size={18} />
            {isEditMode ? '保存修改' : '确认完成'}
          </button>
        </div>
      </div>

      {(manualCostBind || pendingCostBind) && (
        <CostBindModal
          materialName={manualCostBind ?? pendingCostBind ?? ''}
          onClose={() => {
            setManualCostBind(null)
            handleCostBindClose()
          }}
          onBound={handleCostBindComplete}
        />
      )}
    </>
  )
}
