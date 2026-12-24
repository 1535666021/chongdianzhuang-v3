import type { ScriptTemplate } from '@/constants/scripts'
import { DEFAULT_SCRIPT_TEMPLATES } from '@/constants/scripts'

const STORAGE_KEY = 'cdz_scripts_v1'

/* P0-316 存量模板升级：旧米数句式→自布线变量式（凡线缆/电缆/布线距离米数句统一走 {{cableDistanceText}}/{{actualCableText}}）；
   幂等——升级后旧句式不复存在，二次运行零改写零写库 */
const LEGACY_WIRING_PATTERNS: Array<[RegExp, string]> = [
  [/使用电缆 \{\{actualCable\}\} 米/g, '使用电缆 {{actualCableText}}'],
  [/线缆 \{\{cableDistance\}\} 米/g, '线缆 {{cableDistanceText}}'],
  [/\{\{cableDistance\}\} 米/g, '{{cableDistanceText}}'],
  [/\{\{cableDistance\}\}米/g, '{{cableDistanceText}}'],
  [/\{\{actualCable\}\}米/g, '{{actualCableText}}'],
]

function upgradeLegacyWiringTemplates(list: ScriptTemplate[]): { list: ScriptTemplate[]; changed: number } {
  let changed = 0
  const next = list.map((t) => {
    let content = t.content
    for (const [re, rep] of LEGACY_WIRING_PATTERNS) content = content.replace(re, rep)
    if (content !== t.content) { changed++; return { ...t, content } }
    return t
  })
  return { list: next, changed }
}

function readAll(): ScriptTemplate[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_SCRIPT_TEMPLATES))
      return [...DEFAULT_SCRIPT_TEMPLATES]
    }
    const parsed = JSON.parse(raw) as ScriptTemplate[]
    // P0-316：存量旧句式模板启动自愈升级（有旧句式才写回，幂等）
    const { list, changed } = upgradeLegacyWiringTemplates(parsed)
    if (changed) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list))
      console.log(`[P0-316] 存量话术模板升级 ${changed} 条（自布线变量式）`)
    }
    return list
  } catch {
    return [...DEFAULT_SCRIPT_TEMPLATES]
  }
}

function writeAll(list: ScriptTemplate[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list))
}

let idCounter = Date.now()

function generateId(): string {
  return 'script_' + String(++idCounter)
}

export const scriptStorage = {
  getAll(): ScriptTemplate[] {
    return readAll()
  },

  getByBrand(brand: string): ScriptTemplate[] {
    return readAll().filter((t) => t.brand === brand || t.brand === '通用')
  },

  getByScene(scene: string): ScriptTemplate[] {
    return readAll().filter((t) => t.scene === scene)
  },

  add(template: Omit<ScriptTemplate, 'id'>): ScriptTemplate {
    const list = readAll()
    const newItem: ScriptTemplate = {
      ...template,
      id: generateId(),
      variables: template.variables || [],
    }
    list.push(newItem)
    writeAll(list)
    return newItem
  },

  update(id: string, partial: Partial<ScriptTemplate>): void {
    const list = readAll()
    const idx = list.findIndex((t) => t.id === id)
    if (idx !== -1) {
      list[idx] = { ...list[idx], ...partial }
      writeAll(list)
    }
  },

  remove(id: string): void {
    const list = readAll()
    writeAll(list.filter((t) => t.id !== id))
  },

  resetToDefaults(): void {
    writeAll([...DEFAULT_SCRIPT_TEMPLATES])
  },
}
