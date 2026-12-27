import { Clipboard } from '@capacitor/clipboard' // P0-327 四层写链同源（原生兜底）
import { toast } from '@/shared/hooks/useToast'

/**
 * P0-331：跨页统一复制出口。完整移植 P0-327 四层写链（327 本体在 OrderCard 内，红线①一行未动）：
 * ①navigator.clipboard.writeText ②@capacitor/clipboard 原生插件（Android WebView 假成功实兜底）
 * ③legacy execCommand（补 focus，Android 必需）④400ms 重试（SW claim 竞态自愈）。
 * 双通道皆败才弹红条；成功弹 caller 指定 toast。空文本静默返回 false（守 P0-101 不复制空串）。
 */
export async function copyText(text: string | undefined, successMessage = '已复制'): Promise<boolean> {
  if (!text) return false
  // 直令修（甲方12-27 11:06「修」）：WebView 挂死看门狗（同 OrderCard 四层链），1.5s 超时跳过保证提示必达
  const withTimeout = <T>(p: Promise<T>, ms: number): Promise<T> =>
    new Promise<T>((resolve, reject) => {
      const t = setTimeout(() => reject(new Error('clip-timeout')), ms)
      p.then(v => { clearTimeout(t); resolve(v) }, e => { clearTimeout(t); reject(e) })
    })
  const write = async (): Promise<boolean> => {
    try { await withTimeout(navigator.clipboard.writeText(text), 1500); return true } catch { /* P0-327①：WebView writeText 假成功/拒签→落原生插件 */ }
    try { await withTimeout(Clipboard.write({ string: text }), 1500); return true } catch { return false }
  }
  const legacy = (): boolean => {
    try {
      const ta = document.createElement('textarea')
      ta.value = text
      ta.style.position = 'fixed'
      ta.style.opacity = '0'
      document.body.appendChild(ta)
      ta.focus()
      ta.select()
      ta.setSelectionRange(0, text.length)
      const ok = document.execCommand('copy')
      document.body.removeChild(ta)
      return ok
    } catch { return false }
  }
  let ok = await write()
  if (!ok) ok = legacy()
  if (!ok) {
    await new Promise((resolve) => setTimeout(resolve, 400))
    ok = await write()
  }
  if (!ok) { toast.error('复制失败，请重试'); return false }
  toast.success(successMessage)
  return true
}
