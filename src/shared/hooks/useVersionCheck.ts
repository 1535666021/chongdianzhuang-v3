import { useCallback, useEffect, useRef, useState } from 'react'
import { backupLocalData } from '@/shared/storage/dataMigration'
import { useUIStore } from '@/stores/uiStore'
import { getShellUpdaterBridge, getShellInstallBridge } from '@/shared/shell/updaterBridge' // P0-335/P0-344：壳桥

// P0-334：手动链持久化 key（P0-318 件2 口径续态保留——下载中断重进恢复相位显示，续下由用户点击驱动，禁自动）
const UPDATE_STATE_KEY = 'cdz_update_state_v1'
const VERSION_URL = `${import.meta.env.BASE_URL}version.json`
// 直令修（甲方12-27）：壳内检查必须打线上源——same-origin 在 APP 里=内置包自己比自己=永远「已最新」。
// 运行时按桥判定（gh-pages 载荷 __APP_SHELL__=false，桥由壳注入，跨换版恒在）
// P0-342（12-29 甲方手机实证）：Gitee raw 对匿名手机一律 403/404（WAF 风控），下载+检查双废。
// 检查源=双源轮询：①GitHub Release 固定 tag v5-latest（github.com 域甲方实测可达）②Gitee 留口次源。
// 全源失败=诚实落 failed 态（严禁误报「已最新」——P0-334 起 false 语义=无新版，调用端据此发「已最新」toast）
// 源序=可达性×CORS 双考量：①jsDelivr 国内 CDN（网宿节点，带 CORS 头，APP 内 WebView 可 fetch——主源）
// ②GitHub release 链（服务端通但无 CORS 头，APP 内 fetch 被浏览器拦截，留口给未来 Capacitor 配 allowNavigation）
// ③Gitee raw（已废次源留口）。12-30 00:28 甲方真机实证：GitHub 主源 CORS 拦截→诚实报失败（false 语义坑修复已生效）
const REMOTE_VERSION_URLS = [
  'https://cdn.jsdelivr.net/gh/1535666021/chongdianzhuang-v5@check/latest.json',
  'https://github.com/1535666021/chongdianzhuang-v5/releases/latest/download/latest.json',
  'https://gitee.com/brother-qian1535666021/cdz-apk/raw/master/latest.json',
]
// P0-297：境外仓库弱网挂起兜底——SW update 5s 快速失败不裸等。
// 版本检查超时甲方12-27 17:47令：3s→30s——实测检查耗时远超 3 秒（弱网），超时失败被 UI 误报成「已最新」；30 秒内必给真结果，30 秒后再答
const VERSION_CHECK_TIMEOUT = 30000
const SW_UPDATE_TIMEOUT = 5000

// P0-334：手动链相位（行内进度/确认换版唯一依据；306 自动相位机已随自动链拆除）
export type UpdatePhase = 'idle' | 'checking' | 'downloading' | 'ready' | 'failed'

// P0-318 件2：持久化助手——读写全 try/catch（隐私模式/配额满静默降级，内存态不受影响）
type PersistedUpdateState = { hasUpdate: boolean; updateInfo: { version: string; notes: string[] } | null; phase: UpdatePhase }
function saveUpdateState(state: PersistedUpdateState): void {
  try { localStorage.setItem(UPDATE_STATE_KEY, JSON.stringify(state)) } catch { /* 配额满等场景静默：内存态仍在 */ }
}
function loadUpdateState(): PersistedUpdateState | null {
  try {
    const raw = localStorage.getItem(UPDATE_STATE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<PersistedUpdateState> | null
    if (!parsed || parsed.hasUpdate !== true) return null
    const info = parsed.updateInfo
    if (!info || typeof info.version !== 'string') return null
    const phase: UpdatePhase = parsed.phase === 'checking' || parsed.phase === 'downloading' || parsed.phase === 'ready' || parsed.phase === 'failed' ? parsed.phase : 'idle'
    return { hasUpdate: true, updateInfo: { version: info.version, notes: Array.isArray(info.notes) ? info.notes : [] }, phase }
  } catch { return null }
}
function clearUpdateState(): void {
  try { localStorage.removeItem(UPDATE_STATE_KEY) } catch { /* 静默 */ }
}

function fetchWithTimeout(url: string, ms: number): Promise<Response> {
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), ms)
  return fetch(url, { cache: 'no-store', signal: controller.signal }).finally(() => window.clearTimeout(timer))
}

// P0-300/P0-310：WiFi/家庭网判定底座——手动链不再经此门（三默认②：用户主动=授权），仅保留给 App 的 SET_UPDATE_GATE 同步（310 门机制本体）
type ConnectionLike = { type?: string; effectiveType?: string }
export function isWifiNow(): boolean {
  const conn = (navigator as Navigator & { connection?: ConnectionLike }).connection
  if (!conn) return true
  if (typeof conn.type === 'string') return conn.type === 'wifi'
  const et = conn.effectiveType
  if (et === '4g' || et === '3g' || et === '2g' || et === 'slow-2g') return false
  return true
}

// P0-301：家庭网络判定（310 SW 更新门同步专用；手动更新链不走此门）
const GATEWAY_CANDIDATES = ['192.168.1.1', '192.168.0.1', '192.168.31.1', '192.168.2.1', '10.0.0.1', '192.168.3.1']
const GATEWAY_STORE_KEY = 'cdz_home_gateway_v1'
export async function isAllowedNetwork(): Promise<boolean> {
  if (!isWifiNow()) return false
  const learned = localStorage.getItem(GATEWAY_STORE_KEY)
  const list = learned ? [learned] : GATEWAY_CANDIDATES
  for (const ip of list) {
    try {
      const controller = new AbortController()
      const timer = window.setTimeout(() => controller.abort(), 1000)
      await fetch(`http://${ip}/`, { signal: controller.signal, mode: 'no-cors', cache: 'no-store' })
      window.clearTimeout(timer)
      localStorage.setItem(GATEWAY_STORE_KEY, ip)
      return true
    } catch { /* 下一个候选 */ }
  }
  if (learned) localStorage.removeItem(GATEWAY_STORE_KEY)
  return false
}

/** P0-306：下载主体——P0-334 起仅手动链调用（自动触发源全摘）。
 *  纯模块级函数，只依赖注入的相位回调；返回 true=资源全量落库（可切通道），false=失败（旧版原地继续用）。
 *  铁律：本函数绝不 SKIP_WAITING / 绝不 reload——切通道只在用户点确认后发生（310/317 机制复用）。 */
/** P0-306-R1：onProgress 逐资源进度回调（SW PRECACHE_PROGRESS 消息驱动）；导出供 stub 单测直接断言 */
export async function runSilentDownloadBody(onProgress?: (done: number, total: number) => void): Promise<boolean> {
  backupLocalData()
  if (!('serviceWorker' in navigator)) return false
  const registration = await navigator.serviceWorker.getRegistration()
  const updateOk = registration
    ? await Promise.race([
        registration.update().then(() => true).catch(() => false),
        new Promise<boolean>((resolve) => window.setTimeout(() => resolve(false), SW_UPDATE_TIMEOUT)),
      ])
    : false
  const worker = registration?.waiting || registration?.installing
  if (!worker && !updateOk) return false
  const target = worker ?? registration?.installing ?? registration?.waiting
  if (target && target.state !== 'activated') {
    await new Promise<void>((resolve) => {
      const onState = () => {
        if (target.state === 'installed' || target.state === 'activated') {
          target.removeEventListener('statechange', onState)
          resolve()
        }
      }
      target.addEventListener('statechange', onState)
      onState()
    })
    // P0-306-R1：等待段新增 PRECACHE_PROGRESS 监听——逐资源进度实时上报行内进度（done 单调递增由 SW 保证）
    const precacheOk = await new Promise<boolean>((resolve) => {
      const onMsg = (e: MessageEvent) => {
        const data = e.data as { type?: string; done?: number; total?: number } | undefined
        const type = data?.type
        if (type === 'PRECACHE_PROGRESS' && typeof data?.done === 'number' && typeof data?.total === 'number') {
          onProgress?.(data.done, data.total)
        }
        if (type === 'PRECACHE_DONE') { navigator.serviceWorker.removeEventListener('message', onMsg); resolve(true) }
        if (type === 'PRECACHE_FAIL') { navigator.serviceWorker.removeEventListener('message', onMsg); resolve(false) }
      }
      navigator.serviceWorker.addEventListener('message', onMsg)
      // P0-334：手动链标记——SW 端 310 更新门对 manual 消息放行（用户主动=授权，三默认②），门机制本体零改动
      target.postMessage({ type: 'PRECACHE_NOW', manual: true })
    })
    return precacheOk // 中途失败：重试时 PRECACHE_NOW 幂等续传
  }
  return true
}

/** P0-334：就地换版（仅 phase==='ready' 后用户第二次点击确认触发；310 SET_UPDATE_GATE / 317 换版闸机制复用） */
async function activateNewVersion(): Promise<void> {
  const reload = () => window.location.reload()
  // P0-335：壳内经桥原子换版（壳完成重启语义）；无桥=普通重载兜底
  if (__APP_SHELL__ || getShellUpdaterBridge()) {
    const bridge = getShellUpdaterBridge()
    if (bridge) {
      // P0-335-R3：apply 失败显式提示（原静默兜底重载回旧版，用户不知失败原因）——verify 本地化后失败只剩文件缺失类，点重试可解
      const ok = await bridge.apply().catch(() => false)
      if (!ok) useUIStore.getState().showToast('换版校验未通过（资源不完整），点版本号重试', 'error')
      return
    }
    return reload()
  }
  if (!('serviceWorker' in navigator)) return reload()
  navigator.serviceWorker.addEventListener('controllerchange', reload, { once: true })
  // P0-317：激活完整性闸拦截（SW 回 PRECACHE_FAIL/failedReason='activate-verify-failed'）→ 可感知提示+回旧版重载（下载链下次手动重试）；门控语义零变化
  const onBlocked = (e: MessageEvent) => {
    const d = e.data as { type?: string; failedReason?: string } | undefined
    if (d?.type === 'PRECACHE_FAIL' && d?.failedReason === 'activate-verify-failed') {
      navigator.serviceWorker.removeEventListener('controllerchange', reload)
      navigator.serviceWorker.removeEventListener('message', onBlocked)
      useUIStore.getState().showToast('资源未下载完整，已停止切换，点版本号重试', 'error')
      window.setTimeout(reload, 2000)
    }
  }
  navigator.serviceWorker.addEventListener('message', onBlocked)
  window.setTimeout(() => navigator.serviceWorker.removeEventListener('message', onBlocked), 10000)
  const registration = await navigator.serviceWorker.getRegistration()
  registration?.waiting?.postMessage({ type: 'SKIP_WAITING' })
  navigator.serviceWorker.controller?.postMessage({ type: 'SKIP_WAITING' })
  window.setTimeout(reload, 2000)
}

export function useVersionCheck() {
  const [phase, setPhase] = useState<UpdatePhase>('idle')
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null)
  const [latest, setLatest] = useState<{ version: string; notes: string[]; gitee?: string; github?: string; jsd?: string } | null>(null)
  const phaseRef = useRef<UpdatePhase>('idle')
  const busyRef = useRef(false)

  /** P0-334：手动下载（唯一下载触发源——用户点版本号；蜂窝即下不加网门=用户主动授权）。
   *  __APP_SHELL__ 壳内无 SW，结构性不可达：如实提示（壳内就地换版=capacitor 插件级+v5 线二期，见 delivery） */
  const startManualDownload = useCallback(async (info: { version: string; notes: string[] }) => {
    if (__APP_SHELL__ || getShellUpdaterBridge()) {
      // P0-335：壳内完整手动链——经壳桥下载（原生通道，WebView 无 SW 的结构性补链）；
      // 无桥（旧壳/dev）=降级诚实提示，不虚报功能（334 口径保留）
      const bridge = getShellUpdaterBridge()
      if (!bridge) {
        useUIStore.getState().showToast(`发现新版本 v${info.version}，本壳版本过旧不支持就地换版，请向甲方索取新安装包`, 'info')
        phaseRef.current = 'idle'
        setPhase('idle')
        return
      }
      phaseRef.current = 'downloading'
      setPhase('downloading')
      setProgress(null)
      saveUpdateState({ hasUpdate: true, updateInfo: info, phase: 'downloading' })
      let ok = false
      try {
        ok = await bridge.download(info.version, (done, total) => setProgress({ done, total }))
      } catch { ok = false }
      phaseRef.current = ok ? 'ready' : 'failed'
      setPhase(ok ? 'ready' : 'failed')
      saveUpdateState({ hasUpdate: true, updateInfo: info, phase: ok ? 'ready' : 'failed' })
      if (!ok) useUIStore.getState().showToast('新版本下载失败，点版本号重试', 'error')
      else useUIStore.getState().showToast(`新版本 v${info.version} 已下载完成，点版本号确认换版`, 'success')
      return
    }
    if (phaseRef.current === 'downloading') return
    phaseRef.current = 'downloading'
    setPhase('downloading')
    setProgress(null)
    saveUpdateState({ hasUpdate: true, updateInfo: info, phase: 'downloading' })
    let ok = false
    try {
      ok = await runSilentDownloadBody((done, total) => setProgress({ done, total }))
    } catch {
      ok = false // P0-309 增补六①：异常兜底落 failed
    }
    phaseRef.current = ok ? 'ready' : 'failed'
    setPhase(ok ? 'ready' : 'failed')
    saveUpdateState({ hasUpdate: true, updateInfo: info, phase: ok ? 'ready' : 'failed' })
    if (!ok) useUIStore.getState().showToast('新版本下载失败，点版本号重试', 'error')
    else useUIStore.getState().showToast(`新版本 v${info.version} 已下载完成，点版本号确认换版`, 'success')
  }, [])

  /** P0-334：手动检查（唯一检查触发源——用户点版本号）。
   *  永远真查：带 cache-buster（裸读 version.json 会被通道缓存返回旧档）+ 无日期去重（手动语义=每次点击都是真意查询）+ 无网络门（三默认②） */
  const checkVersion = useCallback(async () => {
    if (busyRef.current) return false
    busyRef.current = true
    phaseRef.current = 'checking'
    setPhase('checking')
    try {
      if (!navigator.onLine) {
        phaseRef.current = 'idle'
        setPhase('idle')
        useUIStore.getState().showToast('网络不可用，联网后点版本号重试', 'info')
        return false
      }
      // P0-341 独立化：latest.json 的 payload 版本与内置 __APP_VERSION__ 比，不一致=出了新 APK
      // P0-342：双源轮询——单源挂（Gitee WAF/GitHub 抖动）自动切下一源，全挂才落失败
      let remote: { version?: string; payload?: string; gitee?: string; github?: string; jsd?: string; notes?: string[] } | null = null
      for (const base of REMOTE_VERSION_URLS) {
        try {
          const sep = base.includes('?') ? '&' : '?'
          const response = await fetchWithTimeout(`${base}${sep}t=${Date.now()}`, VERSION_CHECK_TIMEOUT)
          if (!response.ok) throw new Error('bad response')
          remote = await response.json()
          break
        } catch { /* 下一源 */ }
      }
      if (!remote) throw new Error('all remote sources failed')
      const hasNewVersion = Boolean(remote.payload && remote.payload !== __APP_VERSION__)
      if (!hasNewVersion) {
        clearUpdateState() // 已是最新：清残留持久态
        setLatest(null)
        phaseRef.current = 'idle'
        setPhase('idle')
        return false
      }
      const info = { version: remote.version ?? remote.payload!, gitee: remote.gitee ?? '', github: remote.github ?? '', jsd: (remote as { jsd?: string }).jsd ?? '', notes: Array.isArray(remote.notes) ? remote.notes : [] }
      setLatest(info)
      // P0-341：ready 语义=「有新 APK 待下载」，点版本号跳浏览器下载（不再热更下载/换版）
      phaseRef.current = 'ready'
      setPhase('ready')
      saveUpdateState({ hasUpdate: true, updateInfo: info, phase: 'ready' })
      useUIStore.getState().showToast(`发现新版本 v${info.version}，点版本号下载安装`, 'success')
      return true
    } catch {
      // P0-342：全源失败=诚实报失败（行内「检查失败，点重试」+错误 toast），绝不误报「已最新」
      phaseRef.current = 'failed'
      setPhase('failed')
      useUIStore.getState().showToast('版本检查失败，点版本号重试', 'error')
      return true // 已就地反馈失败态：调用端勿再发「已最新」（true≠发现新版，仅=已处理）
    } finally {
      window.setTimeout(() => { busyRef.current = false }, 3000)
    }
  }, [latest, startManualDownload])

  /** P0-334：版本号行点击总入口（SettingsPage 使用）。
   *  状态机：idle/checking→查；downloading→忽略（防重入）；ready→确认换版；failed→重试下载 */
  /** P0-334：返回值=本次点击是否发现新版（SettingsPage 据此发「已是最新」toast——useToast 系统通道） */
  const handleVersionRowClick = useCallback(async (): Promise<boolean> => {
    if (phaseRef.current === 'ready' && latest) {
      phaseRef.current = 'idle'
      setPhase('idle')
      clearUpdateState()
      // P0-341：独立化后 ready=去下载新 APK（Gitee 优先），覆盖安装即可，数据不丢
      const url = latest.jsd || latest.github || latest.gitee // P0-348-R6：jsDelivr 国内CDN置顶，GitHub兜底
      if (url) {
        // P0-344：壳内直装优先——APP 后台下载完成自动弹系统安装器；无桥/失败落浏览器兜底
        const install = getShellInstallBridge()
        if (install) {
          try {
            await install(url)
            useUIStore.getState().showToast('正在后台下载更新包，完成后自动弹出安装', 'success')
            return true
          } catch { /* 落浏览器兜底 */ }
        }
        try {
          const a = document.createElement('a')
          a.href = url; a.target = '_blank'; a.rel = 'noopener noreferrer'
          document.body.appendChild(a); a.click(); a.remove()
        } catch { /* WebView 拦截时落提示 */ }
        useUIStore.getState().showToast('已打开下载页，下完覆盖安装即可（数据不丢）', 'success')
      } else {
        useUIStore.getState().showToast('未获取到下载地址，请稍后再试', 'error')
      }
      return true
    }
    if (phaseRef.current === 'downloading' || phaseRef.current === 'checking') return true
    return await checkVersion()
  }, [latest, checkVersion])

  // P0-318 件3（P0-334 改造）：重进恢复持久态=只恢复显示相位，绝不自动下载/自动检查（禁自动链）
  useEffect(() => {
    const persisted = loadUpdateState()
    if (!persisted?.updateInfo) return
    if (persisted.updateInfo.version === __APP_VERSION__) { clearUpdateState(); return }
    setLatest(persisted.updateInfo)
    if (persisted.phase === 'ready') {
      phaseRef.current = 'ready'
      setPhase('ready') // 资源已全量落库：行内提示「再点一次确认换版」
      return
    }
    // downloading/failed/checking 中断：落 failed 显示态，续下由用户点版本号驱动
    phaseRef.current = 'failed'
    setPhase('failed')
  }, [])

  return { phase, progress, latest, handleVersionRowClick }
}
