// P0-293 台账对账：历史核对记录（本机 localStorage，禁存上传文件本体、禁存金额）
import { create } from 'zustand'

export interface LedgerReconcileRecord {
  month: string // YYYY-MM
  checkedAt: number
  sysCount: number
  ledgerCount: number
  ok: number
  mismatch: number
  sysOnly: number
  ledgerOnly: number
}

const STORAGE_KEY = 'cdz_ledger_reconcile_v1'

function loadRecords(): LedgerReconcileRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const arr = JSON.parse(raw)
    return Array.isArray(arr) ? arr : []
  } catch {
    return []
  }
}

function saveRecords(records: LedgerReconcileRecord[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(records))
}

interface LedgerReconcileState {
  records: LedgerReconcileRecord[]
  addRecord: (record: LedgerReconcileRecord) => void
}

export const useLedgerReconcileStore = create<LedgerReconcileState>((set) => ({
  records: loadRecords(),
  addRecord: (record) =>
    set((state) => {
      const records = [record, ...state.records.filter((r) => r.month !== record.month)].slice(0, 24)
      saveRecords(records)
      return { records }
    }),
}))
