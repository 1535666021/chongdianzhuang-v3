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

export function useVersionCheck() {
  const [hasUpdate, setHasUpdate] = useState(false)
  // P0-217 G5c：更新信息含 notes（version.json 携带）
  const [updateInfo, setUpdateInfo] = useState<{ version: string; notes: string[] } | null>(null)
  const checkingRef = useRef(false)

  const checkVersion = useCallback(async (force = false) => {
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

  useEffect(() => {
    const onVisible = () => { if (document.visibilityState === 'visible') void checkVersion() }
    void checkVersion()
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [checkVersion])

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
    worker?.postMessage({ type: 'SKIP_WAITING' })
    navigator.serviceWorker.controller?.postMessage({ type: 'SKIP_WAITING' })
    window.setTimeout(reload, 1000)
  }

  return { hasUpdate, updateInfo, handleUpdate, checkNow }
}
