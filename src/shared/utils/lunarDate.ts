// P0-278：预约日期行周几/农历工具（lunar-javascript 历算，含节气，6tail）
import { Lunar } from 'lunar-javascript'

const WEEK_CN = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']

/** '2026-12-10' → '周四'；非法输入返回空串 */
export function weekdayCn(dateStr: string): string {
  const d = new Date(`${dateStr}T00:00:00`)
  if (Number.isNaN(d.getTime()) || !dateStr) return ''
  return WEEK_CN[d.getDay()]
}

/** '2026-12-10' → '农历十月廿一'（闰月带'闰'前缀）；非法输入返回空串 */
export function lunarCn(dateStr: string): string {
  try {
    if (!dateStr) return ''
    const d = new Date(`${dateStr}T00:00:00`)
    if (Number.isNaN(d.getTime())) return ''
    const lunar = Lunar.fromDate(d)
    const month = lunar.getMonthInChinese()
    const day = lunar.getDayInChinese()
    const leap = lunar.getMonth() < 0 ? '闰' : ''
    return `农历${leap}${month}月${day}`
  } catch {
    return ''
  }
}
