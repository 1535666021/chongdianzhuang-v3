// P0-335：APP 壳更新桥（v5 壳注入 window.__CDZ_SHELL__；v3 __APP_SHELL__ 域手动链调用）
// 契约（双仓同书）：v5 壳实现 check/download/apply 三方法；v3 只读契约不依赖壳实现细节
export interface ShellUpdaterBridge {
  /** 查新：壳 http 通道 fetch version.json（唯一点版本号触发的网络动作之一） */
  check: () => Promise<{ version: string; notes: string[] }>
  /** 下载新版资源到壳存储：进度回调 done/total；返回 true=全量落库可换版 */
  download: (version: string, onProgress: (done: number, total: number) => void) => Promise<boolean>
  /** 就地换版：原子切换+重载进新版；返回前壳完成重启语义（本机数据不丢） */
  apply: () => Promise<boolean>
}

declare global {
  interface Window {
    __CDZ_SHELL__?: ShellUpdaterBridge
  }
}

/** P0-335：桥探测——三方法齐全才认桥；无桥（网页版/dev/旧壳）返回 null，调用方走降级诚实提示 */
export function getShellUpdaterBridge(): ShellUpdaterBridge | null {
  if (typeof window === 'undefined') return null
  const b = window.__CDZ_SHELL__
  if (b && typeof b.check === 'function' && typeof b.download === 'function' && typeof b.apply === 'function') return b
  return null
}
