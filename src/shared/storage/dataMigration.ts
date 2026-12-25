import type { Order } from '@/types'

const DATA_VERSION_KEY = 'cdz_data_version'
const UPDATE_BACKUP_KEY = 'cdz_update_backup'
const CURRENT_DATA_VERSION = 'v1'
const ORDERS_KEY = 'cdz_v3_orders_list'
const POWER_MIGRATION_KEY = 'cdz_powerkw_migrated_v3'
const POWER_RE = /(\d+(?:\.\d+)?)\s*(?:kw|千瓦)/i
const NUMBER_RE = /\d+(?:\.\d+)?/
const MAX_HISTORICAL_POWER_KW = 7

type LocalData = Record<string, string>

export function backupLocalData(): void {
  const backup: LocalData = {}
  for (let index = 0; index < localStorage.length; index += 1) {
    const key = localStorage.key(index)
    if (key?.startsWith('cdz_')) {
      const value = localStorage.getItem(key)
      if (value !== null) backup[key] = value
    }
  }
  try {
    sessionStorage.setItem(UPDATE_BACKUP_KEY, JSON.stringify(backup))
  } catch (error) {
    // P0-309（增补六②）：备份失败（如 5MB 配额）绝不阻塞更新链，仅告警留痕
    console.warn('backupLocalData 降级（sessionStorage 配额）：', error)
  }
}

export function migrateData(): void {
  restoreUpdateBackup()
  const storedVersion = localStorage.getItem(DATA_VERSION_KEY) || 'v0'
  if (storedVersion === CURRENT_DATA_VERSION) return
  if (storedVersion === 'v0') migrateV0ToV1()
  localStorage.setItem(DATA_VERSION_KEY, CURRENT_DATA_VERSION)
}

export function migratePowerKw(): Order[] | null {
  if (localStorage.getItem(POWER_MIGRATION_KEY)) return null
  const ordersRaw = localStorage.getItem(ORDERS_KEY)
  if (!ordersRaw) {
    localStorage.setItem(POWER_MIGRATION_KEY, 'true')
    return null
  }

  try {
    const orders = JSON.parse(ordersRaw) as Order[]
    if (!Array.isArray(orders)) return null
    let changed = false
    for (const order of orders) {
      const current = order.powerKw?.toString()
      const currentPower = current?.match(NUMBER_RE)?.[0]
      const sourceText = Object.entries(order).reduce<string[]>((texts, [key, value]) => {
        if (key !== 'powerKw' && typeof value === 'string') texts.push(value)
        return texts
      }, []).join(' ')
      const sourcePower = sourceText.match(POWER_RE)?.[1]
      const power = currentPower && Number(currentPower) <= MAX_HISTORICAL_POWER_KW
        ? currentPower
        : sourcePower && Number(sourcePower) <= MAX_HISTORICAL_POWER_KW ? sourcePower : ''
      if (power === current) continue
      order.powerKw = power
      changed = true
    }
    if (changed) localStorage.setItem(ORDERS_KEY, JSON.stringify(orders))
    localStorage.setItem(POWER_MIGRATION_KEY, 'true')
    return changed ? orders : null
  } catch (error) {
    console.error('migratePowerKw failed:', error)
    return null
  }
}

function restoreUpdateBackup(): void {
  try {
    const backup = JSON.parse(sessionStorage.getItem(UPDATE_BACKUP_KEY) || '{}') as LocalData
    Object.entries(backup).forEach(([key, value]) => {
      if (localStorage.getItem(key) === null) localStorage.setItem(key, value)
    })
  } catch {
    // 备份不可读时保留当前本地数据。
  }
}

function migrateV0ToV1(): void {
  try {
    const orders = JSON.parse(localStorage.getItem(ORDERS_KEY) || '[]')
    if (!Array.isArray(orders)) return
    const migrated = orders.map((order) => ({
      ...order,
      materials: Array.isArray(order.materials) ? order.materials : [],
      updatedAt: order.updatedAt ?? order.createdAt ?? Date.now(),
    }))
    localStorage.setItem(ORDERS_KEY, JSON.stringify(migrated))
  } catch {
    // 格式未知的历史数据保持原样，避免迁移过程覆盖用户数据。
  }
}

migrateData()
