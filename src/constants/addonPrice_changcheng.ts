// P0-287：长城系（欧拉/坦克/长城）增项候选判定——欧拉单候选切长城表（batch13 图一21项同源）
export function isChangchengOrder(brand: string | undefined): boolean {
  return brand === '欧拉' || brand === '坦克' || brand === '长城'
}
