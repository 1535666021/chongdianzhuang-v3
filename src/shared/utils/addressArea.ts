// P0-299 地址缺区补全：纯函数层（双入口同一出口的唯一实现，store 只做数据/持久化）
// 规则：解析出「市」后无区/县层级 → 按学习表（小区/村名包含匹配）自动插区；已有区/县一律不动

const CITY_RE = /^(.+?市)/
// 小区/村名后缀表（学习提取用；补全匹配用包含，不需命中后缀）
const COMMUNITY_SUFFIX_RE = /([\u4e00-\u9fa5A-Za-z0-9]{2,20}?(?:小区|新村|花园|家园|公馆|公寓|大厦|苑|城|府|湾|里|庄|庭|郡|墅|村|山庄|组团|街区))/g

/** 从完整地址提取 (城市, 区/县, 小区/村) 三元组；结构不齐返回 null（学习跳过） */
export function extractAreaTriple(address: string): { city: string; district: string; community: string } | null {
  const city = address.match(CITY_RE)?.[1]
  if (!city) return null
  const district = address.slice(city.length).match(/^([^省市区县]{1,10}?[区县])/)?.[1]
  if (!district) return null
  const rest = address.slice(city.length + district.length)
  const hits = [...rest.matchAll(COMMUNITY_SUFFIX_RE)].map((m) => m[1])
  const community = hits[hits.length - 1]
  if (!community) return null
  return { city, district, community }
}

/** 缺区判定：有「市」且市后第一时间无区/县层级（「小区/社区/园区/校区」的"区"不算行政区划） */
export function isAddressMissingArea(address: string): boolean {
  if (!address) return false
  const city = address.match(CITY_RE)?.[1]
  if (!city) return false
  const m = address.slice(city.length).match(/^([^省市区县]{1,10}?[区县])/)
  if (!m) return true
  return /(小区|社区|园区|校区|街区)$/.test(m[1]) // "阳光小区"尾部"区"不是区县层级
}

/** 补全唯一出口：命中学习表（小区/村名包含匹配）→ 市后插入区；未命中/已有区原样返回 */
export function completeAreaWithHints(address: string, hints: Record<string, Record<string, string>>): string {
  if (!isAddressMissingArea(address)) return address
  const city = address.match(CITY_RE)![1]
  const tail = address.slice(city.length)
  for (const community of Object.keys(hints[city] ?? {})) {
    if (tail.includes(community)) return city + hints[city][community] + tail
  }
  return address
}
