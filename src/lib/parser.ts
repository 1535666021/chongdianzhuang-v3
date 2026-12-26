/* ============================================================
 * 解析层入口：对外 API + 转换 + 去重
 * ============================================================ */

import { completeAddressArea } from '@/stores/addressAreaStore'
import type { Order, Platform, OrderStatus, Region, InstallType } from '@/types';
import type { ParsedOrderItem, ParseTextResult } from './parser-core';
import { splitOrderBlocks } from './parser-core';
import { parseBlock, hasAnyField } from './parser-engines';
import { isDualTrackCompareOn, normalizeTrack2, computeParseDiff } from './parserNormalize'; // P0-305 双轨对拍闸
import { REGIONS } from '@/constants/order';

/* --------------------------------------------------------------
 * 八、对外入口
 * -------------------------------------------------------------- */

export function parseOrderTextDetailed(rawText: string): ParseTextResult {
  const blocks = splitOrderBlocks(rawText);
  const items: ParsedOrderItem[] = [];
  for (const block of blocks) {
    const item = parseBlock(block);
    // P0-305 双轨对拍闸：新轨 normalize 纯增量（老引擎输出零变化），开关关闭零开销；差异挂 _diff 供对拍视图
    if (isDualTrackCompareOn()) {
      const t2 = normalizeTrack2(block)
      item._track2 = t2
      const d = computeParseDiff(item, t2)
      if (d.length) item._diff = d
    }
    if (hasAnyField(item)) {
      item.rawText = block;
      items.push(item);
    } else if (block.trim()) {
      // P0-218 任务4：无字段块不再静默丢弃——入待补列表（原文保留，态标待补）
      (item as ParsedOrderItem & { _pending?: boolean })._pending = true;
      item.rawText = block;
      items.push(item);
    }
  }
  // P0-219 任务二：同批两两判重（phone/orderNo/vin 任一非空且相同→保留首条，其余拦截）
  const seen = new Set<string>();
  const deduped: ParsedOrderItem[] = [];
  let duplicates = 0;
  for (const it of items) {
    const keys = [it.phone, it.orderNo, it.vin].filter((v): v is string => Boolean(v));
    if (keys.some((k) => seen.has(k))) { duplicates++; continue; }
    keys.forEach((k) => seen.add(k));
    deduped.push(it);
  }
  return { items: deduped, blockCount: blocks.length, duplicates };
}

export function parseOrderText(rawText: string): ParsedOrderItem[] {
  return parseOrderTextDetailed(rawText).items;
}

/* --------------------------------------------------------------
 * 九、转换：ParsedOrderItem[] → Order[]
 * -------------------------------------------------------------- */

export function parsedItemsToOrders(items: ParsedOrderItem[]): Order[] {
  const now = Date.now();
  return items.map((it, idx) => ({
    id: `parsed_${now}_${idx}`,
    customerName: it.customerName || '',
    phone: it.phone || '',
    address: completeAddressArea(it.address || ''), // P0-299 缺区自动补（解析入口，与表单同一出口）
    brandName: it.brandName || '',
    subBrand: it.subBrand || '',
    contacts: it.contacts || [],
    vehicleModel: it.vehicleModel || '',
    pileName: it.pileName || '',
    installMode: it.installMode || '',
    powerKw: it.powerKw || '',
    packageMeters: it.packageMeters || '',
    vin: it.vin || '',
    serviceType: it.serviceType || '',
    platformName: it.platformName || (it.brandName === '比亚迪' ? '均胜' : ''), // P0-304-R1：比亚迪且识别不出平台→默认均胜（甲方可手动改）
    remark: it.remark || '',
    orderNo: it.orderNo || '',
    status: ((it as ParsedOrderItem & { _pending?: boolean })._pending ? '待补' : '待办') as OrderStatus,
    createdAt: now,
    updatedAt: now,
    actualProfit: 0,
    materialCost: 0,
    laborCost: 0,
    platformFee: 0,
    materials: [],
    rawText: it.rawText || '',
    rawRemark: it.rawRemark || '', // P0-304：原始备注全文留存
    parseDiff: it._diff || [], // P0-305：双轨对拍差异
    track2: it._track2, // P0-305：新轨结果袋
    addressIsolate: it._addressIsolate || false, // P0-304：地址待整理隔离标记
    appointmentDateSource: it.appointmentDateSource, // P0-304：期望时间凭据（purge 豁免）
    /* ---- 必填字段默认值 ---- */
    platform: '其他' as Platform,
    region: (REGIONS.includes(it.region as Region) ? it.region : '其他') as Region,
    appointmentDate: it.appointmentDate || undefined,
    notes: '',
    meterStatus: '未安装' as const,
    installType: (it.installType as InstallType) || '其他',
  }));
}

/* --------------------------------------------------------------
 * 十、去重：过滤已存在的解析项
 * -------------------------------------------------------------- */

export function filterNewParsedItems(
  items: ParsedOrderItem[],
  existingOrders: Order[]
): { fresh: ParsedOrderItem[]; duplicated: ParsedOrderItem[] } {
  const fresh: ParsedOrderItem[] = [];
  const duplicated: ParsedOrderItem[] = [];
  for (const item of items) {
    const isDup = existingOrders.some(
      (o) =>
        (item.phone && o.phone === item.phone) ||
        (item.orderNo && o.orderNo === item.orderNo) ||
        (item.vin && o.vin === item.vin)
    );
    if (isDup) duplicated.push(item);
    else fresh.push(item);
  }
  return { fresh, duplicated };
}

/* 兼容老系统：重新导出核心类型 */
export type { ParsedOrderItem, ParseTextResult } from './parser-core';
