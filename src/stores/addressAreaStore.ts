// P0-299 地址缺区：小区→区映射表（零填写·自动学习；纠错权高于学习；本机 localStorage）
import { create } from 'zustand'
import { extractAreaTriple, completeAreaWithHints } from '@/shared/utils/addressArea'

export interface AreaHint {
  district: string
  at: number // 来源订单 createdAt（同小区多区冲突取最近一单）
}

interface AddressAreaState {
  learned: Record<string, Record<string, AreaHint>> // city -> community -> hint
  corrections: Record<string, Record<string, string>> // city -> community -> 甲方纠错区（高于学习）
  learnFromOrders: (orders: { address: string; createdAt?: number }[]) => number
  correct: (city: string, community: string, district: string) => void
}

const STORAGE_KEY = 'cdz_address_area_v1'

function load(): Pick<AddressAreaState, 'learned' | 'corrections'> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return { learned: {}, corrections: {} }
    const d = JSON.parse(raw)
    return { learned: d.learned ?? {}, corrections: d.corrections ?? {} }
  } catch {
    return { learned: {}, corrections: {} }
  }
}
function persist(s: Pick<AddressAreaState, 'learned' | 'corrections'>) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(s))
}
/** 学习∪纠错合并视图（纠错覆盖学习），补全唯一查询口 */
export function mergedHints(s: Pick<AddressAreaState, 'learned' | 'corrections'>): Record<string, Record<string, string>> {
  const out: Record<string, Record<string, string>> = {}
  for (const city of Object.keys(s.learned)) {
    out[city] = {}
    for (const c of Object.keys(s.learned[city])) out[city][c] = s.learned[city][c].district
  }
  for (const city of Object.keys(s.corrections)) {
    out[city] = out[city] ?? {}
    for (const c of Object.keys(s.corrections[city])) out[city][c] = s.corrections[city][c]
  }
  return out
}

export const useAddressAreaStore = create<AddressAreaState>((set, get) => ({
  ...load(),
  learnFromOrders: (orders) => {
    let added = 0
    set((state) => {
      const learned = { ...state.learned }
      for (const o of orders) {
        const t = extractAreaTriple(o.address || '')
        if (!t) continue
        const at = o.createdAt ?? 0
        const cur = learned[t.city]?.[t.community]
        if (cur && cur.at > at) continue // 冲突取最近一单
        learned[t.city] = { ...(learned[t.city] ?? {}), [t.community]: { district: t.district, at } }
        if (!cur || cur.district !== t.district) added++
      }
      persist({ learned, corrections: state.corrections })
      return { learned }
    })
    return added
  },
  correct: (city, community, district) => {
    set((state) => {
      const corrections = { ...state.corrections, [city]: { ...(state.corrections[city] ?? {}), [community]: district } }
      persist({ learned: state.learned, corrections })
      return { corrections }
    })
  },
}))

/** 补全便捷口（解析器/表单双入口共用）：读合并视图 → 纯函数补全 */
export function completeAddressArea(address: string): string {
  if (!address) return address
  const s = useAddressAreaStore.getState()
  return completeAreaWithHints(address, mergedHints(s))
}
