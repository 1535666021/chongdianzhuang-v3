import { useCallback, useEffect, useRef, useState } from 'react'
import { backupLocalData } from '@/shared/storage/dataMigration'
import { useUIStore } from '@/stores/uiStore'

const CHECK_DATE_KEY = 'cdz_last_update_check'
const VERSION_URL = `${import.meta.env.BASE_URL}version.json`
// P0-297：境外仓库弱网挂起兜底——版本检查 3s / SW update 5s，超时快速失败不裸等
const VERSION_CHECK_TIMEOUT = 3000
const SW_UPDATE_TIMEOUT = 5000

function fetchWithTimeout(url: string, ms: number): Promise<Response> {
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), ms)
  return fetch(url, { cache: 'no-store', signal: controller.signal }).finally(() => window.clearTimeout(timer))
}

// P0-300：仅 WiFi 更新门（甲方 09:47 真机令：蜂窝网纯本地秒开，不查更不下载）
// 判定唯一出口：type 可用=唯一准绳；type 缺失用 effectiveType（4g/3g=蜂窝不更新；未知默认允许，防误伤桌面/老设备）
type ConnectionLike = { type?: string; effectiveType?: string }
export function isWifiNow(): boolean {
  const conn = (navigator as Navigator & { connection?: ConnectionLike }).connection
  if (!conn) return true // 无 Network Information API（桌面 Safari 等）→ 不门控
  if (typeof conn.type === 'string') return conn.type === 'wifi'
  const et = conn.effectiveType
  if (et === '4g' || et === '3g' || et === '2g' || et === 'slow-2g') return false
  return true // 未知默认允许，防误伤
}

// P0-301 增补（甲方 17:00/17:02 令）：指定家庭网络才可更新
// SSID 不可读（Web 标准），等效=WiFi 且家庭网关可达；指纹学习：首次成功后只探该 IP（<1s），连续失败清指纹自动重扫
const GATEWAY_CANDIDATES = ['192.168.1.1', '192.168.0.1', '192.168.31.1', '192.168.2.1', '10.0.0.1', '192.168.3.1']
const GATEWAY_STORE_KEY = 'cdz_home_gateway_v1'
export async function isAllowedNetwork(): Promise<boolean> {
  if (!isWifiNow()) return false // 蜂窝绝对禁止（P0-300 判定复用）
  const learned = localStorage.getItem(GATEWAY_STORE_KEY)
  const list = learned ? [learned] : GATEWAY_CANDIDATES
  for (const ip of list) {
    try {
      const controller = new AbortController()
      const timer = window.setTimeout(() => controller.abort(), 1000)
      await fetch(`http://${ip}/`, { signal: controller.signal, mode: 'no-cors', cache: 'no-store' })
      window.clearTimeout(timer)
      localStorage.setItem(GATEWAY_STORE_KEY, ip) // 指纹学习：下次只探这个
      return true
    } catch {
      /* 下一个候选 */
    }
  }
  if (learned) localStorage.removeItem(GATEWAY_STORE_KEY) // 连续失败（搬家/换路由）→ 清指纹，下次全扫重学
  return false
}

export function useVersionCheck() {
  const [hasUpdate, setHasUpdate] = useState(false)
  // P0-217 G5c：更新信息含 notes（version.json 携带）
  const [updateInfo, setUpdateInfo] = useState<{ version: string; notes: string[] } | null>(null)
  const checkingRef = useRef(false)

  const checkVersion = useCallback(async (force = false) => {
    if (!(await isAllowedNetwork())) return false // P0-301 增补：非家庭网络（蜂窝/外部 WiFi）不查更新
    const today = new Date().toISOString().slice(0, 10)
    if (!force && localStorage.getItem(CHECK_DATE_KEY) === today) return false
    if (!navigator.onLine) return false
    try {
      const url = force ? `${VERSION_URL}?t=${Date.now()}` : VERSION_URL
      const response = await fetchWithTimeout(url, VERSION_CHECK_TIMEOUT)
      if (!response.ok) return false
      const { version, notes } = await response.json() as { version?: string; notes?: string[] }
      localStorage.setItem(CHECK_DATE_KEY, today)
      const hasNewVersion = Boolean(version && version !== __APP_VERSION__)
      if (hasNewVersion) {
        setHasUpdate(true)
        setUpdateInfo({ version: version!, notes: Array.isArray(notes) ? notes : [] })
      }
      navigator.serviceWorker?.getRegistration().then((registration) => registration?.update())
      return hasNewVersion
    } catch {
      // P0-297：失败/超时=当天不再重试（补写 CHECK_DATE_KEY），弱网不反复挂起
      localStorage.setItem(CHECK_DATE_KEY, today)
      return false
    }
  }, [])


  const checkNow = useCallback(async () => {
    if (checkingRef.current) return false
    checkingRef.current = true
    try {
      return await checkVersion(true)
    } finally {
      window.setTimeout(() => { checkingRef.current = false }, 3000)
    }
  }, [checkVersion])

  const handleUpdate = async () => {
    if (!(await isAllowedNetwork())) {
      // P0-301 增补（甲方令）：非家庭网络零请求零下载，可见提示
      useUIStore.getState().showToast('仅家庭网络（xiaoli/xiaoli1）可更新', 'info')
      return
    }
    backupLocalData()
    localStorage.removeItem(CHECK_DATE_KEY)
    const reload = () => window.location.reload()
    if (!('serviceWorker' in navigator)) return reload()
    navigator.serviceWorker.addEventListener('controllerchange', reload, { once: true })
    const registration = await navigator.serviceWorker.getRegistration()
    // P0-297：update() 包 5 秒超时（Promise.race，update 无 AbortController），超时/失败不无限 pending
    const updateOk = registration
      ? await Promise.race([
          registration.update().then(() => true).catch(() => false),
          new Promise<boolean>((resolve) => window.setTimeout(() => resolve(false), SW_UPDATE_TIMEOUT)),
        ])
      : false
    const worker = registration?.waiting || registration?.installing
    if (!worker && !updateOk) {
      // 无新 worker 且 update 失败=网络差，可见提示并中止（不裸 reload）
      useUIStore.getState().showToast('网络差，更新未完成，请稍后再试', 'error')
      return
    }
    // P0-301：下载完成才算完——等新 SW installed（precache 全量落库）再提示，点确认才 skipWaiting+reload
    const target = worker ?? registration?.installing ?? registration?.waiting
    if (target && target.state !== 'activated') {
      useUIStore.getState().showToast('新版本下载中，请稍候…', 'info')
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
      // P0-301 增补（17:03 令）：install 不预下载——新 SW 待命；发 PRECACHE_NOW 全套下载，完成回 PRECACHE_DONE 才提示
      const precacheOk = await new Promise<boolean>((resolve) => {
        const onMsg = (e: MessageEvent) => {
          const type = (e.data as { type?: string } | undefined)?.type
          if (type === 'PRECACHE_DONE') { navigator.serviceWorker.removeEventListener('message', onMsg); resolve(true) }
          if (type === 'PRECACHE_FAIL') { navigator.serviceWorker.removeEventListener('message', onMsg); resolve(false) }
        }
        navigator.serviceWorker.addEventListener('message', onMsg)
        target.postMessage({ type: 'PRECACHE_NOW' })
      })
      if (!precacheOk) {
        useUIStore.getState().showToast('资源下载未完成（网络差），请重试', 'error')
        return // 中途失败：重试时 PRECACHE_NOW 幂等续传
      }
      // 补3b（甲方22:50确认）：下完即切通道打开——不等确认，刷新页面=立即切新版秒开
      useUIStore.getState().showToast('更新完成，请刷新', 'success')
      worker?.postMessage({ type: 'SKIP_WAITING' })
      navigator.serviceWorker.controller?.postMessage({ type: 'SKIP_WAITING' })
      return // 不自动 reload：用户刷新即切（补3b 语义）
    }
    worker?.postMessage({ type: 'SKIP_WAITING' })
    navigator.serviceWorker.controller?.postMessage({ type: 'SKIP_WAITING' })
    window.setTimeout(reload, 1000)
  }

  return { hasUpdate, updateInfo, handleUpdate, checkNow }
}
