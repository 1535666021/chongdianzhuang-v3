// P0-335：APP 壳更新桥（v5 壳注入 window.__CDZ_SHELL__；v3 __APP_SHELL__ 域手动链调用）
// 契约（双仓同书）：v5 壳实现 check/download/apply 三方法；v3 只读契约不依赖壳实现细节
// P0-344：新增可选第四法 installApk（壳内直装）；getShellInstallBridge 单列探测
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
    /** P0-344：v5 MainActivity 注入的直装函数（DownloadManager→系统安装器） */
    __CDZ_INSTALL__?: (url: string) => Promise<boolean>
  }
}

/** P0-335：桥探测——三方法齐全才认桥；无桥（网页版/dev/旧壳）返回 null，调用方走降级诚实提示 */
export function getShellUpdaterBridge(): ShellUpdaterBridge | null {
  if (typeof window === 'undefined') return null
  const b = window.__CDZ_SHELL__
  if (b && typeof b.check === 'function' && typeof b.download === 'function' && typeof b.apply === 'function') return b
  return null
}

/** P0-344：直装桥探测——仅认函数；无桥返回 null，调用方落浏览器下载兜底 */
export function getShellInstallBridge(): ((url: string) => Promise<boolean>) | null {
  if (typeof window === 'undefined') return null
  const f = window.__CDZ_INSTALL__
  return typeof f === 'function' ? f : null
}
