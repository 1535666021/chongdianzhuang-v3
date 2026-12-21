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

export function useVersionCheck() {
  const [hasUpdate, setHasUpdate] = useState(false)
  // P0-217 G5c：更新信息含 notes（version.json 携带）
  const [updateInfo, setUpdateInfo] = useState<{ version: string; notes: string[] } | null>(null)
  const checkingRef = useRef(false)

  const checkVersion = useCallback(async (force = false) => {
    if (!isWifiNow()) return false // P0-300：蜂窝网不查更新（纯本地秒开，不 fetch version.json）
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
    if (!isWifiNow()) {
      // P0-300：蜂窝网禁下载，可见提示（复用 uiStore toast）
      useUIStore.getState().showToast('请连接 WiFi 后更新', 'info')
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
      useUIStore.getState().showToast('更新完成，刷新生效', 'success')
      if (!window.confirm('更新完成，刷新生效？')) return // 甲方刷新/点确认才切换
    }
    worker?.postMessage({ type: 'SKIP_WAITING' })
    navigator.serviceWorker.controller?.postMessage({ type: 'SKIP_WAITING' })
    window.setTimeout(reload, 1000)
  }

  return { hasUpdate, updateInfo, handleUpdate, checkNow }
}
