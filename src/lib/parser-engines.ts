/* ============================================================
 * 解析引擎：键值块解析 + 流式块解析 + 分发器
 * 流式表格行解析器已拆至 parser-stream.ts（P0-090-R2）
 * ============================================================ */

import type { ParsedOrderItem } from './parser-core';
import { APPOINTMENT_EXCLUDE_KEYS, canSetFallback, P0195_GLUED_ORDER_RE, P0195_GLUED_PHONE_RE, P0195_GLUED_VIN_RE, P0195_GLUED_INSTALL_RE, P0195_GLUED_BRAND_RE, P0195_GLUED_PLATFORM_RE
} from './parser-core';
import { BRAND_MAP, PILE_BRAND_KEYWORDS } from '@/constants/brands';
import { REGIONS } from '@/constants/order';
import {
/* ═══════════════════════════════════════════════════════════════
 * P0-219 任务一 1b 分发决策树（与代码逐行对应，图码不一致判返工）
 * 输入块 → parseBlock(block)
 *  ① parseBlockLegacy(block)
 *     ├─ isWanbangBlock ────────────→ parseWanbangBlock → return（万帮块守卫早退）
 *     └─ 否则三路顺序分发：hasKeyValueLine→parseKeyValueBlock
 *        : isStreamTableRow→parseStreamTableRow
 *        : 默认→parseFlowBlock（流式块：compact/万联/粘连三层守卫）
 *     └─ 通用尾：meterStatus 未申请/已安装 修正
 *  ② applyWailianUnified(item) + applyKvNamePriority(item)   ← 平台/名字补丁
 *  ③ isSaneFlowResult(item) → true 即 return（sane 早退）
 *  ④ parseWanlianFlowBlock（万联流路径）
 *  ⑤ 三级兜底：VIN 修正 / HW 前缀处理 / 地址清洗修正
 * 旁注：KV 块行循环含 P0-218 服务时间噪声拦截（SERVICE_TIME_NOISE_RE，仅非键值行）；
 *       全部兜底写入经 canSetFallback 守卫（core FALLBACK_GUARD_KEYS 唯一出口）。
 * ═══════════════════════════════════════════════════════════════ */
  PHONE_RE, VIN_SEARCH_RE, POWER_RE, METERS_RE, KV_BULLET_PREFIX_RE,
  TIMESTAMP_PREFIX_RE, KEY_VALUE_RE,
  ADDRESS_HINTS, STRONG_ADDRESS_HINTS, NAME_EXCLUDE_RE,
  BRAND_WORDS, PLATFORM_HINT_WORDS,
  KV_FIELD_KEYS, KV_REMARK_KEYS, KV_DISCARD_KEYS, STANDALONE_DISCARD,
  emptyItem, extractPhone, pickKv, cleanAddressText, fillFallbacks,
} from './parser-core';
import { isWanbangBlock, parseWanbangBlock } from './parser-wanbang';
import { isStreamTableRow, parseStreamTableRow, sanitizeStreamLikeAddress, STREAM_PILE_ANY_KV_RE } from './parser-stream';

/* R2-B 单号保护：D/HW 开头的字母数字串是订单号，不得入 VIN */

/* P0-195 新增，只增不改：粘连流/W单号新格式 锚点与词表 */
/* P0-195 新增，只增不改：电表状态词表（电表前缀版优先，裸词兜底） */
const P0195_METER_RE = /电表\s*已安装|电表\s*未申请|已安装|未申请/

const ORDER_NO_PREFIX_RE = /^(?:D|HW|BYDAH\d)/; // P0-304-R1：BYDAH 系字母长单号同样受单号保护

/* --------------------------------------------------------------
 * 五、键值块解析
 * -------------------------------------------------------------- */

/** P0-133-R2：子品牌抽取——品牌值命中已知品牌词后剩余部分存subBrand（"吉利银河黑金刚"→吉利+银河黑金刚） */
const KNOWN_BRANDS = ['吉利', '银河', '极氪', '五菱', '挚达', '长安', '零跑', '特斯拉', '比亚迪', '长城', '宝马', '奔驰', '奥迪', '保时捷', '大众', '丰田', '本田', '理想', '蔚来', '小鹏', '问界', '领克', 'smart', '别克', '荣威', '埃安', '哪吒', '深蓝']
const SUB_BRAND_WORDS = [
  '方程豹', '仰望', '腾势', '欧拉', '坦克', '魏牌', '星途', '捷途',
  '深蓝', '阿维塔', '埃安', '昊铂', '乐道', '极狐', '岚图',
  '问界', '智界', '享界', '尊界',
]

function cleanSubBrandRemainder(rest: string): string {
  return rest.replace(/^[\s\-—–/\\]+/, '').trim()
}

function extractSubBrand(item: { brandName?: string; subBrand?: string }): void {
  if (!item.brandName) return
  // P0-246 件2：子品牌词最长命中优先——"比亚迪-方程豹"→方程豹（子品牌词命中优先于母品牌词）
  const subHits = SUB_BRAND_WORDS.filter((w) => item.brandName!.includes(w))
  if (subHits.length > 0) {
    const best = subHits.reduce((a, b) => (b.length > a.length ? b : a))
    const rest = cleanSubBrandRemainder(item.brandName!.replace(best, ''))
    item.brandName = best
    if (rest && !KNOWN_BRANDS.includes(rest)) item.subBrand = rest
    return
  }
  for (const bw of KNOWN_BRANDS) {
    if (item.brandName.startsWith(bw) && item.brandName.length > bw.length) {
      item.subBrand = cleanSubBrandRemainder(item.brandName.slice(bw.length))
      item.brandName = bw
      return
    }
  }
}

// P0-298：D款兜底——备注行「带D款桩」类独立行 subBrand 补抽（只增不改既有抽法；已有 subBrand 不覆盖）
const DUAN_KUAN_RE = /带?([A-Za-z0-9]款)桩/
function extractDuanKuanFromRemark(item: { subBrand?: string; remark?: string }): void {
  if (item.subBrand) return
  for (const line of (item.remark ?? '').split('\n')) {
    const m = line.match(DUAN_KUAN_RE)
    if (m) { item.subBrand = m[1]; return }
  }
}

// P0-218 任务3：群公告服务时间噪声行（仅非键值行拦截，只增不改，禁误杀实质订单行）
// P0-227 R5：行首允许 [·•*\-] 装饰、"群服务时间[:：]"键前缀，其余结构不动；只拦纯噪声行
const SERVICE_TIME_NOISE_RE = /^(?:[·•\*\-]\s*)?(?:【[^】]*服务时间[^】】*】|群服务时间\s*[:：][^\n]*|(?:\d{1,2}[:：]\d{2}\s*[-–—~～至到]+\s*\d{1,2}[:：]\d{2}\s*[、，,；;]?\s*)+(?:法定节假日[^；;，,。\n]*[；;，,]?\s*)?)\s*$/;
// P0-227 R3：销售单号/权益到期时间整行原文留痕（集中常量，禁散落）；默认销售单号不进 orderNo
const RETAIN_KEYS = new Set(['销售单号', '权益到期时间']);
// P0-227 R2：奇瑞姓名三联行（尊敬的／[钱某／]）提取后不得残留 remark
const CHERY_NAME_TRIO_RE = /^(?:尊敬[的的]*|[【\[][^】\]]{1,6}|[】\]])\s*$/;
export function parseKeyValueBlock(block: string): ParsedOrderItem {
  const item = emptyItem();
  const kv = new Map<string, string>();
  const retainedLines: string[] = []; // P0-227 R3：RETAIN_KEYS 命中行的整行原文收集
  const lines = block.split('\n');
  let userInfo = '';
  for (const rawLine of lines) {
    // P0-237：行首项目符号清洗（·•∙等），清洗后入键值口/热线/电话兜底全链判定
    const line = rawLine.replace(TIMESTAMP_PREFIX_RE, '').trim().replace(KV_BULLET_PREFIX_RE, '');
    if (!line) continue;
    const m = line.match(KEY_VALUE_RE);
    if (m) {
      const key = m[1];
      let value = m[2].trim();
      if (KV_DISCARD_KEYS.has(key)) continue;
      if (key === '用户信息' || key === '真实号码') {
        userInfo = value;
        const phoneInInfo = extractPhone(value);
        if (phoneInInfo) {
          const namePart = value.replace(phoneInInfo, '').trim();
          if (namePart) {
            const isChineseOnly = /^[一-龥]+$/.test(namePart);
            if ((!isChineseOnly || !NAME_EXCLUDE_RE.test(namePart)) && canSetFallback(kv, '_userinfo_name')) { // P0-219 1a：仅当显式姓名键族全空
              kv.set('_userinfo_name', namePart);
            }
          }
        } else {
          const trimmed = value.trim();
          if (trimmed) {
            const isChineseOnly = /^[一-龥]+$/.test(trimmed);
            if ((!isChineseOnly || !NAME_EXCLUDE_RE.test(trimmed)) && canSetFallback(kv, '_userinfo_name')) { // P0-219 1a：仅当显式姓名键族全空
              kv.set('_userinfo_name', trimmed);
            }
          }
        }
        continue;
      }
      if (STANDALONE_DISCARD.has(key) && value.length <= 3) continue;
      if (key === '安装地址') {
        const pm = userInfo.match(PHONE_RE);
        if (pm) {
          const phone = pm[2];
          if (value.startsWith(phone)) value = value.slice(phone.length).trim();
        }
      }
      if (key === '客户姓名' && NAME_EXCLUDE_RE.test(value)) continue;
      if ((key === '联系人' || key === '购车人' || key === '购车人/电话' || key === '联系人/电话') && NAME_EXCLUDE_RE.test(value)) continue;
      if (RETAIN_KEYS.has(key)) retainedLines.push(line); // P0-227 R3：整行原文留痕
      kv.set(key, value);
      continue;
    }
    // P0-218 任务3：服务时间噪声行拦截（执行至此的行均为非键值行，KV行已 continue）
    // P0-304：以下丢弃行全文进 rawRemark 留痕（原始备注除地址外一字不丢；L152/L153 误杀行回补）
    if (SERVICE_TIME_NOISE_RE.test(line)) { item.rawRemark = item.rawRemark ? item.rawRemark + '\n' + line : line; continue; }
    if (/^400[\d-]{5,}/.test(line)) { item.rawRemark = item.rawRemark ? item.rawRemark + '\n' + line : line; continue; } // P0-227 R7：纯热线行丢弃（只增）
    if (CHERY_NAME_TRIO_RE.test(line)) { item.rawRemark = item.rawRemark ? item.rawRemark + '\n' + line : line; continue; } // P0-227 R2：姓名三联行剔除，不残留 remark
    if (PHONE_RE.test(line)) { // P0-219 1a：电话兜底统一守卫（core 唯一出口）；守卫不通过也丢弃该行，不入 remark
      // P0-237：网点/项目经理/售后/客服类号码禁入客户电话位；且防自重入——首个兜底电话胜出，禁后写覆盖
      if (canSetFallback(kv, '联系电话') && !kv.has('联系电话') && !/网点电话|项目经理|售后|客服/.test(line)) kv.set('联系电话', extractPhone(line));
      item.rawRemark = item.rawRemark ? item.rawRemark + '\n' + line : line; // P0-304：守卫丢弃行留痕
      continue;
    }
    if (VIN_SEARCH_RE.test(line) && !kv.has('车架号')) {
      const all = line.match(VIN_SEARCH_RE) ?? [];
      const found = all.find((v) => v !== item.orderNo && !ORDER_NO_PREFIX_RE.test(v));
      if (found && canSetFallback(kv, '车架号')) { kv.set('车架号', found); } // P0-219 1a：VIN 兜底统一守卫
      item.rawRemark = item.rawRemark ? item.rawRemark + '\n' + line : line; // P0-304：守卫丢弃行留痕
      continue;
    }
    if (item.remark) item.remark += '\n';
    item.remark += line;
  }
  item.orderNo = pickKv(kv, KV_FIELD_KEYS.orderNo);
  item.customerName = pickKv(kv, KV_FIELD_KEYS.customerName);
  // P0-123：购车人/联系人值剥离粘连电话（"高测试13800001111"→"高测试"）
  if (item.customerName) item.customerName = item.customerName.replace(/1[3-9]\d{9}/g, '').trim()
  if (!item.customerName && kv.has('_userinfo_name')) {
    item.customerName = kv.get('_userinfo_name')!;
  }
  item.phone = pickKv(kv, KV_FIELD_KEYS.phone);
  item.address = cleanAddressText(pickKv(kv, KV_FIELD_KEYS.address));
  item.brandName = pickKv(kv, KV_FIELD_KEYS.brandName);
  // P0-246：品牌原始值子品牌优先归正——pickKv 词表截取先截母品牌（"比亚迪-方程豹 7kW墙盒"→比亚迪），
  // 原始 kv 值仍含方程豹→归正方程豹；直写无品牌键的块扫整块兜底
  const brandRaw246 = [...kv.entries()]
    .filter(([k]) => KV_FIELD_KEYS.brandName.some((bk) => k.includes(bk)))
    .map(([, v]) => v).join(' ')
  const subHit246 = SUB_BRAND_WORDS
    .filter((w) => brandRaw246.includes(w) || (!item.brandName && block.includes(w)))
    .sort((a, b) => b.length - a.length)[0]
  if (subHit246) item.brandName = subHit246
  extractSubBrand(item);
  // P0-133-R2：pickKv对品牌值有词表截取——从kv原始值补抽子品牌（"所属品牌：吉利银河黑金刚"→银河黑金刚）
  const brandRaw = kv.get('所属品牌') || kv.get('品牌') || kv.get('品牌型号')
  if (brandRaw && item.brandName && brandRaw.length > item.brandName.length && !item.subBrand) {
    item.subBrand = brandRaw.slice(item.brandName.length)
  }
  item.powerKw = pickKv(kv, KV_FIELD_KEYS.powerKw);
  item.packageMeters = pickKv(kv, KV_FIELD_KEYS.packageMeters);
  item.vin = pickKv(kv, KV_FIELD_KEYS.vin);
  item.serviceType = pickKv(kv, KV_FIELD_KEYS.serviceType);
  item.platformName = pickKv(kv, KV_FIELD_KEYS.platformName);
  // P0-214：「套包」值解析（kv 原文取，禁止用截取后的 item 值）——形如 "长城-30米7KW安装权益套包"
  const pkgRaw = kv.get('套包') || ''
  if (pkgRaw) {
    if (!item.packageMeters) item.packageMeters = pkgRaw.match(/(\d+(?:\.\d+)?)\s*米/)?.[1] ?? ''
    if (!item.powerKw)       item.powerKw       = pkgRaw.match(/(\d+(?:\.\d+)?)\s*(?:KW|kw|千瓦)/)?.[1] ?? ''
    if (!item.brandName) {
      // P0-246 件2：子品牌词命中优先（"比亚迪-方程豹 7kW墙盒"→方程豹）；无命中回退 KNOWN_BRANDS 最长匹配；歧义保持空禁猜
      const subHit = SUB_BRAND_WORDS.filter((w) => pkgRaw.includes(w)).sort((a, b) => b.length - a.length)[0]
      if (subHit) {
        item.brandName = subHit
      } else {
        const hits = KNOWN_BRANDS.filter((b) => pkgRaw.includes(b))
        const max = Math.max(0, ...hits.map((b) => b.length))
        const best = hits.filter((b) => b.length === max)
        if (best.length === 1) item.brandName = best[0]
      }
    }
  }
  if (userInfo && !item.phone) {
    const pm = userInfo.match(PHONE_RE);
    if (pm) item.phone = pm[2];
  }
  const rawRemark = pickKv(kv, KV_REMARK_KEYS);
  if (rawRemark) {
    if (item.remark) item.remark = rawRemark + '\n' + item.remark;
    else item.remark = rawRemark;
  }
  for (const rl of retainedLines) { // P0-227 R3：留痕行并入 remark（首联值在前、两键原文在后）
    if (item.remark) item.remark += '\n';
    item.remark += rl;
  }
  if (item.remark) item.remark = item.remark.trim();
  fillFallbacks(item, block);
  // P0-123+P0-132调和：群公告块姓名=购车人/联系人字段优先（剥离电话）；
  // 无该字段时不清空——保留独立行退化（"订单来源"值经NAME_EXCLUDE_RE与候选长度过滤永不作姓名，两口径一致）
  if (/订单来源[:：]/.test(block)) {
    const gm = block.match(/购车人\/电话[:：]\s*([^\s\d:：]+)/) || block.match(/联系人\/电话[:：]\s*([^\s\d:：]+)/)
    if (gm) item.customerName = gm[1].trim()
  }
  // P0-136：桩名称品牌兜底（KV块同口径）——现有字段无法确定品牌时按桩名称/车辆型号映射识别（最长匹配，歧义保持原样）
  if (!item.brandName || !KNOWN_BRANDS.includes(item.brandName)) {
    const pileText = (block.match(/桩名称[:：]([^\n]+)/)?.[1] || '') + (block.match(/车辆型号[:：]([^\n]+)/)?.[1] || '')
    if (pileText) {
      const matched = PILE_BRAND_KEYWORDS.filter((e) => pileText.includes(e.kw))
      if (matched.length > 0) {
        const maxLen = Math.max(...matched.map((e) => e.kw.length))
        const best = matched.filter((e) => e.kw.length === maxLen)
        if (best.length === 1) item.brandName = best[0].brand
      }
    }
  }
  extractDuanKuanFromRemark(item)
  return item;
}

/* --------------------------------------------------------------
 * 六、流式块解析
 * -------------------------------------------------------------- */

/* ============================================================
 * P0-249：紧凑流左段地址清洗 + 安庆区县短名归一 + 重复层级去重
 * 只作用于 parseCompactFlowBlock「是/否」分支写入 address 前；
 * 非地址 token（日期区间/预约/权益/电表状态/电源性质）剔除，VIN/手机号残留剔除；
 * 命中安庆区县短名且缺「安庆市」层级→规范「安徽省安庆市+区县+后续」并置 item.region='安庆'（REGIONS 白名单已含安庆）。
 * ============================================================ */
const AQ_COUNTIES = ['怀宁县', '迎江区', '大观区', '宜秀区', '潜山市', '桐城市', '太湖县', '宿松县', '望江县', '岳西县']

// 非地址 token：进地址即污染（甲方实证样例：11.22-11.23/家用电表/权益到期/电表已安装/单位电）
const COMPACT_NON_ADDRESS_TOKEN = /^(?:\d{1,2}\.\d{1,2}(?:-\d{1,2}\.\d{1,2})?|\d{1,2}月\d{1,2}日(?:[-~至]\d{1,2}月\d{1,2}日)?|预约.*|权益.*|安装权益.*|电表已安装|电表已申请|家用电表|单位电(?:表|源)?|电源性质.*|已装表|未装表)$/

/** P0-304：期望安装时间窗提炼——原样保留区间文本（如 12.25-12.26），一单多值取第一个命中；X月X日既有归一路径不动
 * P0-315：X.Y 命中后紧跟功率单位（KW/kW/K/千瓦/W/瓦，大小写不敏感）即跳过该命中继续找下一合法命中——
 * 功率值不当预约日期（甲方 20:26 实证：3.5KW→3.5→过期 294 天）；一单可能同时有功率和真日期，禁直接放弃 */
const EXPECT_POWER_UNIT_AFTER = /^\s*(?:kw|千瓦|k|w|瓦)/i
function extractExpectTime(text: string): string {
  const M1 = /\d{1,2}\.\d{1,2}(?:\s*[-~]\s*\d{1,2}\.\d{1,2})?/g
  let m1: RegExpExecArray | null
  while ((m1 = M1.exec(text)) !== null) {
    if (EXPECT_POWER_UNIT_AFTER.test(text.slice(m1.index + m1[0].length))) continue // P0-315：功率后缀排除，重搜不直接放弃
    return m1[0].replace(/\s+/g, '')
  }
  const m2 = text.match(/权益到期时间[:：]?\s*(\d{4}[-/.]\d{1,2}[-/.]\d{1,2})/)
  if (m2) return m2[1]
  const m3 = text.match(/约?(\d{1,2})\s*周左右?/)
  if (m3) return m3[0].replace(/\s+/g, '')
  return ''
}

/** P0-304：地址整段原文特征（读不出：含空格长串/无省市县主体层级）——宁可多进隔离，不可污染正常单 */
/** P0-304：地址整段原文特征（读不出：含空格/超长/偏长且无地址结构锚点）——宁可多进隔离，不可污染正常单 */
export function isWholeParagraphAddress(address: string): boolean {
  const a = (address || '').trim()
  if (!a) return false
  if (a.includes(' ')) return true
  if (a.length >= 40) return true
  // 偏长却无结构锚点（镇/乡/村/路/街/巷/楼/栋；锚点禁单/号/元/室——与"这单/单号/单元"等 prose 撞字）=整段原文
  if (a.length >= 8 && !/[镇乡村路街巷楼栋楼]/.test(a)) return true
  return false
}

/** P0-304：地址污染 token 判定（尾混工单号/渠道词）——compact 与 p0286 路径共享 */
function isPollutionToken(tok: string): boolean {
  return /^(?:CGN[A-Z0-9]+|ORA[A-Z0-9]+|BYD[A-Z0-9]{6,}|HW\d{16,20}|\d{12,})$/.test(tok)
    || /^(?:等桩|商城订单|自动派单)$/.test(tok)
}

function cleanCompactAddress(raw: string): { address: string; region: string; removed: string[] } {
  // 1) token 级剔除：非地址 token / VIN(17位) / 手机号残留 不入地址；P0-304：信息类被剔 token 进 removed（rawRemark 留痕+时间窗提炼），工单号/渠道词剔出地址
  const removed: string[] = []
  const kept = raw.split(/\s+/).filter((tok) => {
    if (!tok) return false
    if (COMPACT_NON_ADDRESS_TOKEN.test(tok)) { removed.push(tok); return false }
    if (/^(?:CGN[A-Z0-9]+|ORA[A-Z0-9]+|BYD[A-Z0-9]{6,}|HW\d{16,20}|\d{12,})$/.test(tok)) return false // P0-304：尾混工单号剔出地址
    if (/^(?:等桩|商城订单|自动派单)$/.test(tok)) { removed.push(tok); return false } // P0-304：渠道词剔出地址
    if (/^\d+(?:\.\d+)?\s*(?:KW|千瓦)$/i.test(tok)) { removed.push(tok); return false } // P0-304-R1：功率尾巴（"7KW"）剔出地址
    if (BRAND_WORDS.includes(tok)) { removed.push(tok); return false } // P0-304-R1：渠道品牌词尾巴（"日产"）剔出地址留痕
    if (/^[A-HJ-NPR-Z0-9]{17}$/i.test(tok)) return false // VIN
    if (/^1[3-9]\d{9}$/.test(tok)) return false // 手机号残留
    return true
  })
  let addr = kept.join('')
  // 2) 安庆区县短名归一 + 重复层级去重
  const hit = AQ_COUNTIES.find((c) => addr.includes(c))
  if (!hit) return { address: addr, region: '', removed }
  if (!addr.includes('安庆市')) addr = addr.replace(hit, `安徽省安庆市${hit}`)
  const norm = `安徽省安庆市${hit}`
  const start = addr.indexOf(norm)
  if (start > 0) addr = addr.slice(start) // 前缀裸县名去除：怀宁县安徽省安庆市怀宁县…→规范式开头
  const after = addr.indexOf(norm) + norm.length
  if (addr.slice(after, after + hit.length) === hit) addr = addr.slice(0, after) + addr.slice(after + hit.length) // 层级叠写去重
  return { address: addr, region: '安庆', removed }
}

function parseCompactFlowBlock(block: string): ParsedOrderItem | null {
  const text = block.replace(/\s+/g, ' ').trim();
  const identity = text.match(/(?:^|\s)((?:BYDAH[A-Z0-9]{15,}|\d{10,20}))\s+([一-龥]{1,4})\s+(1[3-9]\d{9})\s+(.+)$/); // P0-304-R1：BYDAH 长单号+单字名（章单）
  if (!identity || identity.index === undefined) return null;
  const [, orderNo, customerName, phone, tail] = identity;
  const addressAndRemark = tail.match(/^(.+?)\s+(?:是|否)\s+(.+)$/);
  if (!addressAndRemark) return null;
  const item = emptyItem();
  item.orderNo = orderNo;
  item.customerName = customerName;
  item.phone = phone;
  item.serviceType = text.slice(0, identity.index).replace(/^\d{1,2}\.\d{1,2}\s+/, '').trim();
  const powerMatch = item.serviceType.match(POWER_RE);
  if (powerMatch) item.powerKw = powerMatch[1];
  // P0-249：写 address 前清洗（非地址 token 剔除+安庆短名归一+层级去重）；region 同步置安庆；remark 仍取「是/否」后尾段不回填
      const compactClean = cleanCompactAddress(addressAndRemark[1])
      item.address = compactClean.address
      if (compactClean.region) item.region = compactClean.region;
      // P0-304：被剔信息 token（时间窗/电表/权益/渠道词）进 rawRemark 留痕——除地址外一字不丢
      if (compactClean.removed.length) item.rawRemark = compactClean.removed.join('\n')
  item.remark = addressAndRemark[2].trim();
  // P0-304：块头段（服务类型+被剥块头日期）追加 rawRemark 留痕；期望安装时间窗提炼（原样文本，多单取第一：先地址剔 token→块头→尾段）
  {
    const headSeg = text.slice(0, identity.index).trim()
    if (headSeg) item.rawRemark = item.rawRemark ? item.rawRemark + '\n' + headSeg : headSeg
    const winText = [compactClean.removed.join(' '), headSeg, item.remark].filter(Boolean).join(' ')
    const win = extractExpectTime(winText)
    if (win) { item.appointmentDate = win; item.appointmentDateSource = 'expect' }
  }
  fillFallbacks(item, text);
  extractDuanKuanFromRemark(item)
  return item;
}

/** P0-140-R3：万联(WL)流式双变体专用解析。
 * 变体1: D单号 WL 车型 Q电话 地址 VIN 7KW 桩 …（姓名段紧贴电话前）
 * 变体2: D单号 WL 地址 姓名 电话 VIN 7KW 桩 …（地址在姓名电话前）
 * 核心：VIN先剥块头匹配（防误中单号）；地址右界锚定防吞串；功率在VIN移除后匹配防粘连。
 */
function parseWanlianFlowBlock(block: string): ParsedOrderItem | null {
  const head = block.match(/^D\d{16}WL/)
  if (!head) return null
  const item = emptyItem()
  item.orderNo = head[0].slice(0, 17)
  let text = block.replace(/\s+/g, ' ').trim()
  // VIN：剥块头后匹配17位必含字母（单号整体移除，无歧义）
  const vinM = text.slice(head[0].length).match(/(?=[A-HJ-NPR-Z0-9]*[A-Z])[A-HJ-NPR-Z0-9]{17}/)
  item.vin = vinM ? vinM[0] : ''
  // 电话11位 + 紧贴前非号码段=姓名（段>6字取尾单字母Q标记；汉字尾=地址臆造置空——甲方口径1）
  let nameSeg = ''
  let isVariant2 = false
  const phoneM = text.match(/1[3-9]\d{9}/)
  if (phoneM) {
    item.phone = phoneM[0]
    const before = text.slice(0, phoneM.index ?? 0).trim()
    const segs = before.split(/\s+/)
    const last = segs[segs.length - 1] || ''
    if (segs.length > 1) {
      if (last && !/省|市|县|区|镇|村|街道/.test(last)) nameSeg = last
    } else {
      let cand = last
      if (cand.length > 6) {
        const tail = before.slice(-1)
        cand = /[A-Za-z]/.test(tail) ? tail : ''
      }
      if (cand.length <= 6 && !/省|市|县|区|镇|村|街道/.test(cand)) nameSeg = cand
    }
    isVariant2 = nameSeg !== '' && /省|市|县|区|镇|村/.test(text.slice(head[0].length, (phoneM.index ?? 0)))
  }
  item.customerName = nameSeg
  // 功率：VIN移除后独立匹配（防VIN尾3781007KW粘连）
  const textNoVin = item.vin ? text.replace(item.vin, ' ') : text
  const kwM = textNoVin.match(/(\d+)KW/)
  if (kwM) {
    const kwAt = kwM.index ?? 0
    const prev = kwAt > 0 ? (textNoVin[kwAt - 1] || '') : ''
    if (!/[0-9A-Za-z]/.test(prev)) item.powerKw = kwM[1]
  }
  // 地址右界锚定：止于 姓名段/电话/VIN/KW/充电桩 任一之前
  const restAfterWl = text.slice(head[0].length).trim()
  const anchors: number[] = []
  if (isVariant2 && nameSeg) anchors.push(restAfterWl.indexOf(nameSeg))
  if (phoneM) anchors.push(restAfterWl.indexOf(phoneM[0]))
  if (item.vin) anchors.push(restAfterWl.indexOf(item.vin))
  const kwIdx = restAfterWl.search(/\d+KW/)
  if (kwIdx >= 0) anchors.push(kwIdx)
  const pileIdx = restAfterWl.indexOf('充电桩')
  if (pileIdx >= 0) anchors.push(pileIdx)
  const rightBound = anchors.filter((x) => x > 0).sort((a, b) => a - b)[0] ?? restAfterWl.length
  // 变体2：地址=WL后~姓名段前；变体1（含Q紧贴）：地址=电话后~锚点前
  let address = ''
  if (isVariant2) {
    address = restAfterWl.slice(0, rightBound).trim()
  } else if (phoneM) {
    const afterPhone = restAfterWl.slice(restAfterWl.indexOf(phoneM[0]) + 11).trim()
    const a2: number[] = []
    if (item.vin) a2.push(afterPhone.indexOf(item.vin))
    a2.push(afterPhone.search(/\d+KW/))
    a2.push(afterPhone.indexOf('充电桩'))
    const rb2 = a2.filter((x) => x > 0).sort((a, b) => a - b)[0] ?? afterPhone.length
    address = afterPhone.slice(0, rb2).trim()
  }
  item.address = address.replace(/\s+/g, '')
  // 车型（变体1）：WL后~电话前，惰性捕获，尾单大写字母（Q标记）剥离
  const modelM = text.match(/WL\s*([\u4e00-\u9fa5A-Za-z0-9]+?)[A-Z]?1[3-9]\d{9}/)
  if (modelM && modelM[1] !== nameSeg) item.vehicleModel = modelM[1] // 捕获值=姓名段则跳过（防把姓名误作车型写回正确单——R5已正确单零改动）
  // 桩名称
  const pileM = text.match(/充电桩（([^）]*)）/)
  item.pileName = pileM ? `充电桩（${pileM[1]}）` : ''
  // 安装方式
  const imM = text.match(/(地面壁挂|壁挂|立柱|电表已安装)/)
  item.installMode = imM ? imM[1] : ''
  // 挚达五菱 → 平台挚达+品牌五菱（P0-113-R1二维门槛）
  if (/挚达五菱/.test(text)) { item.platformName = '挚达'; item.brandName = '五菱' }
  else if (/五菱/.test(text)) item.brandName = '五菱'
  // 尾部括号→备注（原文保留）
  const noteM = text.match(/（([^）]*)）\s*$/)
  item.remark = noteM ? noteM[1] : ''
  item.serviceType = '安装'
  item.rawText = block
  return item
}

/** P0-195 新增，只增不改：粘连流/W单号新格式变体（guard 式）。
 * 触发：剥离日期前缀后空格≤1（微信丢空格粘连）或以 W\d{12,14} 新单号开头；
 * 以 单号/手机号/VIN 三锚点切分 单号|姓名|电话|地址|VIN 五段，尾段补功率/品牌/
 * 安装方式/电表/桩型/漏保。锚点不足或顺序异常→返回 null 原样回落既有逻辑。
 */
function parseGluedFlowBlock(block: string): ParsedOrderItem | null {
  let raw = block.replace(TIMESTAMP_PREFIX_RE, '').trim()
  // P0-195-R1 修：月日前缀判定必须在剥离之前（原始行首），剥离后再判恒 false
  const hasDatePrefix = /^\d{1,2}月\d{1,2}日/.test(raw)
  // P0-195：行首"X月X日"日期前缀剥离（解析不出完整日期则弃，不落 appointmentDate）
  let text = raw.replace(/^\d{1,2}月\d{1,2}日/, '').trim()
  // P0-195-R1 修：块首行 glued——首行行首单号锚点且首行自身空格≤2（块可能粘连线缆行致块级空格多），只用首行切分
  const firstLine = text.split('\n')[0].trim()
  const FL_GLUED_RE = /^(?:W\d{12,14}|[DW]\d{12,16}(?:WL)?)/
  if (FL_GLUED_RE.test(firstLine) && (firstLine.match(/\s/g) || []).length <= 2) text = firstLine
  const spaceCount = (text.match(/\s/g) || []).length
  const isWNew = /^W\d{12,14}/.test(text)
  // P0-195-R1：微信粘连恢复后行首带"X月X日"前缀（且行内可能含空格，如" 3.5KW"）——前缀即粘连标志，放行 glued
  if (spaceCount > 1 && !isWNew && !hasDatePrefix) return null // 非粘连非W新格式→回落既有路径
  const mNo = text.match(P0195_GLUED_ORDER_RE)
  const mPh = text.match(P0195_GLUED_PHONE_RE)
  if (!mNo || !mPh) return null // 锚点不足→回落
  if (mPh.index! <= mNo.index!) return null // 顺序异常→回落
  // VIN 仅在电话之后搜索且首字符强制字母（防吞单号/姓名段/地址尾数字前缀）
  const mVin = text.slice(mPh.index! + 11).match(P0195_GLUED_VIN_RE)
  if (!mVin) return null // 缺 VIN 锚点→回落
  mVin.index = mVin.index! + mPh.index! + 11
  const nameSeg = text.slice(mNo.index! + mNo[0].length, mPh.index!).trim()
  if (nameSeg.length > 20) return null
  const addrSeg = text.slice(mPh.index! + 11, mVin.index!).trim()
  const tailSeg = text.slice(mVin.index! + 17).trim()
  const item = emptyItem()
  item.orderNo = mNo[0]
  item.customerName = nameSeg
  item.phone = mPh[0]
  item.address = addrSeg
  item.vin = mVin[0].toUpperCase()
  item.rawText = block
  // 尾段补提（补不到留空，禁回填）
  const mPow = tailSeg.match(/(\d+(?:\.\d+)?)\s*KW/i)
  if (mPow) item.powerKw = mPow[1]
  const mBrand = tailSeg.match(P0195_GLUED_BRAND_RE)
  if (mBrand) item.brandName = mBrand[0]
  const mPlat = tailSeg.match(P0195_GLUED_PLATFORM_RE)
  if (mPlat) item.platformName = mPlat[0]
  const installHits = tailSeg.match(P0195_GLUED_INSTALL_RE)
  if (installHits) item.installMode = installHits.join('')
  const mMeter = tailSeg.match(P0195_METER_RE)
  if (mMeter) item.meterStatus = mMeter[0].includes('未申请') ? '未申请' : '已安装'
  const mPile = tailSeg.match(/带(\S+?)桩/)
  const hasLeak = /(^|\s)是(\s|$)/.test(tailSeg)
  item.remark = tailSeg + (hasLeak ? ' 漏保:是' : '')
  if (mPile && !item.remark.includes(mPile[0])) item.remark = (item.remark + ' ' + mPile[0]).trim()
  return item
}

export function parseFlowBlock(block: string): ParsedOrderItem {
  // P0-195 新增，只增不改：粘连流/W单号变体 guard——成功用之，失败原样回落既有
  const glued195 = parseGluedFlowBlock(block);
  if (glued195) return glued195;
  const compactItem = parseCompactFlowBlock(block);
  if (compactItem) {
    // P0-195-R1 新增，只增不改：compact 早退出口的电表空值补提（与主路径同词表；非空不动）
    if (!compactItem.meterStatus) {
      const ms195c = block.match(P0195_METER_RE);
      if (ms195c) compactItem.meterStatus = ms195c[0].includes('未申请') ? '未申请' : '已安装';
    }
    return compactItem;
  }
  const item = emptyItem();
  const lines = block.split('\n');
  const remarks: string[] = [];
  let phoneLine = '';
  let addressLine = '';
  const nameCandidates: string[] = [];
  const brandCandidates: string[] = [];
  const platformCandidates: string[] = [];
  const vinCandidates: string[] = [];
  const orderNoCandidates: string[] = [];
  const serviceTypeCandidates: string[] = [];
  for (const rawLine of lines) {
    const line = rawLine.replace(TIMESTAMP_PREFIX_RE, '').trim();
    if (!line) continue;
    if (PHONE_RE.test(line)) {
      const p = extractPhone(line);
      if (p && !phoneLine) phoneLine = p;
      // P0-212 新增，只增不改：含电话行内的行内单号口（原唯一单号口仅认整行纯数字，单号与姓名电话同行时两头不靠）
      const phoneIdx = p ? line.indexOf(p) : -1;
      const segRe = /(?:^|\s)((?:BYDAH[A-Z0-9]{15,}|\d{10,20}))(?=\s|$)/g; // P0-304-R1：BYDAH 字母长单号入行内单号口
      let segM: RegExpExecArray | null;
      while ((segM = segRe.exec(line)) !== null) {
        const seg = segM[1];
        if (!seg) continue;
        const segStart = segM.index + segM[0].length - seg.length;
        // 排除与手机号区间重叠/相等的段（11位纯数字段同时命中该正则，防误中单号位）
        if (phoneIdx >= 0 && segStart < phoneIdx + p.length && segStart + seg.length > phoneIdx) continue;
        if (!orderNoCandidates.includes(seg)) orderNoCandidates.push(seg);
      }
      continue;
    }
    if (VIN_SEARCH_RE.test(line)) {
      const all = line.match(VIN_SEARCH_RE) ?? [];
      for (const v of all) {
        if (!vinCandidates.includes(v) && !ORDER_NO_PREFIX_RE.test(v)) vinCandidates.push(v);
      }
      continue;
    }
    if ((/^\d{10,20}$/.test(line) || /^BYDAH[A-Z0-9]{15,}$/.test(line)) && !orderNoCandidates.includes(line)) { // P0-304-R1：BYDAH 整行字母长单号
      orderNoCandidates.push(line);
      continue;
    }
    if (/^\d{4}[-/]\d{1,2}[-/]\d{1,2}$/.test(line) || /^\d{1,2}:\d{2}$/.test(line)) continue;
    if (line.length <= 4 && /^(kw|千瓦|米|套|包|安装|维修|勘察|服务)$/i.test(line)) continue;
    if (line.length < 2) continue;
    // P0-132：键值行（订单来源：…等）不得产生姓名候选——防标签名/值退化
    if (!KEY_VALUE_RE.test(line) && line.length >= 2 && line.length <= 6 && !NAME_EXCLUDE_RE.test(line) && !/\d/.test(line)) {
      if (!nameCandidates.includes(line)) nameCandidates.push(line);
    }
    if (ADDRESS_HINTS.test(line) && STRONG_ADDRESS_HINTS.test(line)) {
      if (!addressLine || line.length > addressLine.length) addressLine = line;
    }
    // P0-246 件1+件2：子品牌词优先入候选（行内含方程豹等→排母品牌词之前）
    for (const word of SUB_BRAND_WORDS) {
      if (line.toLowerCase().includes(word.toLowerCase()) && !brandCandidates.includes(word)) {
        brandCandidates.unshift(word)
      }
    }
    for (const word of BRAND_WORDS) {
      if (line.toLowerCase().includes(word.toLowerCase()) && !brandCandidates.includes(word)) {
        brandCandidates.push(word)
        // P0-133-R2：候选流子品牌——行内品牌词后的中文/字母数字剩余
        if (!item.subBrand) {
          const m = line.match(new RegExp(word + '([\\u4e00-\\u9fa5A-Za-z0-9]+)'))
          if (m) item.subBrand = m[1]
        }
      }
    }
    for (const word of PLATFORM_HINT_WORDS) {
      if (line.toLowerCase().includes(word.toLowerCase()) && !platformCandidates.includes(word)) platformCandidates.push(word);
    }
    // P0-212 新增，只增不改：服务类型候选的备注语义过滤（括号不平衡或行超10字=备注行，不入候选；该行仍正常入 remarks）
    const openP212 = (line.match(/[(（]/g) ?? []).length;
    const closeP212 = (line.match(/[)）]/g) ?? []).length;
    const p212RemarkLike = openP212 > closeP212 || line.length > 10;
    if (!p212RemarkLike && /(安装|维修|勘察|勘测|检测|拆桩|移机)/.test(line) && !serviceTypeCandidates.includes(line)) {
      serviceTypeCandidates.push(line);
    }
    remarks.push(line);
  }
  item.phone = phoneLine;
  item.address = sanitizeStreamLikeAddress(addressLine, remarks);
  // P0-123：群公告块（原文含"订单来源"行）姓名永不退化取候选——订单来源值禁止作为姓名
  const isGroupNotice = /订单来源[:：]/.test(block || '')
  if (!isGroupNotice && nameCandidates.length > 0) item.customerName = nameCandidates[0];
  if (brandCandidates.length > 0) item.brandName = brandCandidates[0];
  extractSubBrand(item);
  // P0-136：桩名称品牌兜底——现有字段（KV/候选）无法确定品牌时，按桩名称映射识别（最长匹配；歧义保持原样）
  if (!item.brandName || !KNOWN_BRANDS.includes(item.brandName)) {
    const pileText = (block.match(/桩名称[:：]([^\n]+)/)?.[1] || '') + (block.match(/车辆型号[:：]([^\n]+)/)?.[1] || '')
    if (pileText) {
      const matched = PILE_BRAND_KEYWORDS.filter((e) => pileText.includes(e.kw))
      if (matched.length > 0) {
        const maxLen = Math.max(...matched.map((e) => e.kw.length))
        const best = matched.filter((e) => e.kw.length === maxLen)
        if (best.length === 1) item.brandName = best[0].brand
      }
    }
  }
  // P0-133-R2：终极兜底——brandName已截词但subBrand空时，从块rawText中品牌词后的中文/字母数字剩余补抽
  if (!item.subBrand && item.brandName && (item as any).rawText) {
    const m = (item as any).rawText.match(new RegExp(item.brandName + '([\\u4e00-\\u9fa5A-Za-z0-9]+)'))
    if (m) item.subBrand = m[1]
  }
  if (platformCandidates.length > 0) item.platformName = platformCandidates[0];
  if (vinCandidates.length > 0) item.vin = vinCandidates[0];
  if (orderNoCandidates.length > 0) item.orderNo = orderNoCandidates[0];
  if (serviceTypeCandidates.length > 0) item.serviceType = serviceTypeCandidates[0];
  if (remarks.length > 0) item.remark = remarks.join('\n');
  fillFallbacks(item, block);
  // A2：fillFallbacks 地址兜底可能把疑似流式表格行的整行塞进地址，再剥离一次
  if (item.address && STREAM_PILE_ANY_KV_RE.test(item.address)) {
    const extraRemarks: string[] = [];
    item.address = sanitizeStreamLikeAddress(item.address, extraRemarks);
    if (extraRemarks.length > 0) {
      item.remark = [item.remark, ...extraRemarks].filter(Boolean).join('\n');
    }
  }
  extractDuanKuanFromRemark(item)
  return item;
}

/* --------------------------------------------------------------
 * 七、分发器
 * -------------------------------------------------------------- */

function inferInstallType(item: ParsedOrderItem): void {
  if (item.installType) return;
  const st = (item.serviceType || '').toLowerCase();
  const rm = (item.remark || '').toLowerCase();
  // P0-218 任务2：否定词"无需带桩/不带桩/不用带桩/不需带桩"=仅安装（只增不改新分支，既有分支零改动）
  if (/无需[^。\n]{0,6}?带桩|不带桩|不用带桩|不需带桩/.test(st) || /无需[^。\n]{0,6}?带桩|不带桩|不用带桩|不需带桩/.test(rm)) { item.installType = '仅安装'; return; }
  if (st.includes('带桩') || rm.includes('带桩上门')) { item.installType = '带桩上门'; return; }
  if (st.includes('维修')) { item.installType = '维修'; return; }
  if (/勘察|勘测/.test(st)) { item.installType = '勘察'; return; }
  if (st.includes('检测')) { item.installType = '检测'; return; }
  if (st.includes('拆桩')) { item.installType = '拆桩'; return; }
  if (st.includes('移机')) { item.installType = '移机'; return; }
  if (st.includes('安装')) { item.installType = '仅安装'; return; }
  item.installType = '其他';
}

function inferNature(item: ParsedOrderItem): void {
  const text = `${item.serviceType} ${item.remark}`;
  const parsedItem = item as ParsedOrderItem & { nature?: string };
  if (/维修|故障|更换/.test(text)) { parsedItem.nature = '维修'; return; }
  if (/勘察|勘测|测量/.test(text)) { parsedItem.nature = '勘测'; return; }
  if (/补桩/.test(text)) { parsedItem.nature = '补桩'; return; }
  parsedItem.nature = '安装';
}

const kvSafe = (key: string, blk: string): string => {
    const m = blk.match(new RegExp(key + '[:：]\\s*([^\\n\\r]+)'))
    return m ? m[1].trim() : ''
  }

/** P0-138 外联单统一口径（已验收） */
function applyWailianUnified(block: string, item: ParsedOrderItem): void {
  // P0-138：外联单统一口径（各解析分支之后应用）——姓名/电话车主优先于联系人；双联系人结构化入库；行尾日期段剥离
  if (/外联单号[:：]/.test(block)) {
    const stripDate = (v: string) => (v || '').replace(/\s*\d{1,2}\.\d{1,2}-\d{1,2}\.\d{1,2}号?/g, '').trim()
    const ownerName = stripDate(kvSafe('车主姓名', block) || kvSafe('车主', block))
    const ownerPhone = stripDate(kvSafe('车主电话', block))
    const contactName = stripDate(kvSafe('联系人', block))
    const contactPhone = stripDate(kvSafe('联系人电话', block))
    if (ownerName || contactName) item.customerName = ownerName || contactName
    if (ownerPhone || contactPhone) item.phone = ownerPhone || contactPhone
    const contacts: Array<{ relation: string; name: string; phone: string }> = []
    if (ownerName) contacts.push({ relation: '车主', name: ownerName, phone: ownerPhone })
    if (contactName) contacts.push({ relation: '联系人', name: contactName, phone: contactPhone })
    if (contacts.length > 0) item.contacts = contacts
  }
}

/** P0-141：KV姓名优先级（客户名称/车主姓名/购车人 显式键优先于用户信息行退化提取）+用户信息行进双联系人体系 */
function applyKvNamePriority(block: string, item: ParsedOrderItem): void {
  const kvGet = (key: string): string => {
    const m = block.match(new RegExp(key + '[:：]\s*([^\n\r]+)'))
    return m ? m[1].trim() : ''
  }
  const explicitName = kvGet('客户名称') || kvGet('车主姓名') || kvGet('购车人')
  if (explicitName && item.customerName !== explicitName) item.customerName = explicitName.replace(/[-\s]+$/, '').trim()
  const userInfo = kvGet('用户信息') || (block.match(/用户信息[:：]\s*([^\n\r]+)/)?.[1] || '').trim()
  if (userInfo) {
    const um = userInfo.match(/^(.*?)(1[3-9]\d{9})$/)
    if (um) {
      const cName = um[1].replace(/[-\s]+$/, '').trim()
      const cPhone = um[2]
      const contacts = item.contacts || []
      if (cName && !contacts.some((c) => c.relation === '联系人' && c.name === cName)) {
        contacts.push({ relation: '联系人', name: cName, phone: cPhone })
        item.contacts = contacts
      }
      if (!item.phone) item.phone = cPhone
    }
  }
}

/** P0-140-R4 甲方铁律：既有解析"合理"→零触碰；识别不出/错误→万联兜底。禁止改动正常格式路径。 */
function isSaneFlowResult(item: ParsedOrderItem, block: string): boolean {
  const name = (item.customerName || '').trim()
  const addr = (item.address || '').trim()
  if (!item.phone) return false
  if (!name) return false
  if (addr.endsWith(name)) return false
  if (addr === name || (name.length >= 2 && addr.startsWith(name))) return false // P0-140-R5：地址被姓名占用（真地址丢失形态，谢素玲单）
  if (item.vin && addr.includes(item.vin)) return false
  if (addr.includes('充电桩') || /\d+KW/.test(addr)) return false
  if (/^D\d{16}WL/.test(block.trim()) && item.phone) {
    const rawSeg = block.replace(/\s+/g, '').split(item.phone)[0].replace(/^D\d{16}WL/, '')
    if (rawSeg.length > (addr + name).length) return false
  }
  return true
}

/* ═══ P0-279 新增，只增不改：tab 分列守卫（粗放粘贴列错位修复） ═══ */
const P0279_NAME_RE = /^[一-龥]{2,4}$/
const P0279_VIN_BOUNDED_RE = /(?<![A-HJ-NPR-Z0-9])(?=[A-HJ-NPR-Z0-9]*[A-Z])[A-HJ-NPR-Z0-9]{17}(?![A-HJ-NPR-Z0-9])/

const P0286_MODEL_STOP = new Set(['米', '套', '桩', '安装', '基础', '电商', '墙盒', '充电', '线缆', '电表', '客户', '取电'])

function p0286CleanName(raw: string): string {
  return raw.replace(/[\[（(【]\d+[\]）)】]/g, '').trim()
}

function p0286DedupAddress(addr: string): string {
  let a = addr.replace(/[\[（(【][\d]+[\]）)】]/g, '').trim()
  for (let k = 4; k <= a.length / 2; k++) { // 相邻重复单元合并（兼容"前缀+X+X"结构）
    for (let s = 0; s + 2 * k <= a.length; s++) {
      if (a.slice(s, s + k) === a.slice(s + k, s + 2 * k)) {
        a = (a.slice(0, s + k) + a.slice(s + 2 * k)).trim()
        k = 3
        break
      }
    }
  }
  return a
}

function p0286SplitByFeature(block: string): { orderNo: string; name: string; phone: string; address: string; remark: string } | null {
  const text = block.replace(/\s+/g, ' ').trim()
  const phoneM = text.match(/(?<![A-Z0-9])1\d{10}/) // P0-304：左边界防长单号（ORA/BYDAH 内 1开头数字段）误判电话截断块
  if (!phoneM || phoneM.index === undefined) return null
  const before = text.slice(0, phoneM.index).trim()
  const after = text.slice(phoneM.index + 11).trim()
  const onM = before.match(/(BYDAH[A-Z0-9]{15,}|ORA[A-Z0-9]{8,}|CGN[A-Z0-9]{8,}|BYD[A-Z0-9]{8,}|HW\d{16,20}|\d{6,})\s+(.+)/) // P0-304-R1：BYDAH 长单号 // P0-304：欧拉 ORA/CGN/BYDAH 系前缀单号提取
  if (!onM) return null
  const name = p0286CleanName(onM[2])
  if (!P0279_NAME_RE.test(name) && !/^[\u4e00-\u9fa5A-Za-z0-9]{2,12}$/.test(name)) return null
  const stops: string[] = ['安装联系人', '订单权益', '权益到期', '预排', '电表', '已安装', '电商', '地下壁挂', 'TANK', 'VIN', ...Object.keys(BRAND_MAP), ...PLATFORM_HINT_WORDS]
  let cut = after.length
  for (const sw of stops) {
    const idx = after.indexOf(sw)
    if (idx >= 0 && idx < cut) cut = idx
  }
  const vinIdx = after.search(P0279_VIN_BOUNDED_RE)
  if (vinIdx >= 0 && vinIdx < cut) cut = vinIdx
  // P0-304：地址污染 token 剔除（尾混工单号/渠道词/日期区间/电表/权益——剔空即返 null 回落 compact 正确路径），再进既有去重
  const address = p0286DedupAddress(after.slice(0, cut).split(/\s+/).filter((tok) => !isPollutionToken(tok) && !COMPACT_NON_ADDRESS_TOKEN.test(tok)).join(''))
  if (!address || address.length < 6) return null
  const remark = after.slice(cut).replace(/\s+/g, ' ').trim()
  return { orderNo: onM[1], name, phone: phoneM[0], address, remark }
}

function tryTabColumnParse(block: string): ParsedOrderItem | null {
  let front: string[]
  let remark: string
  if (block.includes('	')) {
    const cols = block.split('	')
    if (cols.length < 5) return null
    front = [(cols[0] || '').trim(), (cols[1] || '').trim(), (cols[2] || '').trim(), (cols[3] || '').trim()]
    remark = cols.slice(4).join(' ').replace(/\s+/g, ' ').trim()
  } else {
    const f = p0286SplitByFeature(block)
    if (!f) return null
    front = [f.orderNo, f.name, f.phone, f.address]
    remark = f.remark
  }
  const c1 = front[1]
  const c2 = front[2]
  if (!P0279_NAME_RE.test(c1)) return null
  if (!PHONE_RE.test(c2)) return null
  const item: ParsedOrderItem = {
    orderNo: front[0],
    customerName: p0286CleanName(c1),
    subBrand: '',
    phone: (c2.match(PHONE_RE) || [])[2] || c2,
    address: p0286DedupAddress(front[3]),
    brandName: '',
    powerKw: POWER_RE.exec(remark)?.[1] ?? '',
    packageMeters: METERS_RE.exec(remark)?.[1] ?? '',
    vin: '',
    serviceType: '',
    platformName: '',
    remark,
    installType: '',
    appointmentDate: '',
    region: '',
  }
  item.rawRemark = remark // P0-304：tab 路径尾段原样留存（前四列=结构化字段，已在 orderNo/name/phone/address）
  // P0-304：期望安装时间窗提炼（原样文本，一单多值取第一；既有 X月X日 归一在下方，优先不动）
  if (!item.appointmentDate) {
    const win = extractExpectTime(block)
    if (win) { item.appointmentDate = win; item.appointmentDateSource = 'expect' }
  }
  if (/壁挂/.test(remark)) item.installMode = '壁挂'
  else if (/地面/.test(remark)) item.installMode = '地面'
  if (/挚达/.test(remark)) item.platformName = '挚达'
  if (/D款/.test(remark)) item.pileName = 'D款'
  if (/电表.{0,4}已安装|已安装.{0,4}电表/.test(remark)) item.meterStatus = '已安装'
  for (const pw of PLATFORM_HINT_WORDS) {
    if (item.platformName === pw) break
    if (remark.includes(pw)) { item.platformName = pw; break }
  }
  const vinM = P0279_VIN_BOUNDED_RE.exec(remark)
  if (vinM) item.vin = vinM[0]
  let brandKw = ''
  for (const kw of Object.keys(BRAND_MAP).sort((a, b) => a.length - b.length)) { // 短键优先（长城 先于 长城坦克）
    if (remark.includes(kw)) { item.brandName = BRAND_MAP[kw]; brandKw = kw; break }
  }
  if (brandKw) {
    const tail0 = remark.slice(remark.indexOf(brandKw) + brandKw.length)
    const m = tail0.match(/^[\u4e00-\u9fa5A-Za-z]{1,4}/)
    if (m && !/^[\s　，。、（(]/.test(tail0) && !/^\d+$/.test(m[0]) && !P0286_MODEL_STOP.has(m[0])) item.vehicleModel = m[0]
  }
  const dM = remark.match(/(\d{1,2})\s*月\s*(\d{1,2})\s*日/) || block.match(/(\d{1,2})\s*月\s*(\d{1,2})\s*日/)
  if (dM) {
    const y = new Date().getFullYear()
    item.appointmentDate = `${y}-${dM[1].padStart(2, '0')}-${dM[2].padStart(2, '0')}`
  }
  return item
}

/** P0-304：非 tab 全路径期望时间兜底提炼（只补缺；一单多值取第一） */
function fillExpectTime(item: ParsedOrderItem, block: string): void {
  if (item.appointmentDate) return
  const win = extractExpectTime(block)
  if (win) { item.appointmentDate = win; item.appointmentDateSource = 'expect' }
}

/** P0-304：地址待整理 sanity（宁可多进隔离，不可污染正常单） */
// P0-304：人名命中地名（区县市省后缀）判定——REGIONS 为业务区域表不含区县名，地理命中走后缀正则
const GEO_NAME_RE = /^[一-龥]{2,4}(区|县|市|省)$/

function markAddressIsolate(item: ParsedOrderItem): void {
  const name = (item.customerName || '').trim()
  if (!item.orderNo || (name && ((REGIONS as readonly string[]).includes(name) || GEO_NAME_RE.test(name))) || isWholeParagraphAddress(item.address)) {
    item._addressIsolate = true
  }
}

export function parseBlock(block: string): ParsedOrderItem {
  // P0-279 新增，只增不改：tab 分列守卫优先（列语义校验严格，不过即落原路径）
  const tabbed = tryTabColumnParse(block)
  if (tabbed) { markAddressIsolate(tabbed); return tabbed } // P0-304：tab 路径同样过 sanity（BYDAH 长单号单实证）
  const existing = parseBlockLegacy(block)
  markAddressIsolate(existing) // P0-304：sanity 前置——wanbang/sane 早退路径全覆盖
  fillExpectTime(existing, block) // P0-304：期望时间兜底（sane/wanbang 早退前覆盖）
  applyWailianUnified(block, existing)
  applyKvNamePriority(block, existing)
  if (isSaneFlowResult(existing, block)) return existing
  const wanlian = parseWanlianFlowBlock(block)
  if (wanlian) return wanlian
  // P0-140-R5/141 兜底第三级：地址串位修正+VIN/HW单号/车型抽提（流式地址锚定泛化）
  const name3 = (existing.customerName || '').trim()
  const addr3 = (existing.address || '').trim()
  const vinG = block.match(/(?<![A-HJ-NPR-Z0-9])(?=[A-HJ-NPR-Z0-9]*[A-Z])[A-HJ-NPR-Z0-9]{17}(?![A-HJ-NPR-Z0-9])/) // P0-279：17位带边界，20位工单号不再被截
  if (vinG) {
    if (!existing.vin) existing.vin = vinG[0]
    if (existing.address.includes(vinG[0])) existing.address = existing.address.slice(0, existing.address.indexOf(vinG[0])).trim()
  }
  const hwG = block.match(/HW\d{16,20}/)
  if (hwG && !existing.orderNo) existing.orderNo = hwG[0]
  if (vinG && !existing.vehicleModel) {
    const after = block.slice(block.indexOf(vinG[0]) + 17).trim()
    const vmG = after.match(/^([\u4e00-\u9fa5A-Za-z0-9]{2,12})[\s\d]/)
    if (vmG && vmG[1] !== existing.customerName) existing.vehicleModel = vmG[1]
  }
  if (addr3 === name3 || (name3.length >= 2 && addr3.startsWith(name3)) || /充电桩|\d+KW/.test(addr3)) {
    const addrM = block.match(/([\u4e00-\u9fa5]{2,8}(?:省|市|区|县)[\u4e00-\u9fa50-9]{2,30})/)
    if (addrM) existing.address = addrM[1].trim()
  }
  markAddressIsolate(existing)
  fillExpectTime(existing, block) // P0-304：三级兜底路径期望时间
  return existing
}

function parseBlockLegacy(block: string): ParsedOrderItem {  if (isWanbangBlock(block)) {
    const item = parseWanbangBlock(block);
    inferInstallType(item);
    inferNature(item);
    extractDuanKuanFromRemark(item)
    return item;
  }
  const kvLineCount = block.split('\n').filter((l) => KEY_VALUE_RE.test(l.trim())).length;
  const item = kvLineCount >= 2
    ? parseKeyValueBlock(block)
    : isStreamTableRow(block)
      ? parseStreamTableRow(block)
      : parseFlowBlock(block);
  inferInstallType(item);
  inferNature(item);
  // P0-195 新增，只增不改：电表状态空值补提（既有流式输出；已提取非空不动）
  if (!item.meterStatus) {
    const ms195 = block.match(P0195_METER_RE);
    if (ms195) item.meterStatus = ms195[0].includes('未申请') ? '未申请' : '已安装';
  }
  extractDuanKuanFromRemark(item)
  return item;
}

export function hasAnyField(item: ParsedOrderItem): boolean {
  // P0-219 任务三：无 phone/orderNo/vin 的块，兜底抽出的姓名/地址/品牌不算"有字段"，
  // 整块走待补路径（_pending、原文保留、可编辑补齐）；有三键之一一律不受影响
  return Boolean(item.orderNo || item.phone || item.vin);
}
