#!/usr/bin/env node
/* P0-308：业务不变量构建闸（甲方 22:08 令——把结构性短路从"运行时炸"变"构建时拦"）
 * 核心姿势：I1/I2 的导入全链管线 = 真源码文本提取 useBatchParser.ts 预处理段执行——
 * useBatchParser 未来再被改，断言自动跟随测真链路（杜绝 304-R2"三证全绿带病 12 天"复发）。
 * violated 非空 → exit 1 打印明细；通过打印 invariants: N/N pass。
 */
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const __dirname = dirname(fileURLToPath(import.meta.url))
const root = join(__dirname, '..')
// esbuild 现场打包 src（TS+@别名），禁装新测试框架（任务书约束：复用已装 devDependencies）
const esbuild = createRequire(join(root, 'package.json'))('esbuild')
const banner = (m) => `const ${m}={};globalThis.localStorage={getItem:k=>k in ${m}?${m}[k]:null,setItem:(k,v)=>{${m}[k]=String(v)},removeItem:k=>{delete ${m}[k]},clear:()=>{for(const k of Object.keys(${m}))delete ${m}[k]}};`
const defines = { 'import.meta.env.VITE_APP_VERSION': '"inv"', 'import.meta.env.VITE_APP_BUILD_TIME': '"inv"' }

const outfile = join('/tmp', `invariants-bundle-${process.pid}.cjs`)
esbuild.buildSync({
  entryPoints: [join(root, 'src/shared/utils/orderInvariants.ts')],
  bundle: true, platform: 'node', format: 'cjs', outfile,
  alias: { '@': join(root, 'src') },
  banner: { js: banner('__mem') },
  define: defines,
  loader: { '.css': 'empty' },
  logLevel: 'silent',
})
const { INVARIANTS, runInvariants } = createRequire(outfile)(outfile)

// —— 导入全链管线（真源码预处理序）——
const ubpSrc = readFileSync(join(root, 'src/features/batchParser/hooks/useBatchParser.ts'), 'utf-8')
const seg = ubpSrc.match(/result\.items\.forEach\(\(item\) => \{[\s\S]*?\n      \}\)/)
if (!seg) {
  console.error('[invariants] 致命：useBatchParser.ts 预处理段提取失败——导入链结构已变，须人工核对 I1/I2 口径')
  process.exit(1)
}
const parserEntry = join('/tmp', `invariants-parser-${process.pid}.cjs`)
esbuild.buildSync({
  entryPoints: [join(root, 'src/lib/parser.ts')],
  bundle: true, platform: 'node', format: 'cjs', outfile: parserEntry,
  alias: { '@': join(root, 'src') },
  banner: { js: banner('__m2') },
  define: defines,
  logLevel: 'silent',
})
const parser = createRequire(parserEntry)(parserEntry)

const constEntry = join('/tmp', `invariants-const-${process.pid}.cjs`)
esbuild.buildSync({
  stdin: { contents: `export { getPlatformLabel } from '@/constants/platforms'
export { addKnownPlatform } from '@/shared/storage/platformStorage'`, resolveDir: root, loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', outfile: constEntry,
  alias: { '@': join(root, 'src') },
  banner: { js: banner('__m3') },
  define: defines,
  logLevel: 'silent',
})
const { getPlatformLabel, addKnownPlatform } = createRequire(constEntry)(constEntry)

const brandEntry = join('/tmp', `invariants-brand-${process.pid}.cjs`)
esbuild.buildSync({
  stdin: { contents: `export { getBrandLabel } from '@/constants/brands'`, resolveDir: root, loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', outfile: brandEntry,
  alias: { '@': join(root, 'src') }, define: defines,
  logLevel: 'silent',
})
const brandLabelMod = createRequire(brandEntry)(brandEntry)

const runImportPipeline = (text) => {
  const items = parser.parseOrderTextDetailed(text).items
  // 真源码提取的预处理段（与 useBatchParser parse() 内 forEach 同一份代码文本）
  const fn = new Function('result', 'getBrandLabel', 'getPowerLabel', 'getPlatformLabel', 'addKnownPlatform',
    seg[0])
  fn({ items }, brandLabelMod.getBrandLabel, (s) => s, getPlatformLabel, addKnownPlatform)
  return parser.parsedItemsToOrders(items)
}

// —— I6：SW 缓存配额降级探针（真源码提取 install 兜底链 + mock caches.open reject）——
const swSrc = readFileSync(join(root, 'public/sw.js'), 'utf-8')
const runSwQuotaProbe = async () => {
  let openCalled = false, warnCount = 0
  const origWarn = console.warn
  console.warn = () => { warnCount++ }
  let crashed = false
  try {
    // 尾部锚=I6 告警行：未来告警被删→提取失败→探针 crashed→I6 红（把"告警被删"也拦住）
    const chainM = swSrc.match(/caches\.open\(CACHE_NAME\)\s*\.then\(\(c\) => c\.addAll\(STATIC_ASSETS\)\)[\s\S]*?console\.warn\('\[sw\] 最小兜底集缓存降级[\s\S]*?\}\)/)
    if (!chainM) throw new Error('install 兜底链提取失败（I6 告警锚丢失？）')
    const fakeCaches = { open: () => { openCalled = true; return Promise.reject(Object.assign(new Error('QuotaExceeded'), { name: 'QuotaExceeded' })) } }
    const fn = new Function('caches', 'CACHE_NAME', 'STATIC_ASSETS', 'return ' + chainM[0])
    await fn(fakeCaches, 'mock-cache', ['./index.html'])
  } catch {
    crashed = true
  } finally {
    console.warn = origWarn
  }
  return { crashed, warned: warnCount > 0, attemptedWrite: openCalled && !warnCount ? true : false }
}

// —— I7：启动链 phase 容错探针（真源码提取 App.tsx phase 循环体 + 故障 phase 注入）——
const appSrc = readFileSync(join(root, 'src/App.tsx'), 'utf-8')
const runPhaseFaultProbe = async () => {
  const loopM = appSrc.match(/for \(const \[name, fn\] of phases\) \{[\s\S]*?\n  \}/)
  if (!loopM) return { crashed: true, phasesAfterFaultRan: 0, reason: 'phase 循环体提取失败' }
  let ran = 0
  const phases = [
    ['pre', () => { ran++ }],
    ['fault', () => { localStorage.setItem('__inv_probe', '1'); throw new Error('mock storage fault') }],
    ['post1', () => { ran++ }],
    ['post2', () => { ran++ }],
  ]
  let crashed = false
  try {
    const driver = new Function('phases', 'console', 'return (async () => { ' + loopM[0] + ' })()')
    await driver(phases, console)
  } catch {
    crashed = true
  }
  // ran: pre(1) + post1 + post2 = 3；fault 抛错被 phase 级 catch 兜住→ran 仍应=3
  return { crashed, phasesAfterFaultRan: ran === 3 ? 2 : Math.max(0, ran - 1) }
}

const swProbeResult = await runSwQuotaProbe()
const phaseProbeResult = await runPhaseFaultProbe()
const violations = runInvariants({ runImportPipeline, runSwQuotaProbe: () => swProbeResult, runPhaseFaultProbe: () => phaseProbeResult })
if (violations.length > 0) {
  const failedNames = new Set(violations.map(v => v.name))
  console.error(`✘ invariants: ${INVARIANTS.length - failedNames.size}/${INVARIANTS.length} pass`)
  for (const v of violations) console.error(`  ✘ ${v.name}：${v.detail}`)
  process.exit(1)
}
console.log(`invariants: ${INVARIANTS.length}/${INVARIANTS.length} pass`)
