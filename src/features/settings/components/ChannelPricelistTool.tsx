import { useState, useMemo } from 'react'
import { Trash2, Plus, Check } from 'lucide-react'
import { CHANNEL_NAME_SUNING_NISSAN } from '@/constants/addonPrice_suning_nissan'
import {
  clearChannelPricelist,
  loadChannelPricelist,
  saveChannelPricelist,
  type ChannelPricelistItem,
} from '@/shared/utils/channelPricelist'

/**
 * P0-343：设置页「价目表导入」——渠道客户价表粘贴导入/校对/覆盖/删除。
 * 粘贴（PDF 阅读器复制表格文本）→ 解析 → 可编辑预览校对 → 入库
 * （localStorage cdz_channel_pricelist_v1，同名「苏宁日产」覆盖内置表，resolver 优先读）；
 * 同入口可查看/删除已导入表（删除后命中单回落内置 31 条）。
 * 只写 localStorage，禁碰 orderStore/订单数据。
 */
export function parsePricelistText(text: string): ChannelPricelistItem[] {
  const items: ChannelPricelistItem[] = []
  let lastName = ''
  for (const rawLine of text.split(/\r?\n/)) {
    if (!rawLine.trim()) continue
    // 分列：Tab 为主，无 Tab 时退 2+ 连续空格（任务书口径）
    const parts = rawLine.includes('\t')
      ? rawLine.split('\t').map((s) => s.trim())
      : rawLine.split(/\s{2,}/).map((s) => s.trim())
    if (parts.length < 5) continue
    // 跳过表头/尾行：序号格非数字且非空（「序号…」「预计总价：…」）；序号空=合并单元格数据行
    const seq = parts[0] ?? ''
    if (seq !== '' && !/^\d+$/.test(seq)) continue
    const name = (parts[1] ?? '').trim() || lastName // 项目列空=继承上一行项目
    if (!name) continue
    lastName = name
    const spec = (parts[2] ?? '').trim()
    const unit = (parts[3] ?? '').trim() || '项'
    const priceRaw = (parts[5] ?? parts[4] ?? '').trim() // 有使用数量列=第6段；无则第5段
    const price = Number(priceRaw)
    if (!Number.isFinite(price) || price < 0) continue
    items.push({ name, spec, unit, price })
  }
  return items
}

export default function ChannelPricelistTool() {
  const [text, setText] = useState('')
  const [items, setItems] = useState<ChannelPricelistItem[] | null>(null)
  const [saved, setSaved] = useState(() => loadChannelPricelist())
  const [msg, setMsg] = useState('')

  const doParse = () => {
    const parsed = parsePricelistText(text)
    setItems(parsed)
    setMsg(parsed.length > 0 ? '' : '未解析出条目：请确认粘贴的是表格文本（含 Tab 或 2+ 空格分列）')
  }

  const updateItem = (i: number, patch: Partial<ChannelPricelistItem>) => {
    setItems((prev) => (prev ? prev.map((it, idx) => (idx === i ? { ...it, ...patch } : it)) : prev))
  }

  const doSave = () => {
    if (!items || items.length === 0) return
    const old = loadChannelPricelist()
    if (old && old.name === CHANNEL_NAME_SUNING_NISSAN) {
      if (!window.confirm(`已导入「${old.name}」${old.items.length} 条（${new Date(old.updatedAt).toLocaleString()}），确认用当前 ${items.length} 条覆盖？`)) return
    }
    saveChannelPricelist({ name: CHANNEL_NAME_SUNING_NISSAN, items, updatedAt: Date.now() })
    setSaved(loadChannelPricelist())
    setMsg(`已入库 ${items.length} 条，命中「苏宁日产」订单立即生效`)
  }

  const doClear = () => {
    if (!window.confirm('删除已导入价表？删除后命中订单回落内置 31 条')) return
    clearChannelPricelist()
    setSaved(null)
    setMsg('已删除导入表，回落内置表')
  }

  const preview = useMemo(() => items ?? [], [items])

  return (
    <div className="p-4 space-y-3 text-sm">
      <p className="text-xs text-gray-400">
        渠道客户价表粘贴导入：从 PDF 阅读器复制表格文本（带表头）→ 粘贴 → 解析校对 → 入库。
        表名固定「{CHANNEL_NAME_SUNING_NISSAN}」，导入后命中订单（预排安装含「苏宁」且「日产」）增项按本表计价；
        删除即回落内置表。数据只存本机 localStorage。
      </p>

      {saved && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 flex items-center justify-between">
          <span className="text-xs text-emerald-700">
            当前已导入：{saved.name}（{saved.items.length} 条 · {new Date(saved.updatedAt).toLocaleString()}）
          </span>
          <button type="button" onClick={doClear} className="text-xs text-red-600 flex items-center gap-1"><Trash2 size={12} /> 删除导入表</button>
        </div>
      )}

      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={8}
                placeholder={'粘贴 PDF 复制出来的表格文本（表头行+数据行，Tab/2+空格分列），如：\n序号\t项目\t规格/品牌/要求等说明\t单位\t数量\t未税单价(元)\t使用数量\n1\t含管材\tYJV-ZR/ZC 3*6，含线缆套管\t米\t1\t40\t'}
        className="w-full rounded-lg border border-gray-300 px-2 py-1.5 text-xs font-mono"
      />
      <div className="flex gap-2">
        <button type="button" onClick={doParse} disabled={!text.trim()} className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs text-white disabled:bg-gray-300">解析</button>
        {items && (
          <button type="button" onClick={doSave} className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs text-white flex items-center gap-1"><Check size={12} /> 确认入库（{items.length} 条）</button>
        )}
      </div>
      {msg && <p className="text-xs text-gray-500">{msg}</p>}

      {items && (
        <div>
          <p className="text-xs text-gray-500 mb-1">预览校对（每行可改，可删可加）：解析出 {items.length} 条</p>
          <div className="rounded-lg border border-gray-200 overflow-hidden">
            <div className="grid grid-cols-[1fr_1.4fr_3rem_4rem_2rem] gap-1 bg-gray-50 px-2 py-1 text-[10px] text-gray-400">
              <span>项目</span><span>规格/说明</span><span>单位</span><span className="text-right">单价</span><span />
            </div>
            {preview.map((it, i) => (
              <div key={i} className="grid grid-cols-[1fr_1.4fr_3rem_4rem_2rem] gap-1 px-2 py-1 border-t border-gray-50 items-center">
                <input className="w-full rounded border border-gray-200 px-1 py-0.5 text-xs" value={it.name} onChange={(e) => updateItem(i, { name: e.target.value })} />
                <input className="w-full rounded border border-gray-200 px-1 py-0.5 text-xs" value={it.spec} onChange={(e) => updateItem(i, { spec: e.target.value })} />
                <input className="w-full rounded border border-gray-200 px-1 py-0.5 text-xs" value={it.unit} onChange={(e) => updateItem(i, { unit: e.target.value })} />
                <input className="w-full rounded border border-gray-200 px-1 py-0.5 text-xs text-right" type="number" value={it.price} onChange={(e) => updateItem(i, { price: Number(e.target.value) })} />
                <button type="button" onClick={() => setItems((prev) => prev?.filter((_, idx) => idx !== i) ?? null)} className="text-gray-400 hover:text-red-500 justify-self-center"><Trash2 size={12} /></button>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setItems((prev) => [...(prev ?? []), { name: '', spec: '', unit: '项', price: 0 }])}
            className="mt-2 flex items-center gap-1 text-xs text-blue-600"
          ><Plus size={12} /> 加一行</button>
        </div>
      )}
    </div>
  )
}
