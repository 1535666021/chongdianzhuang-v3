import { useCallback, useEffect, useRef, useState } from 'react'
import { backupLocalData } from '@/shared/storage/dataMigration'
import { useUIStore } from '@/stores/uiStore'

const CHECK_DATE_KEY = 'cdz_last_update_check'
// P0-318 件2：更新态持久化 key——hasUpdate/updateInfo/相位落 localStorage（小体积 JSON），重进 App 恢复渲染
const UPDATE_STATE_KEY = 'cdz_update_state_v1'
const VERSION_URL = `${import.meta.env.BASE_URL}version.json`
// P0-297：境外仓库弱网挂起兜底——版本检查 3s / SW update 5s，超时快速失败不裸等
const VERSION_CHECK_TIMEOUT = 3000
const SW_UPDATE_TIMEOUT = 5000

// P0-306（甲方 12-22 19:16-19:17 令）：下载相位机——横幅/操作卡按相位渲染；failed 永不切通道
export type UpdatePhase = 'idle' | 'downloading' | 'ready' | 'failed'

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
    const phase: UpdatePhase = parsed.phase === 'downloading' || parsed.phase === 'ready' || parsed.phase === 'failed' ? parsed.phase : 'idle'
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

// P0-300：仅 WiFi 更新门（甲方 09:47 真机令：蜂窝网纯本地秒开，不查更不下载）
type ConnectionLike = { type?: string; effectiveType?: string }
export function isWifiNow(): boolean {
  const conn = (navigator as Navigator & { connection?: ConnectionLike }).connection
  if (!conn) return true
  if (typeof conn.type === 'string') return conn.type === 'wifi'
  const et = conn.effectiveType
  if (et === '4g' || et === '3g' || et === '2g' || et === 'slow-2g') return false
  return true
}

// P0-301 增补（甲方 17:00/17:02 令）：指定家庭网络才可更新（xiaoli/xiaoli1）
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

/** P0-306：下载主体（原 handleUpdate 的 backup→update()→等 installed→PRECACHE_NOW→DONE/FAIL 全链）。
 *  纯模块级函数，只依赖注入的相位回调；返回 true=资源全量落库（可切通道），false=失败（旧版原地继续用）。
 *  铁律：本函数绝不 SKIP_WAITING / 绝不 reload——切通道只在用户点「立即更新」后发生。 */
/** P0-306-R1：onProgress 逐资源进度回调（SW PRECACHE_PROGRESS 消息驱动）；导出供 stub 单测直接断言 */
export async function runSilentDownloadBody(onProgress?: (done: number, total: number) => void): Promise<boolean> {
  backupLocalData()
  localStorage.removeItem(CHECK_DATE_KEY)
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
    // P0-306-R1：等待段新增 PRECACHE_PROGRESS 监听——逐资源进度实时上报页面进度条（done 单调递增由 SW 保证）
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
      target.postMessage({ type: 'PRECACHE_NOW' })
    })
    return precacheOk // 中途失败：重试时 PRECACHE_NOW 幂等续传
  }
  return true
}

/** P0-306：切通道（仅 phase==='ready' 后用户点「立即更新」触发；语义同补3b 双通道 SKIP_WAITING） */
async function activateNewVersion(): Promise<void> {
  const reload = () => window.location.reload()
  if (!('serviceWorker' in navigator)) return reload()
  navigator.serviceWorker.addEventListener('controllerchange', reload, { once: true })
  // P0-317：激活完整性闸拦截（SW 回 PRECACHE_FAIL/failedReason='activate-verify-failed'）→ 可感知提示+回旧版重载（下载链下次自动重试）；门控语义零变化
  const onBlocked = (e: MessageEvent) => {
    const d = e.data as { type?: string; failedReason?: string } | undefined
    if (d?.type === 'PRECACHE_FAIL' && d?.failedReason === 'activate-verify-failed') {
      navigator.serviceWorker.removeEventListener('controllerchange', reload)
      navigator.serviceWorker.removeEventListener('message', onBlocked)
      useUIStore.getState().showToast('资源未下载完整，已停止切换，稍后自动重试', 'error')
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
  const [hasUpdate, setHasUpdate] = useState(false)
  const [updateInfo, setUpdateInfo] = useState<{ version: string; notes: string[] } | null>(null)
  // P0-306：下载相位（横幅/操作卡渲染唯一依据；failed 状态下 handleUpdate 不得切通道）
  const [updatePhase, setUpdatePhase] = useState<UpdatePhase>('idle')
  // P0-306-R1：下载进度（SW PRECACHE_PROGRESS 驱动；横幅进度条数据源）
  const [updateProgress, setUpdateProgress] = useState<{ done: number; total: number } | null>(null)
  const phaseRef = useRef<UpdatePhase>('idle')
  const checkingRef = useRef(false)
  // P0-318 件2：updateInfo 镜像 ref——供下载流相位持久化取值（不增 hook 依赖面）
  const updateInfoRef = useRef<{ version: string; notes: string[] } | null>(null)

  /** P0-306：静默下载统一入口（自动检查与手动点按复用）。家庭网门在最前；幂等（下载中不重入）；相位全程驱动 UI。 */
  const startSilentDownload = useCallback(async () => {
    if (__APP_SHELL__) return // P0-319：APK 壳内禁用自动更新链（零请求零下载零横幅）
    if (!(await isAllowedNetwork())) {
      useUIStore.getState().showToast('仅家庭网络（xiaoli/xiaoli1）可更新', 'info')
      return
    }
    if (phaseRef.current === 'downloading') return
    phaseRef.current = 'downloading'
    setUpdatePhase('downloading')
    setUpdateProgress(null)
    if (updateInfoRef.current) saveUpdateState({ hasUpdate: true, updateInfo: updateInfoRef.current, phase: 'downloading' })
    let ok = false
    try {
      ok = await runSilentDownloadBody((done, total) => setUpdateProgress({ done, total }))
    } catch {
      // P0-309（增补六①）：下载链异常兜底——异常（如下载中 storage 配额错误未被内层捕获）落 failed 相位走既有失败提示
      ok = false
    }
    phaseRef.current = ok ? 'ready' : 'failed'
    setUpdatePhase(ok ? 'ready' : 'failed')
    if (updateInfoRef.current) saveUpdateState({ hasUpdate: true, updateInfo: updateInfoRef.current, phase: ok ? 'ready' : 'failed' })
    if (!ok) useUIStore.getState().showToast('新版本下载失败，下次刷新自动重试', 'error')
  }, [])

  const checkVersion = useCallback(async (force = false) => {
    if (__APP_SHELL__) return false // P0-319：壳内不查更
    if (!(await isAllowedNetwork())) return false // 第一门：非家庭网络零请求零下载零提示
    const today = new Date().toISOString().slice(0, 10)
    if (!force && localStorage.getItem(CHECK_DATE_KEY) === today) return false
    if (!navigator.onLine) return false
    try {
      const url = force ? `${VERSION_URL}?t=${Date.now()}` : VERSION_URL
      const response = await fetchWithTimeout(url, VERSION_CHECK_TIMEOUT)
      if (!response.ok) return false
      const { version, notes } = await response.json() as { version?: string; notes?: string[] }
      const hasNewVersion = Boolean(version && version !== __APP_VERSION__)
      // P0-318 件1：去重钥匙条件化——查到新版不写 CHECK_DATE（当天重进不被去重误杀，提示可再现）；无新版才写
      if (!hasNewVersion) {
        localStorage.setItem(CHECK_DATE_KEY, today)
        clearUpdateState() // 已是最新/无事：清残留持久态
      }
      if (hasNewVersion) {
        const info = { version: version!, notes: Array.isArray(notes) ? notes : [] }
        setHasUpdate(true)
        setUpdateInfo(info)
        updateInfoRef.current = info
        // P0-318 件2：持久化 hasUpdate+updateInfo，重进 App 即恢复横幅/更新卡渲染
        saveUpdateState({ hasUpdate: true, updateInfo: info, phase: 'downloading' })
        // P0-306（甲方令）：发现新版→顶部横幅+后台静默下载同时开始，用户不用再点任何东西
        void startSilentDownload()
      }
      navigator.serviceWorker?.getRegistration().then((registration) => registration?.update())
      return hasNewVersion
    } catch {
      // P0-318 件1：失败≠无新版，不抢写去重钥匙（口径：无新版才写）
      return false
    }
  }, [startSilentDownload])

  // P0-318 件3：SW waiting 探测恢复——重进 App 恢复持久态并判定相位（家庭网门内才恢复：蜂窝/外出零提示零下载，P0-300/301 门语义零变化）
  useEffect(() => {
    if (__APP_SHELL__) return // P0-319：壳内不恢复更新态
    const persisted = loadUpdateState()
    if (!persisted?.updateInfo) return
    // 已切到新版（localStorage 跨版本存活）→ 清残留态，不恢复旧提示
    if (persisted.updateInfo.version === __APP_VERSION__) { clearUpdateState(); return }
    void (async () => {
      if (!(await isAllowedNetwork())) return // 非家庭网：零提示零下载
      updateInfoRef.current = persisted.updateInfo
      setHasUpdate(true)
      setUpdateInfo(persisted.updateInfo)
      const registration = await navigator.serviceWorker?.getRegistration()
      if (registration?.waiting) {
        // 新 SW 已全量落库并 waiting=资源就绪 → 「立即更新」卡恢复
        phaseRef.current = 'ready'
        setUpdatePhase('ready')
        saveUpdateState({ hasUpdate: true, updateInfo: persisted.updateInfo, phase: 'ready' })
        return
      }
      if (persisted.phase === 'downloading' || persisted.phase === 'ready') {
        // 下载中/就绪但 SW 不在 waiting（重进被杀/极端回收）→ 幂等重入续传，进度条重新挂上
        void startSilentDownload()
        return
      }
      phaseRef.current = 'failed'
      setUpdatePhase('failed')
      saveUpdateState({ hasUpdate: true, updateInfo: persisted.updateInfo, phase: 'failed' })
    })()
  }, [startSilentDownload])

  const checkNow = useCallback(async () => {
    if (checkingRef.current) return false
    checkingRef.current = true
    try {
      return await checkVersion(true)
    } finally {
      window.setTimeout(() => { checkingRef.current = false }, 3000)
    }
  }, [checkVersion])

  /** P0-306：用户点「立即更新」——仅 ready 相位切通道；其余相位走静默下载流（内部有家庭网门+toast） */
  const handleUpdate = useCallback(async () => {
    if (phaseRef.current === 'ready') {
      phaseRef.current = 'idle'
      setUpdatePhase('idle')
      clearUpdateState() // P0-318：切通道即清持久态（双保险，版本匹配守卫在恢复段另有兜底）
      await activateNewVersion()
      return
    }
    void startSilentDownload()
  }, [startSilentDownload])

  return { hasUpdate, updateInfo, handleUpdate, checkNow, updatePhase, updateProgress }
}
