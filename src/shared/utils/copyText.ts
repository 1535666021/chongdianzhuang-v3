import { Clipboard } from '@capacitor/clipboard' // P0-327 四层写链同源（原生兜底）
import { toast } from '@/shared/hooks/useToast'
import { useUIStore } from '@/stores/uiStore' // P0-336-R2：壳内 useToast 通道疑似失效，双通道toast（uiStore 直投独立渲染）

/** P0-336-R2（甲方12-28令）：复制链黑匣子——经壳桥写日志（桥由 main.tsx 自愈重建），每层尝试都有记录 */
function clog(m: string): void {
  try { (window as unknown as { __CDZ_SHELL__?: { log?: (m: string, t?: string) => void } }).__CDZ_SHELL__?.log?.(m, 'CP') } catch { /* 静默 */ }
}

/**
 * P0-331：跨页统一复制出口。完整移植 P0-327 四层写链（327 本体在 OrderCard 内，红线①一行未动）：
 * ①navigator.clipboard.writeText ②@capacitor/clipboard 原生插件（Android WebView 假成功实兜底）
 * ③legacy execCommand（补 focus，Android 必需）④400ms 重试（SW claim 竞态自愈）。
 * 双通道皆败才弹红条；成功弹 caller 指定 toast。空文本静默返回 false（守 P0-101 不复制空串）。
 * P0-336-R2：toast 走 useToast 全局 + uiStore 双通道（哪个活着弹哪个），全程桥日志。
 */
export async function copyText(text: string | undefined, successMessage = '已复制'): Promise<boolean> {
  clog(`entry text_len=${text?.length ?? -1}`)
  if (!text) return false
  // 直令修（甲方12-27 11:06「修」）：WebView 挂死看门狗（同 OrderCard 四层链），1.5s 超时跳过保证提示必达
  const withTimeout = <T>(p: Promise<T>, ms: number): Promise<T> =>
    new Promise<T>((resolve, reject) => {
      const t = setTimeout(() => reject(new Error('clip-timeout')), ms)
      p.then(v => { clearTimeout(t); resolve(v) }, e => { clearTimeout(t); reject(e) })
    })
  const write = async (): Promise<boolean> => {
    // P0-339（甲方12-29令）：壳内原生优先——Android WebView 的 navigator.clipboard 挂起白等超时，
    // 壳内 Capacitor 原生插件毫秒级；两环境顺序对调，超时收紧 800ms（正常返回几十 ms，800 足够兜底）
    const inShell = !!(window as unknown as { __CDZ_SHELL__?: unknown }).__CDZ_SHELL__
    if (inShell) {
      try { await withTimeout(Clipboard.write({ string: text }), 1500); clog('L2 native OK(shell-direct)'); return true } catch (e) { clog('L2 native FAIL ' + (e as Error)?.message) }
      try { await withTimeout(navigator.clipboard.writeText(text), 800); clog('L1 writeText OK'); return true } catch (e) { clog('L1 writeText FAIL ' + (e as Error)?.message); return false }
    }
    try { await withTimeout(navigator.clipboard.writeText(text), 800); clog('L1 writeText OK'); return true } catch (e) { clog('L1 writeText FAIL ' + (e as Error)?.message) }
    try { await withTimeout(Clipboard.write({ string: text }), 1500); clog('L2 native OK'); return true } catch (e) { clog('L2 native FAIL ' + (e as Error)?.message); return false }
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
      clog('L3 execCommand ' + ok)
      return ok
    } catch (e) { clog('L3 execCommand EX ' + (e as Error)?.message); return false }
  }
  let ok = await write()
  if (!ok) ok = legacy()
  if (!ok) {
    await new Promise((resolve) => setTimeout(resolve, 400))
    ok = await write()
  }
  clog('final ' + ok)
  if (!ok) {
    toast.error('复制失败，请重试')
    useUIStore.getState().showToast('复制失败，请重试', 'error') // P0-336-R2 双通道
    return false
  }
  toast.success(successMessage)
  useUIStore.getState().showToast(successMessage, 'success') // P0-336-R2 双通道
  return true
}
