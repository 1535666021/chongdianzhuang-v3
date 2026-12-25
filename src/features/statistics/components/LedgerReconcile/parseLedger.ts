// P0-293 台账对账：师傅台账 xlsx 解析（全本机解析，数据不出设备、不进日志）
// 格式口径（监理逐 sheet 实证「谢责强2026对账单.xlsx」）：sheet 名混用需正则提月；
// 表头行列名列序不一致→按表头行认列；表头重复两次需跳过；数据区后有合计行与「销售明细表」区块需停止
type XLSXMod = typeof import('xlsx')

// 清洗函数本地实现（口径同 settings/lib/reconcile 先例；不 import 该文件以避免 xlsx 被静态拉进统计 chunk）
export function cleanNameText(v: unknown): string {
  return String(v ?? '')
    .replace(/[\s　]/g, '')
    .replace(/[Ａ-Ｚａ-ｚ０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0))
    .toLowerCase()
}
export function cleanAddressText(v: unknown): string {
  return String(v ?? '')
    .replace(/[\s　]/g, '')
    .replace(/[，。、·•／\/:：;；!！?？()（）\[\]{}【】'"'"]/g, '')
    .toLowerCase()
}
const EXCEL_EPOCH = Date.UTC(1899, 11, 30)
export function excelDateToISO(v: unknown): string {
  if (v instanceof Date) return `${v.getFullYear()}-${String(v.getMonth() + 1).padStart(2, '0')}-${String(v.getDate()).padStart(2, '0')}`
  if (typeof v === 'number' && Number.isFinite(v)) {
    return new Date(EXCEL_EPOCH + Math.round(v) * 86400000).toISOString().slice(0, 10)
  }
  const s = String(v ?? '').trim()
  const m = s.match(/^(\d{4})[-/年.](\d{1,2})[-/月.](\d{1,2})/)
  if (m) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`
  return s
}

export interface LedgerPerson {
  /** 台账 sheet 提取的月份（1-12） */
  month: number
  name: string
  phone: string
  address: string
  date: string
  jobType: string
  brand: string
  orderNo: string
}

const CN_NUM: Record<string, number> = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 }
function cnMonth(s: string): number {
  if (s === '十') return 10
  if (s.startsWith('十')) return 10 + (CN_NUM[s[1]] ?? 0)
  if (s.includes('十')) {
    const [a, b] = s.split('十')
    return (CN_NUM[a] ?? 1) * 10 + (CN_NUM[b] ?? 0)
  }
  return CN_NUM[s] ?? 0
}
function sheetMonthOf(sheetName: string): number {
  const m = sheetName.match(/(\d{1,2})\s*月/)
  if (m) return parseInt(m[1], 10)
  const c = sheetName.match(/([一二三四五六七八九十]{1,3})\s*月/)
  return c ? cnMonth(c[1]) : 0
}

function cleanName(v: unknown): string {
  return cleanNameText(v).replace(/\*/g, '') // 星号脱敏（马宏*）去 *
}
function cleanPhone(v: unknown): string {
  return String(v ?? '').replace(/[\s　]/g, '').replace(/\.0+$/, '').replace(/\D/g, '')
}
function cleanText(v: unknown): string {
  return cleanAddressText(v) // 地址/普通文本：去所有空格（含全角）与标点
}

const HEADER_NAME = /姓名/
const HEADER_PHONE = /电话|手机/

type RowArr = unknown[]

function colIndex(headerRow: RowArr, re: RegExp): number {
  return headerRow.findIndex((cell) => re.test(String(cell ?? '').replace(/[\s　]/g, '')))
}

/** 单 sheet 解析：返回清洗后的人员记录（重复表头/合计行/销售明细区块已剔除） */
export function parseLedgerSheet(rows: RowArr[], sheetName: string): LedgerPerson[] {
  const month = sheetMonthOf(sheetName) // 阿拉伯/中文数字月份都认（五月台账等）
  const out: LedgerPerson[] = []
  let headerIdx = -1
  let iName = -1; let iPhone = -1; let iAddr = -1; let iDate = -1; let iJob = -1; let iBrand = -1; let iOrderNo = -1
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i]
    if (!Array.isArray(r)) continue
    const cells = r.map((c) => String(c ?? '').replace(/[\s　]/g, ''))
    if (cells.some((c) => HEADER_NAME.test(c)) && cells.some((c) => HEADER_PHONE.test(c))) {
      headerIdx = i
      iName = colIndex(r, HEADER_NAME)
      iPhone = colIndex(r, /电话|手机/)
      iAddr = colIndex(r, /地址/)
      iDate = colIndex(r, /日期/)
      iJob = colIndex(r, /作业项目/)
      iBrand = colIndex(r, /品牌/)
      iOrderNo = colIndex(r, /单号|订单号/)
      break
    }
  }
  if (headerIdx < 0) return out
  const at = (r: RowArr, idx: number): unknown => (idx >= 0 && idx < r.length ? r[idx] : '')
  for (let i = headerIdx + 1; i < rows.length; i++) {
    const r = rows[i]
    if (!Array.isArray(r)) continue
    if (r.some((c) => String(c ?? '').includes('销售明细表'))) break // 销售明细区块=本 sheet 停止
    const nameCell = String(at(r, iName) ?? '').replace(/[\s　]/g, '')
    if (HEADER_NAME.test(nameCell)) continue // 重复表头行跳过
    const name = cleanName(at(r, iName))
    if (!name) continue // 合计行（姓名为空）跳过
    out.push({
      month,
      name,
      phone: cleanPhone(at(r, iPhone)),
      address: cleanText(at(r, iAddr)),
      date: excelDateToISO(at(r, iDate)),
      jobType: String(at(r, iJob) ?? '').trim(),
      brand: String(at(r, iBrand) ?? '').trim(),
      orderNo: String(at(r, iOrderNo) ?? '').trim(),
    })
  }
  return out
}

/** 全簿解析：遍历全部 sheet（不挑名、不假定连续），整月缺失 sheet 自然跳过 */
export function parseLedgerWorkbook(buf: ArrayBuffer, XLSX: XLSXMod): LedgerPerson[] {
  const wb = XLSX.read(buf, { type: 'array', cellDates: true }) // P0-293：日期列走 cellDates 得 Date
  const out: LedgerPerson[] = []
  for (const name of wb.SheetNames) {
    const ws = wb.Sheets[name]
    if (!ws) continue
    const rows = XLSX.utils.sheet_to_json<RowArr>(ws, { header: 1, defval: '' })
    out.push(...parseLedgerSheet(rows, name))
  }
  return out
}
