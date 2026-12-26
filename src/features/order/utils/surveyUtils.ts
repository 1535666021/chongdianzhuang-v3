/** P0-122：材料名字号自适应——名称越长字号越小（线性平滑过渡），下限11px；配合换行(whiteSpace:normal/break-all)保证任何长度全名完整显示，禁ellipsis截断 */
export function adaptiveNameFontSize(name: string): number {
  const len = (name || '').length
  return Math.max(11, Math.round((15 - len * 0.2) * 10) / 10)
}

