/* ============================================================
 * 解析层核心：类型定义 + 常量 + 工具函数 + 文本切块
 * ============================================================ */

import { BRAND_NAMES } from '@/constants/brands';
import { PLATFORM_NAMES } from '@/constants/platforms';

/* --------------------------------------------------------------
 * 一、类型定义（新系统适配）
 * -------------------------------------------------------------- */

/** 标准订单字段：识别不到的字段为空字符串 */
export interface ParsedOrderItem {
  orderNo: string;
  customerName: string;
  /** P0-133-R2：子品牌/型号（品牌词命中后的剩余部分） */
  subBrand: string;
  /** P0-138：双联系人（外联单） */
  contacts?: Array<{ relation: string; name: string; phone: string }>;
  phone: string;
  address: string;
  brandName: string;
  powerKw: string;
  packageMeters: string;
  vin: string;
  serviceType: string;
  platformName: string;
  remark: string;
  installType: string;
  /** P0-195 新增，只增不改：电表状态（已安装/未申请），流式空值补提 */
  meterStatus?: string;
  /** P0-140-R3：万联流式 */
  vehicleModel?: string;
  pileName?: string;
  installMode?: string;
  appointmentDate: string;
  region: string;
  rawText?: string;
  /** P0-218 任务4：无字段块待补标记（parsedItemsToOrders 转 status='待补'） */
  _pending?: boolean;
  /** P0-304：原始备注全文留存（解析全程除地址外信息段一个字不丢；含被守卫误杀行回补） */
  rawRemark?: string;
  /** P0-304：地址待整理隔离标记（parsedItemsToOrders 转 Order.addressIsolate） */
  _addressIsolate?: boolean;
  /** P0-304：appointmentDate=解析提炼的期望安装时间（P0-229-R2 存量清洗豁免凭据；X月X日归一路径不置此标） */
  appointmentDateSource?: 'expect';
  /** P0-305 双轨：新轨 normalize 结果袋（纯增量；字段语义见 specs/2026-12-22-feature-field-spec.md） */
  _track2?: Track2Fields;
  /** P0-305 双轨对拍差异（字段名/老值/新值/原因）；空数组/缺省=两轨一致 */
  _diff?: ParseDiffEntry[];
}

/** P0-305：新轨字段袋（normalize 独立计算，禁读老轨结果以保持对拍意义） */
export interface Track2Fields {
  orderNo?: string
  meterStatus?: string
  vin?: string
  contacts?: Array<{ relation: string; name: string; phone: string }>
  rawRemark?: string
  appointmentDate?: string
  addressIsolate?: boolean
}

/** P0-305：对拍差异条目 */
export interface ParseDiffEntry {
  field: string
  oldValue: string
  newValue: string
  reason: string
}

/** 批量解析详细结果 */
export interface ParseTextResult {
  /** 解析成功的订单 */
  items: ParsedOrderItem[];
  /** 原文中疑似订单块数量（与 items.length 对不上时预览层必须显著告警） */
  blockCount: number;
  /** P0-219 任务二：同批两两判重被拦截条数 */
  duplicates?: number;
}

/* --------------------------------------------------------------
 * 二、基础正则（模块内统一维护）
 * -------------------------------------------------------------- */

/** 大陆 11 位手机号（带边界） */
export const PHONE_RE = /(^|[^A-Za-z0-9])(1[3-9]\d{9})(?!\d)/;

/** VIN：整 token 17 位且至少含一个字母 */
export const VIN_FULL_RE = /^(?!D|HW)(?=[A-HJ-NPR-Z0-9]*[A-HJ-NPR-Z])[A-HJ-NPR-Z0-9]{17}$/;
/** VIN：全文搜索用 */
export const VIN_SEARCH_RE = /(?<![A-HJ-NPR-Z0-9])(?=[A-HJ-NPR-Z0-9]*[A-HJ-NPR-Z])[A-HJ-NPR-Z0-9]{17}(?![A-HJ-NPR-Z0-9])/g; // P0-279-R1：17位带边界，20位工单号不再误收为VIN
/** 功率：数字 + kW/千瓦 */
export const POWER_RE = /(\d+(?:\.\d+)?)\s*(?:kw|千瓦)/i;
/** 米数：数字 + 米 */
export const METERS_RE = /(\d+)\s*(?:米|m|meter)/i;
/** 日期 token */
export const DATE_TOKEN_RE = /^\d{4}[-/]\d{1,2}[-/]\d{1,2}$/;
/** 时间 token */
export const TIME_TOKEN_RE = /^\d{1,2}:\d{2}(:\d{2})?$/;
/** 行首时间戳前缀 */
export const TIMESTAMP_PREFIX_RE = /^\d{4}[-/]\d{1,2}[-/]\d{1,2}[ T]\d{1,2}:\d{2}(:\d{2})?\s*/;
/** 键值行 */
export const KEY_VALUE_RE = /^([\u4e00-\u9fa5A-Za-z]{2,10})[:：]\s*(.*)$/;
/** P0-237：行首项目符号（·•∙‣⁃▪▫・●○）清洗——群公告行首带符号时键值口失配的唯一清洗出口 */
export const KV_BULLET_PREFIX_RE = /^[\u00B7\u2022\u2219\u2023\u2043\u25AA\u25AB\u30FB\u25CF\u25CB\uFF65\*\-]\s*/;

/** 地址片段特征词 */
export const ADDRESS_HINTS = /(省|市|区|县|镇|乡|村|路|街|巷|道|小区|花园|苑|栋|幢|座|单元|室|号|车位|车库)/;
/** 强地址特征 */
export const STRONG_ADDRESS_HINTS = /(小区|栋|幢|单元|室|车位|车库|路|街|花园|苑|\d)/;

/** 品牌词表（按词长降序） */
export const BRAND_WORDS = [...BRAND_NAMES].sort((a, b) => b.length - a.length);

/** 平台提示词表（按词长降序） */
export const PLATFORM_HINT_WORDS = [...PLATFORM_NAMES].filter((name) => name !== '其他').sort((a, b) => b.length - a.length);

/** 姓名排除词 */
export const NAME_EXCLUDE_RE = /(地下|地面|壁挂|立柱|电表|安装|申请|到货|加急|预约|京东|苏宁|挚达|维修|服务|套包|套餐|预排|上门|检测|拆桩|充电桩|联系|订单号|外联单|编号|地址|电话|备注|车架|用户|省市|小区|街道|工单|日期|订单来源|所属品牌|来源渠道|尊敬|敬爱的|亲爱的|首联)/;

/** 键值块字段映射 */
/** P0-141：预约日期提取排除键清单（权益到期/客服在线等非预约语义键，集中常量禁散落） */
export const APPOINTMENT_EXCLUDE_KEYS = ['权益到期时间', '到期', '客服在线时间', '在线时间', '专属客服']

export const KV_FIELD_KEYS = {
  orderNo: ['订单号', '安装订单号', '安装工单号', '服务编号', '服务单号', '外联单号', '单号', '工单号'], // P0-214 速家别名
  customerName: ['客户名称', '订单姓名', '客户姓名', '联系人', '车主姓名', '姓名', '用户姓名', '车主', '客户', '姓名信息', '联系人姓名', '购车人/电话', '联系人/电话', '购车人', '购车人姓名', '用户'],
  phone: ['订单电话', '真实号码', '客户手机', '用户电话', '联系人电话', '车主电话', '电话', '联系电话'], // P0-227 R1：'订单电话'首位置，显式键优先于 extractPhone 兜底，防项目经理电话等行顺序顶包 // P0-214 // P0-218 T1：显式'电话'先于兜底'联系电话'，防技术支持行顶包
  address: ['安装地址', '用户地址', '收件地址', '详细地址', '地址'], // P0-214
  brandName: ['服务品牌', '品牌', '所属品牌'],
  powerKw: ['功率'],
  packageMeters: ['套包米数', '套包'], // P0-214
  vin: ['车架号'],
  serviceType: ['服务类型', '购买套包'],
  platformName: ['运营商', '平台', '信息来源', '渠道', '来源', '工单来源'],
} as const;

export const P0195_GLUED_ORDER_RE = /[DW]\d{12,16}(?:WL)?|W\d{12,14}/; // P0-219 1c：由 parser-engines 归并（只移动不改语义）
export const P0195_GLUED_PHONE_RE = /1[3-9]\d{9}/; // P0-219 1c：由 parser-engines 归并（只移动不改语义）
export const P0195_GLUED_VIN_RE = /[A-HJ-NPR-Z][A-HJ-NPR-Z0-9]{16}/i; // P0-219 1c：由 parser-engines 归并（只移动不改语义）
export const P0195_GLUED_INSTALL_RE = /地下|地面壁挂|壁挂|立柱|吊装/g; // P0-219 1c：由 parser-engines 归并（只移动不改语义）
export const P0195_GLUED_BRAND_RE = /广汽埃安|五菱|特斯拉|比亚迪|吉利|领克|欧拉|长安|奇瑞|零跑|哪吒|小鹏|理想|蔚来|问界|极氪|深蓝|宝骏|埃安|熊猫|缤果|海鸥|海豚|五菱宏光|宏光|MINIEV/; // P0-219 1c：由 parser-engines 归并（只移动不改语义）
export const P0195_GLUED_PLATFORM_RE = /挚达|循道|一航|国网|特来电|星星充电|云快充|小蜂|万帮/; // P0-219 1c：由 parser-engines 归并（只移动不改语义）

// P0-219 任务一 1a：兜底键统一守卫（唯一出口）。口径：兜底写入仅当对应显式键族全空时生效。
export const FALLBACK_GUARD_KEYS: Readonly<Record<string, readonly string[]>> = {
  _userinfo_name: ['订单姓名', '客户姓名', '姓名', '客户名称', '联系人', '用户姓名', '车主姓名'],
  联系电话: ['真实号码', '客户手机', '用户电话', '联系人电话', '车主电话', '电话'],
  车架号: ['VIN', '车架号'],
};
export function canSetFallback(kv: Map<string, string>, fallbackKey: string): boolean {
  const explicitKeys = FALLBACK_GUARD_KEYS[fallbackKey];
  if (!explicitKeys) return true;
  return !explicitKeys.some((k) => kv.has(k) && Boolean(kv.get(k)));
}

/** 键值块中归入备注的键 */
export const KV_REMARK_KEYS = ['备注', '首联信息', '安装备注', '用户需求', '工单描述', '服务说明', '备注信息', '需求说明', '客户要求', '特殊要求', '安装要求', '服务备注', '工单备注', '需求备注', '客户备注', '安装说明', '服务需求', '工单信息', '补充说明', '其他说明', '备注说明', '客户描述', '需求描述', '服务描述', '工单要求', '安装需求', '特殊说明', '补充信息', '附加信息', '附加说明'];

/** 已知但无需保留的键 */
export const KV_DISCARD_KEYS = new Set([
  '服务商', '接件时间', '单据类型', '服务性质',
  '创建人', '工单状态', '客户ID', '安装城市', '用户购车信息',
  '关联车辆订单号', '车型', '家充权益', '车辆订单状态', '交付时间',
  '剩余积分', '工单关键节点', '工单创建', '创建类型', '反馈结果',
]);

/** 独立行丢弃词 */
export const STANDALONE_DISCARD = new Set([
  ...KV_DISCARD_KEYS,
  '运营商', '信息来源', '工单来源', '平台', '渠道',
]);

/* --------------------------------------------------------------
 * 三、工具函数
 * -------------------------------------------------------------- */

export function emptyItem(): ParsedOrderItem {
  return {
    orderNo: '',
    customerName: '',
    subBrand: '',
    vehicleModel: '',
    pileName: '',
    installMode: '',
    phone: '',
    address: '',
    brandName: '',
    powerKw: '',
    packageMeters: '',
    vin: '',
    serviceType: '',
    platformName: '',
    remark: '',
    installType: '',
    appointmentDate: '',
    region: '',
    rawRemark: '',
  };
}

export function extractPhone(text: string): string {
  const m = text.match(PHONE_RE);
  return m ? m[2] : '';
}

export function pickKv(kv: Map<string, string>, keys: readonly string[]): string {
  for (const key of keys) {
    const value = kv.get(key);
    if (value) return value;
  }
  return '';
}

export function cleanAddressText(addr: string): string {
  let text = addr.trim();
  text = text.replace(/^安装地址[:：]\s*/, '');
  text = text.replace(/^[\u4e00-\u9fa5]{2,4}省\s+[\u4e00-\u9fa5]{2,4}市\s+/, '');
  return text.trim();
}

export function extractBrandName(text: string): string {
  const lower = text.toLowerCase();
  for (const word of BRAND_WORDS) {
    if (lower.includes(word.toLowerCase())) return word;
  }
  return '';
}

export function extractPlatformName(text: string): string {
  for (const word of PLATFORM_HINT_WORDS) {
    if (text.includes(word)) return word;
  }
  return '';
}

export function stripWordFromText(text: string, word: string): string {
  if (!word) return text;
  let result = text;
  let idx = result.indexOf(word);
  while (idx >= 0) {
    const before = idx === 0 ? '' : result.charAt(idx - 1);
    const after = idx + word.length >= result.length ? '' : result.charAt(idx + word.length);
    const isBoundary = (ch: string) => ch === '' || !/[\u4e00-\u9fa5A-Za-z0-9]/.test(ch);
    if (isBoundary(before) && isBoundary(after)) {
      result = `${result.slice(0, idx)} ${result.slice(idx + word.length)}`;
      idx = result.indexOf(word, idx + 1);
    } else {
      idx = result.indexOf(word, idx + word.length);
    }
  }
  return result.replace(/\s{2,}/g, ' ').trim();
}

export function fillFallbacks(item: ParsedOrderItem, blockText: string): void {
  if (!item.phone) item.phone = extractPhone(blockText);
  // P0-227 R2：奇瑞专属姓名（"尊敬的/[钱某/]"三联行），一切姓名兜底之前先取
  if (!item.customerName) {
    const cheryM = blockText.match(/尊敬[的的]*\s*[【\[]\s*([\u4e00-\u9fa5]{2,4})\s*[】\]]/s);
    if (cheryM) item.customerName = cheryM[1];
  }
  // P0-096：姓名候选/兜底统一排除品牌词与平台词（引用既有常量），禁止冒充姓名
  const isForbiddenName = (w: string) => NAME_EXCLUDE_RE.test(w) || BRAND_WORDS.some((b) => w.includes(b) || b.includes(w)) || PLATFORM_HINT_WORDS.some((p) => w.includes(p) || p.includes(w));
  if (!item.customerName) {
    const nameKv = blockText.match(/(?:客户姓名|联系人|车主姓名|姓名|用户姓名|车主|客户|姓名信息|联系人姓名)[:：]\s*([^\n\r]{2,6})/);
    const name = nameKv?.[1]?.trim() ?? '';
    if (name.length >= 2 && name.length <= 6 && !/\d/.test(name) && !isForbiddenName(name)) item.customerName = name;
  }
  if (!item.customerName) {
    const names = `${item.remark}\n${blockText}`.matchAll(/([\u4e00-\u9fa5]{2,4})(?:先生|女士|小姐|师傅)?/g);
    for (const match of names) {
      if (!isForbiddenName(match[1])) {
        item.customerName = match[1];
        break;
      }
    }
  }
  if (!item.address) {
    const addressCandidates = blockText.split(/\r?\n/).map((line) => {
      const start = line.search(/(?:[\u4e00-\u9fa5]{2,4}省)?[\u4e00-\u9fa5]{2,4}市/);
      return cleanAddressText(start >= 0 ? line.slice(start) : line);
    }).filter((line) => ADDRESS_HINTS.test(line) && STRONG_ADDRESS_HINTS.test(line));
    const remarkCandidates = item.remark.split(/\r?\n/).map(cleanAddressText).filter((line) => ADDRESS_HINTS.test(line) && STRONG_ADDRESS_HINTS.test(line));
    item.address = addressCandidates.sort((a, b) => b.length - a.length)[0] || remarkCandidates.sort((a, b) => b.length - a.length)[0] || '';
  }
  if (!item.vin) {
    const all = blockText.match(VIN_SEARCH_RE) ?? [];
    const found = all.find((v) => v !== item.orderNo && !/^(?:D|HW)/.test(v));
    if (found) item.vin = found;
  }
  // R2-C：桩产品/套包/日期统一回填（对流式与兜底路径均生效）
  if (!item.powerKw) item.powerKw = blockText.match(/桩产品功率[:：]\s*(\d+(?:\.\d+)?)/)?.[1] ?? '';
  if (!item.packageMeters) item.packageMeters = blockText.match(/套包信息[:：]\s*(\d+)\s*米/)?.[1] ?? '';
  if (!item.brandName) {
    const m = blockText.match(/桩产品名称[:：]\s*([^\s:：]+)/);
    if (m) item.brandName = extractBrandName(m[1]) || m[1].split('-')[0].trim();
  }
  // P0-227 R4：安装方式回填（仅当为空，R2-C 同款回填位；g 正则全匹配，末位命中使"壁挂"优先于"地下"）
  if (!item.installMode) {
    const imM = item.remark.match(P0195_GLUED_INSTALL_RE);
    if (imM) item.installMode = imM[imM.length - 1];
  }
  // P0-229 R1：全文日期扫描写 appointmentDate 已停用——导入路径一律不写预约日期，改走人工预约（约装日历）。
  // 被跳过的日期行原文仍可见于 remark（非 KV 行已在 parser-engines 落入 remark）；P0-141 排除键语义随之退役。
  if (item.powerKw) {
    const m = item.powerKw.match(/(\d+(?:\.\d+)?)/);
    if (m) item.powerKw = m[1];
  } else {
    const m = (item.serviceType + ' ' + item.remark).match(POWER_RE) ?? blockText.match(POWER_RE);
    if (m) item.powerKw = m[1];
  }
  if (item.packageMeters) {
    const m = item.packageMeters.match(/(\d+)/);
    if (m) item.packageMeters = m[1];
  } else {
    const m = (item.serviceType + ' ' + item.remark).match(METERS_RE) ?? blockText.match(METERS_RE);
    if (m) item.packageMeters = m[1];
  }
  if (!item.brandName) {
    item.brandName = extractBrandName(item.serviceType + ' ' + blockText);
  }
  if (!item.platformName) {
    item.platformName = extractPlatformName(item.serviceType + ' ' + item.remark) || extractPlatformName(blockText);
  }
  if (item.platformName && item.remark.includes(item.platformName)) {
    item.remark = stripWordFromText(item.remark, item.platformName);
  }
}

/* --------------------------------------------------------------
 * 四、文本切块
 * -------------------------------------------------------------- */

export const DATE_SEP_RE = /^[—\-–=\s]*\d{4}[-/年]\d{1,2}[-/月]\d{1,2}[日]?\s*[—\-–=\s]*$/;

export function isSpeakerLine(line: string): boolean {
  // P0-132：发送人行本身被「」包裹（微信导出），先剥「」包装再判定
  line = line.replace(/^[「『]+|[」』]+$/g, '')
  if (line.length > 30) return false;
  if (!/\s\d{1,2}:\d{2}$/.test(line)) return false;
  if (KEY_VALUE_RE.test(line)) return false;
  if (/[【】「』]/.test(line)) return false;
  // P0-132：微信导出发送人包装行（发送人+符号+手机号+HH:MM）同为元信息行；
  // 仅当该行含订单必要字段（地址/套餐/桩产品/功率等）时才豁免
  if (PHONE_RE.test(line) && (ADDRESS_HINTS.test(line) || /套餐|套包|订单号|桩产品|kW|千瓦|充电|安装地址/.test(line))) return false;
  return true;
}

export function isBlockMarker(line: string): boolean {
  return line === '【订单信息】' || line === '公告' || line === '群公告' || /^【.*(订单|公告).*】$/.test(line)
    || /^【[^】]*(套包内容|安装流程|注意事项|温馨提示|服务热线|客服热线|服务时间|权益说明|权益详情)[^】]*】$/.test(line); // P0-227 R6
}

export const SEPARATOR_LINE_RE = /^[-—–=＊*·•~#\s]{3,}$/;
export const ORDER_INDEX_LINE_RE = /^第\s*\d+\s*[单条笔]\s*$/;

export const ORDER_START_KEYS = new Set([
  '订单号', '安装订单号', '安装工单号', '服务编号', '服务单号', '外联单号',
  '用户信息', '订单姓名', '客户姓名', '联系人', '车主姓名',
]);
export const PHONE_START_KEYS = new Set(['用户信息', '真实号码', '客户手机', '用户电话']);
export const ORDER_NO_KEYS = new Set([
  '订单号', '安装订单号', '安装工单号', '服务编号', '服务单号', '外联单号',
]);

export function looksLikeOrderStart(line: string): boolean {
  const kv = line.match(KEY_VALUE_RE);
  if (kv) return ORDER_NO_KEYS.has(kv[1]);
  if (/^【.+】$/.test(line)) return true;
  return extractPhone(line) !== '';
}

export function isOrderLikeBlock(block: string): boolean {
  if (extractPhone(block)) return true;
  return block.split('\n').some((line) => {
    const m = line.match(KEY_VALUE_RE);
    return m ? ORDER_START_KEYS.has(m[1]) : false;
  });
}

export function splitRepeatedKeyBlock(block: string): string[] {
  const lines = block.split('\n');
  const kvCount = lines.filter((l) => KEY_VALUE_RE.test(l)).length;
  if (kvCount < 2) return [block];
  const result: string[] = [];
  let cur: string[] = [];
  let seenStartKeys = new Set<string>();
  let seenPhones = new Set<string>();
  const flush = () => {
    if (cur.length > 0) {
      result.push(cur.join('\n'));
      cur = [];
    }
  };
  for (const line of lines) {
    const kv = line.match(KEY_VALUE_RE);
    const phone = extractPhone(line);
    let startNew = false;
    if (kv) {
      if (ORDER_START_KEYS.has(kv[1]) && seenStartKeys.has(kv[1])) startNew = true;
      if (PHONE_START_KEYS.has(kv[1]) && phone !== '' && seenPhones.size > 0 && !seenPhones.has(phone)) startNew = true;
    }
    if (startNew) {
      flush();
      seenStartKeys = new Set();
      seenPhones = new Set();
    }
    cur.push(line);
    if (kv && ORDER_START_KEYS.has(kv[1])) seenStartKeys.add(kv[1]);
    if (phone) seenPhones.add(phone);
  }
  flush();
  return result;
}

export function splitFlowBlockByPhone(block: string): string[] {
  const lines = block.split('\n');
  const kvCount = lines.filter((l) => KEY_VALUE_RE.test(l)).length;
  if (kvCount >= 2) return [block];
  const phones = new Set<string>();
  for (const line of lines) {
    const p = extractPhone(line);
    if (p) phones.add(p);
  }
  if (phones.size < 2) return [block];
  const result: string[] = [];
  let cur: string[] = [];
  for (const line of lines) {
    const hasPhone = extractPhone(line) !== '';
    if (hasPhone && cur.some((l) => extractPhone(l) !== '')) {
      result.push(cur.join('\n'));
      cur = [];
    }
    cur.push(line);
  }
  if (cur.length > 0) result.push(cur.join('\n'));
  return result;
}

export function splitOrderBlocks(rawText: string): string[] {
  const lines = rawText.split(/\r?\n/);
  const rough: string[] = [];
  let current: string[] = [];
  const flush = () => {
    if (current.length > 0) {
      rough.push(current.join('\n'));
      current = [];
    }
  };
  const nextStartsOrder = (from: number): boolean => {
    for (let j = from; j < lines.length; j++) {
      const t = lines[j].trim();
      if (!t) continue;
      if (isSpeakerLine(t) || isBlockMarker(t) || SEPARATOR_LINE_RE.test(t) || ORDER_INDEX_LINE_RE.test(t)) return true;
      return looksLikeOrderStart(t);
    }
    return false;
  };
  for (let i = 0; i < lines.length; i++) {
    // P0-132：微信导出空格分隔手机号（139 0000 1111）归一为连续11位，后续PHONE_RE全链零改动
    const line = lines[i].trim().replace(/(1[3-9]\d)[\s-](\d{4})[\s-](\d{4})(?!\d)/g, '$1$2$3');
    if (!line) {
      if (current.length > 0 && nextStartsOrder(i + 1)) flush();
      continue;
    }
    if (DATE_SEP_RE.test(line) || /微信群上的聊天记录|请查收|聊天记录如下[:：]?$/.test(line) || /^Dear\b/i.test(line) || /^群公告$/.test(line)) {
      if (current.length > 0 && nextStartsOrder(i + 1)) flush();
      continue;
    }
    if (isSpeakerLine(line) || isBlockMarker(line) || SEPARATOR_LINE_RE.test(line) || ORDER_INDEX_LINE_RE.test(line)) {
      flush();
      continue;
    }
    current.push(line);
  }
  flush();
  const blocks: string[] = [];
  for (const block of rough) {
    for (const sub of splitRepeatedKeyBlock(block)) {
      blocks.push(...splitFlowBlockByPhone(sub));
    }
  }
  // P0-132：剥离块首尾成对英文/中文引号（微信导出装饰），再交字段抽取
  // P0-195-R1 新增，只增不改：行首锚点再切分守卫——块内某行（非首行）行首匹配
  // 单号锚点（可带 X月X日 前缀）→ 从该行切为新块；发送者行/相邻粘连单不再同块合成妖单。
  // 守卫失败（无锚点行）原样回落既有切块结果，既有空行/说话人逻辑零改动。
  const anchored: string[] = [];
  const BLOCK_START_ORDER_RE = /^(?:\d{1,2}月\d{1,2}日)?[DW]\d{10,}\w*/;
  for (const block of blocks) {
    const bl = block.split('\n');
    if (bl.length < 2) { anchored.push(block); continue; }
    const cut = bl.findIndex((l, idx) => idx > 0 && BLOCK_START_ORDER_RE.test(l.trim()));
    if (cut === -1) { anchored.push(block); continue; }
    anchored.push(bl.slice(0, cut).join('\n'));
    anchored.push(bl.slice(cut).join('\n'));
  }
  return anchored.map((b) => b.replace(/^[\"\"\"\'']+|[\"\"\"\'']+$/g, ''));
}
