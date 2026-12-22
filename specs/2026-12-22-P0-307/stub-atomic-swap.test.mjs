// P0-307 stub 单测：模拟 SW 全局（caches/fetch/clients）实跑 public/sw.js，三场景
import { readFileSync } from 'node:fs'
import vm from 'node:vm'

const code = readFileSync(new URL('../../public/sw.js', import.meta.url), 'utf8')
  .replace('__APP_VERSION__', "'test-version'")

let pass = 0, fail = 0
const ok = (cond, name) => { cond ? (pass++, console.log('  PASS', name)) : (fail++, console.log('  FAIL', name)) }

const OLD_HTML = '<!doctype html><html><body>OLD-APP</body></html>'
const NEW_HTML = '<!doctype html><html><head><link rel="manifest" href="/manifest.json"><link rel="icon" href="/icon-192.png"><link rel="stylesheet" href="/assets/index-NEW.css"></head><body><script type="module" src="/assets/index-NEW.js"></script></body></html>'

async function run({ assetStatus = {} }) {
  const origin = 'https://app.example.com'
  const stored = new Map()
  const messages = []
  const cache = { put: async (k, v) => { stored.set(k, v) } }
  const sandbox = {
    setTimeout, clearTimeout, AbortController, Response, URL, Error, Promise, RegExp, Set, console,
    caches: { open: async () => cache, match: async (k) => stored.get(k) },
    fetch: async (input) => {
      const url = typeof input === 'string' ? input : input.url
      if (url === origin + '/') return new Response(NEW_HTML, { headers: { etag: 'new-etag' } })
      const st = assetStatus[url]
      if (st && st >= 400) return new Response('err', { status: st })
      return new Response('asset-body')
    },
  }
  sandbox.self = {
    location: { origin },
    __WB_MANIFEST: [],
    __handlers: {},
    addEventListener(t, fn) { sandbox.self.__handlers[t] = fn },
    clients: { matchAll: async () => [{ postMessage: (m) => messages.push(m) }] },
  }
  vm.createContext(sandbox)
  vm.runInContext(code, sandbox)
  const cached = new Response(OLD_HTML, { headers: { etag: 'old-etag' } })
  stored.set('./index.html', cached)
  const event = {
    request: { method: 'GET', url: origin + '/', mode: 'navigate' },
    respondWith(p) { this.__resp = p },
    waitUntil(p) { this.__wait = p },
  }
  sandbox.self.__handlers.fetch(event)
  const resp = await event.__resp               // 命中即返（首屏响应）
  const firstPaint = await resp.clone().text()
  await event.__wait                            // 后台原子换版流程走完
  const finalHtml = stored.get('./index.html')
  return { firstPaint, finalHtml: await finalHtml.text(), messages, stored, assetKeys: [...stored.keys()] }
}

console.log('场景1：HTML变化+全部资源成功 → 换 HTML + NEW_VERSION')
{
  const r = await run({})
  ok(r.finalHtml === NEW_HTML, 'HTML 已被换成新版')
  ok(r.messages.some((m) => m.type === 'NEW_VERSION'), 'NEW_VERSION 已发出')
  ok(r.assetKeys.filter((k) => k.includes('/assets/') || k.includes('manifest') || k.includes('icon')).length === 4, '4 个配套资源全部入缓存')
  ok(r.firstPaint === OLD_HTML, '首屏仍是旧版（命中即返）')
}
console.log('场景2：任一资源 504 → 什么都不换')
{
  const bad = 'https://app.example.com/assets/index-NEW.css'
  const r = await run({ assetStatus: { [bad]: 504 } })
  ok(r.finalHtml === OLD_HTML, 'HTML 维持旧版')
  ok(r.messages.length === 0, '无 NEW_VERSION')
  ok(!r.assetKeys.includes('https://app.example.com/assets/index-NEW.js'), '失败时连成功过的资源也不留半套')
}
console.log('场景3：导航命中即返体验不变')
{
  const r = await run({})
  ok(r.firstPaint === OLD_HTML, '首屏秒开旧缓存，不等后台下载')
}
console.log(`\n结果: ${pass} PASS / ${fail} FAIL`)
process.exit(fail ? 1 : 0)
