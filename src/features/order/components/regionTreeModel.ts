// P0-265-C 区域树纯模型（runner 可测）
import type { Order } from '@/types'
import { extractAreaChain } from '@/shared/utils/groupTags'

// 区域路径过滤订单（地址包含每一级片段）
export function matchRegionPath(o: Order, path: string[] | null): boolean {
  if (!path || !path.length) return true
  const addr = o.address || ''
  // 「未知区域」是树内兜底标签，非地址子串：特判=extractAreaChain 无任何层级命中
  if (path.length === 1 && path[0] === '未知区域') {
    const chain = extractAreaChain(addr)
    return !chain || ![chain.province, chain.city, chain.district, chain.township].some(Boolean)
  }
  return path.every((seg) => addr.includes(seg))
}
