// P0-278：lunar-javascript 无自带类型声明，最小化补充（仅覆盖本工具用到的 API）
declare module 'lunar-javascript' {
  export class Lunar {
    static fromDate(date: Date): Lunar
    getMonth(): number // 负数=闰月
    getMonthInChinese(): string
    getDayInChinese(): string
  }
}
