/* P0-330 订单归堆三级视图（双端同源纯前端组件，零容器分支）
 * 市→县(区)→镇 三级可折叠 + 每级单数；点级=过滤（复用 OrderList 既有 regionPath 滤口）
 * 样式随 326-A 体验体系（胶囊/圆角/灰阶，与 GroupToggle 同语言） */
import { useMemo, useState } from 'react'
import { ChevronRight, MapPin } from 'lucide-react'
import { buildRegionGroups } from '@/shared/utils/regionGroup'

interface Props {
  orders: { address: string }[]
  selected: string[] | null
  onSelect: (path: string[] | null) => void
}

export default function RegionGroupTree({ orders, selected, onSelect }: Props) {
  const [open, setOpen] = useState<Record<string, boolean>>({})
  const groups = useMemo(() => buildRegionGroups(orders), [orders])
  if (!groups.length) return null

  const isActive = (path: string[]) => selected?.length === path.length && path.every((s, i) => selected[i] === s)

  return (
    <div className="rgt-panel" style={{ margin: '8px 12px', borderRadius: 12, background: 'var(--color-bg-secondary, #f6f7f9)', padding: '8px 10px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 600, marginBottom: 6 }}>
        <MapPin size={14} />
        订单归堆
        {selected && (
          <button type="button" onClick={() => onSelect(null)}
            style={{ marginLeft: 'auto', fontSize: 12, color: '#2563eb', background: 'none', border: 'none' }}>
            清除
          </button>
        )}
      </div>
      {groups.map((city) => {
        const cityOpen = open[city.name] ?? false
        return (
          <div key={city.name}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '4px 2px' }}>
              <button type="button" aria-label="展开"
                onClick={() => setOpen((s) => ({ ...s, [city.name]: !cityOpen }))}
                style={{ background: 'none', border: 'none', padding: 0, transform: cityOpen ? 'rotate(90deg)' : 'none', transition: 'transform .15s' }}>
                <ChevronRight size={14} />
              </button>
              <button type="button" onClick={() => onSelect(isActive([city.name]) ? null : [city.name])}
                style={{ flex: 1, display: 'flex', justifyContent: 'space-between', background: 'none', border: 'none', fontSize: 13,
                  fontWeight: isActive([city.name]) ? 700 : 500, color: isActive([city.name]) ? '#2563eb' : 'inherit', padding: '2px 4px' }}>
                <span>{city.name}</span>
                <span style={{ color: 'var(--color-text-secondary, #6b7280)' }}>{city.count} 单</span>
              </button>
            </div>
            {cityOpen && city.children.map((dist) => {
              const distKey = `${city.name}/${dist.name}`
              const distOpen = open[distKey] ?? false
              return (
                <div key={dist.name} style={{ marginLeft: 20 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '3px 2px' }}>
                    <button type="button" aria-label="展开"
                      onClick={() => setOpen((s) => ({ ...s, [distKey]: !distOpen }))}
                      style={{ background: 'none', border: 'none', padding: 0, transform: distOpen ? 'rotate(90deg)' : 'none', transition: 'transform .15s',
                        visibility: dist.children.length ? 'visible' : 'hidden' }}>
                      <ChevronRight size={13} />
                    </button>
                    <button type="button" onClick={() => onSelect(isActive([city.name, dist.name]) ? [city.name] : [city.name, dist.name])}
                      style={{ flex: 1, display: 'flex', justifyContent: 'space-between', background: 'none', border: 'none', fontSize: 12.5,
                        fontWeight: isActive([city.name, dist.name]) ? 700 : 400, color: isActive([city.name, dist.name]) ? '#2563eb' : 'inherit', padding: '2px 4px' }}>
                      <span>{dist.name}</span>
                      <span style={{ color: 'var(--color-text-secondary, #6b7280)' }}>{dist.count} 单</span>
                    </button>
                  </div>
                  {distOpen && dist.children.map((town) => (
                    <button key={town.name} type="button"
                      onClick={() => onSelect(isActive([city.name, dist.name, town.name]) ? [city.name, dist.name] : [city.name, dist.name, town.name])}
                      style={{ display: 'flex', justifyContent: 'space-between', width: 'calc(100% - 20px)', marginLeft: 20,
                        background: 'none', border: 'none', fontSize: 12, padding: '3px 4px',
                        fontWeight: isActive([city.name, dist.name, town.name]) ? 700 : 400,
                        color: isActive([city.name, dist.name, town.name]) ? '#2563eb' : 'inherit' }}>
                      <span>{town.name}</span>
                      <span style={{ color: 'var(--color-text-secondary, #6b7280)' }}>{town.count} 单</span>
                    </button>
                  ))}
                </div>
              )
            })}
          </div>
        )
      })}
    </div>
  )
}
