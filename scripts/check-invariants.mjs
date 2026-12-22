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

const violations = runInvariants({ runImportPipeline })
if (violations.length > 0) {
  console.error(`✘ invariants: ${INVARIANTS.length - violations.length}/${INVARIANTS.length} pass`)
  for (const v of violations) console.error(`  ✘ ${v.name}：${v.detail}`)
  process.exit(1)
}
console.log(`invariants: ${INVARIANTS.length}/${INVARIANTS.length} pass`)
