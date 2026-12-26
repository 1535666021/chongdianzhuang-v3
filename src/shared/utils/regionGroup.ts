/* ============================================================
 * P0-330 订单归堆引擎（纯函数层，双端同源零容器分支）
 * 口径（甲方 12-26 13:22 终稿）：市→县(区)→镇 三级
 *  - 市辖区（名以「区」结尾）→ 区即叶子，不再下钻
 *  - 县/县级市（名以「县/市」结尾）→ 必须下钻到镇，镇为最小单位
 *  - 每级显示单数；未命中外地单归「其他」桶
 * 归类=展示派生索引，禁改订单原始地址字段（红线4）
 * ============================================================ */
import { extractAreaChain } from './groupTags'

export interface RegionClass {
  city: string        // 市级组名（如「安庆市」）
  district: string    // 县/区组名
  township: string    // 镇组名；市辖区叶=本区名
  isDistrictLeaf: boolean // true=市辖区（区即叶子）
}

export interface RegionGroupNode {
  name: string
  count: number
  children: RegionGroupNode[]
}


function stripNonHan(text: string): string {
  return text.replace(/^[^一-龥]+/, '').replace(/[^一-龥]+$/, '')
}

/** 市辖区判定：区县名以「区」结尾（迎江区/大观区）；县/县级市以「县/市」结尾继续下钻 */
function isMunicipalDistrict(name: string): boolean {
  return name.endsWith('区')
}

/** 单地址 → 三级归类；全解析不出=外地/未命中 → null（归「其他」桶） */
export function classifyRegion(address: string): RegionClass | null {
  if (!address) return null
  const chain = extractAreaChain(address)
  if (!chain) return null
  // 链顶取市；无市退省（直辖市级）；再退区县（省直辖县场景）
  const city = chain.city || chain.province || ''
  let district = chain.district || ''
  if (city && !district) {
    // 县级市（潜山市/桐城市/天长市）：市后第二级「市」升作区县层（甲方口径：县级市必须下钻镇）
    const rest = address.replace(chain.province || '', '').replace(city, '')
    district = stripNonHan(rest.match(/([^省市区县\s0-9A-Za-z\-]{1,8}?市)/)?.[1] || '') || ''
  }
  if (!city || !district) return null
  if (isMunicipalDistrict(district)) {
    // 市辖区：区即叶子，镇不下钻
    return { city, district, township: district, isDistrictLeaf: true }
  }
  // 县/县级市：下钻镇，无镇解析（地址缺镇段）→ 镇级用「(未标镇)」占位保证三级齐
  const township = chain.township || '(未标镇)'
  return { city, district, township, isDistrictLeaf: false }
}

/** 全量订单 → 三级树（市→区县→镇，每级 count；未命中归「其他」叶） */
export function buildRegionGroups<T extends { address: string }>(orders: T[]): RegionGroupNode[] {
  const cityMap = new Map<string, Map<string, Map<string, number>>>()
  let other = 0
  for (const o of orders) {
    const c = classifyRegion(o.address || '')
    if (!c) { other++; continue }
    if (!cityMap.has(c.city)) cityMap.set(c.city, new Map())
    const dm = cityMap.get(c.city)!
    if (!dm.has(c.district)) dm.set(c.district, new Map())
    const tm = dm.get(c.district)!
    tm.set(c.township, (tm.get(c.township) || 0) + 1)
  }
  const nodes: RegionGroupNode[] = []
  for (const [city, dm] of cityMap) {
    const cityCount = [...dm.values()].reduce((s, tm) => s + [...tm.values()].reduce((a, b) => a + b, 0), 0)
    nodes.push({
      name: city, count: cityCount,
      children: [...dm.entries()].map(([district, tm]) => ({
        name: district,
        count: [...tm.values()].reduce((a, b) => a + b, 0),
        children: [...tm.entries()].map(([township, n]) => ({ name: township, count: n, children: [] })),
      })),
    })
  }
  nodes.sort((a, b) => b.count - a.count)
  if (other > 0) nodes.push({ name: '其他', count: other, children: [] })
  return nodes
}

/** 路径过滤：选中 [市,区县,镇] 前缀（null=全部） */
export function matchRegionClass(address: string, path: string[] | null): boolean {
  if (!path || !path.length) return true
  const c = classifyRegion(address || '')
  if (!c) return path[0] === '其他'
  const chain = [c.city, c.district, c.township]
  return path.every((seg, i) => chain[i] === seg)
}

/* ---- 持久化派生索引（localStorage；幂等=同输入同输出，重复执行零写入） ---- */
const INDEX_KEY = 'cdz_region_group_v1'
export interface RegionIndexEntry { city: string; district: string; township: string; isDistrictLeaf: boolean; v: 1 }
export type RegionIndex = Record<string, RegionIndexEntry>

export function loadRegionIndex(): RegionIndex {
  try {
    const raw = localStorage.getItem(INDEX_KEY)
    const d = raw ? JSON.parse(raw) : {}
    return d && typeof d === 'object' ? d : {}
  } catch {
    return {}
  }
}

/** 增量归类：只补未见过的 orderId，已存在且分类一致的跳过（幂等） */
export function upsertRegionIndex<T extends { id: string; address: string }>(orders: T[], index: RegionIndex): { next: RegionIndex; added: number } {
  let added = 0
  const next = { ...index }
  for (const o of orders) {
    if (next[o.id]) continue
    const c = classifyRegion(o.address || '')
    next[o.id] = c
      ? { city: c.city, district: c.district, township: c.township, isDistrictLeaf: c.isDistrictLeaf, v: 1 }
      : { city: '其他', district: '其他', township: '其他', isDistrictLeaf: true, v: 1 }
    added++
  }
  if (added) {
    try { localStorage.setItem(INDEX_KEY, JSON.stringify(next)) } catch { /* 配额满静默降级为纯派生 */ }
  }
  return { next, added }
}
