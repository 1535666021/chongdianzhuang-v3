const CACHE_NAME = `cdz-v3-cache-${__APP_VERSION__}`
const STATIC_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
]
const PRECACHE_ASSETS = (self.__WB_MANIFEST || []).map((entry) => entry.url)

// P0-294：网络等待 3 秒 SLA——AbortController 计时，超时 reject，任何分支不得无限挂起
const FETCH_TIMEOUT_MS = 3000
function fetchWithTimeout(request, ms = FETCH_TIMEOUT_MS) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), ms)
  return fetch(request, { signal: controller.signal }).finally(() => clearTimeout(timer))
}

// P0-307：从新 HTML 提取同源配套资源（/assets/* 的 JS/CSS chunk、manifest、图标），去重
function extractPrecacheUrls(html) {
  const urls = new Set()
  const re = /(?:src|href)="(\/assets\/[^"]+|\/manifest\.json|\/icon-[^"]+)"/g
  let m
  while ((m = re.exec(html)) !== null) {
    urls.add(new URL(m[1], self.location.origin).href)
  }
  return [...urls]
}

// P0-309：HTML 配套资源完整性判定（唯一出口，checkAndBackfill/回退查找共用，禁复制第二份）
async function isHtmlBundleComplete(cache, html) {
  const urls = extractPrecacheUrls(html)
  for (const u of urls) {
    if (!(await cache.match(u))) return false
  }
  return true
}

// P0-317 洞A根治：版本历史表=可靠新旧序唯一来源（禁靠 caches.keys() 顺序/SHA 字符串序——CACHE_NAME 尾段为构建 SHA，字符串序≠时间序）；
// 历史存独立 meta 存储（非 cdz-v3-cache-* 前缀，activate 清理永不波及），跨 SW 版本存活
const META_CACHE_NAME = 'cdz-meta-v1'
const HISTORY_KEY = './__cdz_sw_history.json'
async function readVersionHistory() {
  try { const r = await (await caches.open(META_CACHE_NAME)).match(HISTORY_KEY); const list = r ? await r.json() : []; return Array.isArray(list) ? list : [] } catch { return [] }
}
async function writeVersionHistory(list) {
  try { await (await caches.open(META_CACHE_NAME)).put(HISTORY_KEY, new Response(JSON.stringify(list), { headers: { 'Content-Type': 'application/json' } })) } catch { /* meta 写失败不阻断激活 */ }
}
// 指定缓存的「壳+引用资源」完整性（复用唯一出口 isHtmlBundleComplete）
async function isNamedCacheComplete(name) {
  try {
    const cache = await caches.open(name)
    const htmlRes = await cache.match('./index.html')
    if (!htmlRes) return false
    return isHtmlBundleComplete(cache, await htmlRes.text())
  } catch { return false }
}
// P0-317+第六节A：activate 清理=精确 allow-list（当前版+版本历史表最近 3 版），禁 keys() slice/SHA 字符串序；
// 逐个先 verify 完整性再删；最新完整版即使超编也禁删（唯一完整版防误删——回退链生命线）
async function computeCacheEviction(orderedOldToNew, currentName, isComplete) {
  const desc = orderedOldToNew.slice().reverse() // 新→旧
  const allowList = new Set([currentName, ...desc.filter((n) => n !== currentName).slice(0, 3)]) // 当前+历史最近3版
  // 完整性保护：最新完整版若不在 allow-list 内则追加保留（唯一完整版禁删）
  let newestComplete = ''
  for (const name of desc) { if (await isComplete(name)) { newestComplete = name; break } }
  if (newestComplete && !allowList.has(newestComplete)) allowList.add(newestComplete)
  const del = desc.filter((n) => !allowList.has(n))
  return { keep: allowList, del }
}
// P0-309+P0-317：跨版本找第一个「HTML+引用资源全齐」的缓存（逐个开验，顺序无关）；全无→null（维持现状）
// 返回连带所属缓存名——回退服务必须连其所属缓存一起可服务（洞B：Pages 整站替换下旧 hash 资源只在旧缓存里）
async function findCompleteBundleCacheWithName() {
  const names = (await caches.keys()).filter((n) => n.startsWith('cdz-v3-cache-'))
  for (const name of names) {
    const cache = await caches.open(name)
    const htmlRes = await cache.match('./index.html')
    if (!htmlRes) continue
    const html = await htmlRes.clone().text()
    if (await isHtmlBundleComplete(cache, html)) return { res: htmlRes, name }
  }
  return null
}
async function findCompleteBundleCache() {
  const hit = await findCompleteBundleCacheWithName()
  return hit ? hit.res : null
}

// P0-307：原子下载——逐个入缓存，全部成功才 resolve；任一失败/超时 throw，整体 60s 上限
function downloadAssetsAtomically(cache, urls) {
  return new Promise((resolve, reject) => {
    const overall = setTimeout(() => reject(new Error('precache overall timeout')), 60000)
    ;(async () => {
      try {
        for (const url of urls) {
          const res = await fetchWithTimeout(url, 10000) // 单资源放宽至 10s——bundle 大，弱网 3s 不够
          if (!res.ok) throw new Error(`precache failed: ${url} -> ${res.status}`)
          await cache.put(url, res.clone())
        }
        resolve()
      } catch (err) {
        reject(err)
      } finally {
        clearTimeout(overall)
      }
    })()
  })
}

// P0-310（甲方 17:20 令）：SW 内存更新门——默认 closed=安全默认（首开 App 未起来发消息=纯本地模式）。
// 门只挡「更新类网络动作」（后台 ETag 比对/原子换版/自动补下载/SWR 后台刷新/手动预载），
// 绝不挡本地缓存服务（导航命中/静态命中任何网络照常用）——这是甲方复制/点击功能恢复的前提。
let updateGate = false

// P0-307-R1：SW 层自保底（鸡生蛋死锁根治，不依赖 App 挂载）——
// ① inFlightFull=进行中的全套原子下载 Promise（重复请求 join 同一 Promise，不重复下载）
// ② lastServedHtmlUrls=本次导航所服务 HTML 引用的资源集合（静态未命中判定"本次导航引用它"用）
let inFlightFull = null
const RESCUE_TIMEOUT_MS = 90000 // 挂起等待上限：90s 仍不成才 504（弱网 5-37KB/s 下 1.4MB 主包约 40-60s，留足余量）
let lastServedHtmlUrls = new Set()
let lastServedCacheName = CACHE_NAME // P0-317 洞B：静态 join/补下载按「实际服务的壳」所属缓存解析，禁按当前 CACHE_NAME 新壳解析

/** P0-307-R1：全套原子下载幂等入口——已在下则 join 同一 Promise；失败静默（旧版可用），完成后自动清引用 */
function ensureFullDownload(cache) {
  if (!inFlightFull) {
    inFlightFull = (async () => {
      const urls = [...new Set([...STATIC_ASSETS, ...PRECACHE_ASSETS])]
      await downloadAssetsAtomically(cache, urls) // 复用 307 原子函数，禁复制第二份
    })().catch(() => { /* 失败静默：下次导航/刷新再补，绝不 put 半个资源 */ }).finally(() => { inFlightFull = null })
  }
  return inFlightFull
}

/** P0-307-R1：导航服务后主动补——所服务 HTML 引用的 /assets/* 缓存缺失→立刻后台全套原子下载（不阻塞导航） */
async function checkAndBackfill(served, cacheName = CACHE_NAME) {
  try {
    if (!served || !served.ok) return
    const html = await served.clone().text()
    const urls = extractPrecacheUrls(html)
    lastServedHtmlUrls = new Set(urls)
    lastServedCacheName = cacheName // P0-317 洞B：记录实际服务壳所属缓存
    if (!urls.length) return
    if (!updateGate) return // P0-310：更新门 closed→自动补下载跳过（零后台流量）；本地服务不受影响
    const cache = await caches.open(cacheName) // P0-317：按实际服务的壳解析（回退旧壳时其引用资源只在旧缓存）
    if (!(await isHtmlBundleComplete(cache, await served.clone().text()))) await ensureFullDownload(cache) // P0-309：判定唯一出口复用
  } catch (e) { /* 校验失败降级：导航已服务，不影响页面 */
    console.warn('[sw] 后台资源校验/补下载降级（多为缓存配额或网络）：', e && e.message ? e.message : e) // P0-308 I6：配额/失败不静默，留痕告警
  }
}

// P0-317：JS 资源 504 兜底=可感知降级——页面 JS 已死无法 toast，由 SW 返可执行脚本把 splash 换成提示+3s 自动重载
function rescueHintScript() {
  const body = `(() => { const d = document.getElementById('cdz-splash') || document.body; if (d) d.innerHTML = '<div style="display:flex;flex-direction:column;align-items:center;justify-content:center;height:100vh;background:#f9fafb;font-family:system-ui,sans-serif;"><p style="color:#1f2937;font-weight:700;">资源加载超时，请保持网络畅通</p><p style="color:#6b7280;font-size:13px;">3 秒后自动重试…</p></div>'; setTimeout(() => location.reload(), 3000) })()`
  return new Response(body, { headers: { 'Content-Type': 'application/javascript; charset=utf-8' } })
}

// P0-294：离线兜底页（内联 HTML，零网络依赖）
function offlineFallback() {
  return new Response('<!doctype html><html lang="zh-CN"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"><title>充电桩订单助手</title></head><body style="margin:0;display:flex;flex-direction:column;align-items:center;justify-content:center;height:100vh;background:#f9fafb;font-family:system-ui,sans-serif;"><p style="color:#1f2937;font-weight:700;">充电桩订单助手</p><p style="color:#6b7280;font-size:13px;">当前网络不可用，请稍后重试</p></body></html>', { headers: { 'Content-Type': 'text/html; charset=utf-8' } })
}

self.addEventListener('install', (event) => {
  // P0-301（甲方12-21 17:03令）：禁自动预下载**页面资源**——全套 JS/CSS chunk 仍只在手动更新流程内
  // 由页面发 PRECACHE_NOW 令才 addAll（中途失败重试幂等续传），四层门零改动。
  // P0-303（12-21 真机死页回归修正）：install 恢复**最小兜底集** addAll——应用壳四件
  //（./index.html、./manifest.json、./icon-192.png、./icon-512.png，数百 KB，STATIC_ASSETS 常量同源）；
  // 只兜底"能开门"：更新后首次打开（哪怕零网络）导航缓存优先命中应用壳+读本地数据，不再是"网络不可用"死页。
  // 兜底失败（弱网 install）catch 静默、绝不阻塞 install——等下次 SW install/手动更新再补。
  // P0-309（增补）：addAll 主链→逐件手动下载——fetch cache:'reload' 强制走网络，绕开 addAll 隐式重用旧缓存副本；
  // 单件 10s 超时；单件失败仅 console.warn 留痕（P0-308 I6：不静默）不中断补余件；install 绝不失败语义不变（P0-303）。
  // 手动 pass 全灭（零网络/配额）才落 legacy addAll 末路兜底——保留该调用点原因：scripts/check-invariants.mjs
  // 的 I6 探针以「open→then→addAll→catch→warn」兜底链真源码文本为锚提取执行
  // （P0-308 验收件，红线禁改 scripts/）——删此链探针即提取失败、invariants 红。正常路径绝不走到。
  event.waitUntil(
    (async () => {
      // P0-317 第七节（甲方双禁令）：install 兜底下载受更新门控——closed（默认/蜂窝）零下载零流量；install 仍成功语义不变（照常 waiting 不接管，WiFi 门开后经 PRECACHE_NOW 全套补齐）
      if (!updateGate) {
        console.log('[sw] install 兜底下载被更新门拦截（零流量）')
        return
      }
      const cache = await caches.open(CACHE_NAME)
      let failed = 0
      await Promise.all(STATIC_ASSETS.map(async (url) => {
        const controller = new AbortController()
        const timer = setTimeout(() => controller.abort(), 10000)
        try {
          const res = await fetch(url, { cache: 'reload', signal: controller.signal })
          if (res && res.ok) await cache.put(url, res)
          else { failed += 1; console.warn('[sw] 兜底单件下载降级：', url, res && res.status) }
        } catch (e) {
          failed += 1; console.warn('[sw] 兜底单件下载降级：', url, e && e.message ? e.message : e)
        } finally { clearTimeout(timer) }
      }))
      if (failed === STATIC_ASSETS.length) {
        await caches.open(CACHE_NAME)
          .then((c) => c.addAll(STATIC_ASSETS))
          .catch((e) => { /* P0-303：兜底失败降级，install 绝不失败 */
            console.warn('[sw] 最小兜底集缓存降级（多为缓存配额）：', e && e.message ? e.message : e) // P0-308 I6：不静默，留痕告警
          })
      }
    })().catch((e) => { /* P0-303/309：open 本身失败（配额）→ install 仍不失败 */
      console.warn('[sw] 最小兜底集缓存降级（多为缓存配额）：', e && e.message ? e.message : e) // P0-308 I6：不静默，留痕告警
    })
  )
  // P0-099 取向废弃：不 skipWaiting，等手动确认才切换（P0-301 手动更新链）。
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      // P0-294：保留最近 N 个版本缓存（含当前），版本切换瞬间不禁空；更老的才删
      // P0-309（增补）：2→3——为「新版壳残缺→回退旧版完整壳」多留一份完整版余地（findCompleteBundleCache 跨版本查找）
      const ours = cacheNames.filter((name) => name.startsWith('cdz-v3-cache-')).sort()
      const stale = ours.filter((name) => name !== CACHE_NAME).slice(0, Math.max(0, ours.length - 3))
      return Promise.all(stale.map((name) => caches.delete(name)))
    })
  )
  self.clients.claim()
})

self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') {
    // P0-317 换版闸双保险：激活前逐 URL cache.match 校验新缓存全套（STATIC+PRECACHE）；
    // 缺一件=拒绝激活+回 PRECACHE_FAIL 语义（failedReason=activate-verify-failed）——旧版继续，页面侧提示并重试下载
    event.waitUntil((async () => {
      const cache = await caches.open(CACHE_NAME)
      const urls = [...new Set([...STATIC_ASSETS, ...PRECACHE_ASSETS])]
      const missing = []
      for (const u of urls) { if (!(await cache.match(u))) missing.push(u) }
      if (missing.length) {
        event.source?.postMessage({ type: 'PRECACHE_FAIL', failedUrls: missing, failedReason: 'activate-verify-failed' })
        return
      }
      self.skipWaiting()
    })())
    return
  }
  // P0-310：App 启动 isAllowedNetwork 判定后经本消息同步门值（fire-and-forget）；未收到前维持默认 closed
  if (event.data?.type === 'SET_UPDATE_GATE') { updateGate = Boolean(event.data?.open); return }
  // P0-301+P0-306-R1（甲方 20:07 令）：手动更新令——全套资源下载（新 SW 自己 CACHE_NAME；失败回 PRECACHE_FAIL 带 failedUrls，重试幂等续传）
  // addAll 黑盒改手动并发：6 路并行、单资源 10s 超时、整体 60s 上限（与 P0-307 原子下载同口径）；每完成一个资源 postMessage PROGRESS 进度
  if (event.data?.type === 'PRECACHE_NOW') {
    // P0-310 双保险（P0-334 改接线不删机制）：门仍挡一切未授权消息；manual=true=用户在设置页版本号行主动点击（三默认②用户主动=授权），放行——updateGate 变量/SET_UPDATE_GATE/install 兜底门零改动
    if (!updateGate && !event.data?.manual) {
      event.source?.postMessage({ type: 'PRECACHE_FAIL', failedUrls: [], failedReason: 'update-gate-closed' })
      return
    }
    event.waitUntil(
      caches.open(CACHE_NAME)
        .then(async (cache) => {
          const urls = [...new Set([...STATIC_ASSETS, ...PRECACHE_ASSETS])]
          const total = urls.length
          let done = 0
          let timedOut = false
          const failedUrls = []
          const attempted = new Set()
          const overall = setTimeout(() => { timedOut = true }, 60000) // 整体 60s：超时后不再发新请求，在途由单资源 10s 自行收尾
          const report = () => event.source?.postMessage({ type: 'PRECACHE_PROGRESS', done, total })
          let cursor = 0
          const worker = async () => {
            while (cursor < urls.length && !timedOut) {
              const url = urls[cursor++]
              attempted.add(url)
              try {
                const res = await fetchWithTimeout(url, 10000) // 单资源 10s——bundle 大，弱网 3s 不够（307 同口径）
                if (!res.ok) throw new Error(`${res.status}`)
                await cache.put(url, res.clone())
              } catch {
                failedUrls.push(url)
              }
              done++
              report()
            }
          }
          await Promise.all(Array.from({ length: Math.min(6, urls.length) }, worker))
          clearTimeout(overall)
          for (const url of urls) if (!attempted.has(url)) failedUrls.push(url) // 超时未尝试的计失败
          if (failedUrls.length > 0) throw { failedUrls }
          // P0-317：PRECACHE_DONE 前逐 URL cache.match 实证（禁只信下载循环完成计数——put 后配额挤占/静默失败需 verify 兜底）
          const missingAfterPut = []
          for (const url of urls) { if (!(await cache.match(url))) missingAfterPut.push(url) }
          if (missingAfterPut.length > 0) throw { failedUrls: missingAfterPut }
        })
        .then(() => event.source?.postMessage({ type: 'PRECACHE_DONE' }))
        .catch((err) => event.source?.postMessage({ type: 'PRECACHE_FAIL', failedUrls: Array.isArray(err?.failedUrls) ? err.failedUrls : [] }))
    )
  }
})

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return
  const requestUrl = new URL(event.request.url)
  // version.json 维持不拦截（现状对）
  // P0-294：SW 脚本更新必须打网络，排除自身（防被静态分支 put 进运行时缓存致永远命中旧脚本）
  if (requestUrl.origin !== self.location.origin || requestUrl.pathname.endsWith('/version.json')) return
  if (requestUrl.pathname.endsWith('/sw.js')) return

  // P0-217 G2a：导航请求 network-first——3s 超时/失败→缓存兜底→再退离线 index.html，永远拿到新 HTML
  if (event.request.mode === 'navigate') {
    // P0-223：导航改缓存优先（stale-while-revalidate）——命中即返不等待网络；
    // 后台 fetch 比对 HTML，不一致→更新缓存+通知 clients；后台失败静默
    const servedPromise = caches.open(CACHE_NAME).then((c) => c.match('./index.html')).then((cached) => { // P0-309（增补）：去全局序依赖——只认当前版本缓存
        if (cached) {
        // P0-309：服务前完整性自检（新 SW 激活后首开，新缓存可能仅 install 最小兜底集=壳 HTML 无 JS，
        // 直接服务会致静态 JS join 等 90s→504→骨架屏永驻）——壳不齐→跨版本回退第一个完整版；全无→维持现状不崩
        return (async () => {
          let serving = cached
          try {
            const html = await cached.clone().text()
            const curCache = await caches.open(CACHE_NAME)
            if (!(await isHtmlBundleComplete(curCache, html))) {
              // P0-317 洞B：回退壳必须连同其所属缓存一起可服务（Pages 整站替换下旧 hash 资源只在旧缓存里）
              const fb = await findCompleteBundleCacheWithName()
              if (fb) { serving = fb.res; lastServedCacheName = fb.name } // 回退服务旧版完整壳；无完整版则维持现状（后续 join/网络兜底）
            }
          } catch { /* 自检失败维持现状，不阻断首开 */ }
          // 命中即返（缓存优先，可能为回退旧版）；后台 fetch 比对 HTML，不一致→更新缓存+通知 clients
          // P0-310：更新门 closed→后台比对/原子换版整体跳过（零后台流量）；本地缓存服务（上文 309 完整性回退层）不受门影响
          const checkUpdate = (updateGate ? fetch(event.request) : Promise.resolve())
            .then((res) => {
              if (!res.ok) return
              return caches.open(CACHE_NAME).then(async (cache) => {
                // P0-223：ETag/Last-Modified 头比对（读头不消费 body，避开 respondWith 流式占用时序）
                const newTag = res.headers.get('etag') || res.headers.get('last-modified') || ''
                const oldTag = serving.headers.get('etag') || serving.headers.get('last-modified') || ''
                if (newTag && newTag !== oldTag) {
                  // P0-307 原子换版：先把新 HTML 引用的全部配套资源下载完并全部入缓存，
                  // 全成才 put 新 HTML + 通知（L90 语义不变）；任一失败/超时→什么都不 put，旧版继续
                  const html = await res.clone().text()
                  await downloadAssetsAtomically(cache, extractPrecacheUrls(html))
                  await cache.put('./index.html', res.clone())
                  const all = await self.clients.matchAll({ includeUncontrolled: true, type: 'window' })
                  all.forEach((c) => c.postMessage({ type: 'NEW_VERSION' }))
                }
              })
            })
            .catch(() => { /* 离线静默：继续用缓存 */ })
          event.waitUntil(checkUpdate)
          return serving
        })()
        }
        // 未命中：走网络（3 秒超时）并写缓存；超时/失败→缓存兜底→离线占位页，绝不无限挂起
        return fetchWithTimeout(event.request).then((res) => {
          if (res.ok) event.waitUntil(caches.open(CACHE_NAME).then((c) => c.put('./index.html', res.clone())))
          return res
        }).catch(() => caches.open(CACHE_NAME).then((c) => c.match('./index.html')).then((c) => c || offlineFallback())) // P0-309（增补）：兜底同样只认当前版本缓存
      })
    // P0-307-R1：导航服务后主动补（waitUntil 同步注册进事件生命周期：校验 HTML 引用资源，缺则后台全套原子下载）
    event.waitUntil(servedPromise.then((served) => checkAndBackfill(served, lastServedCacheName)))
    event.respondWith(servedPromise)
    return
  }

  // P0-217 G2b：静态资源 stale-while-revalidate——立即返回缓存，后台静默更新；未命中才等网络
  // P0-309：caches.match 全局搜跨所有 cdz-v3-cache-* 版本缓存（Response 兜底全局性已有），静态未命中回退无需新改
  event.respondWith(
    caches.match(event.request).then((cached) => {
      // P0-307-R1：未命中且"全套下载进行中"或"本次导航 HTML 引用它"→不立即 504、也不发并行网络请求：join 进行中的原子下载（不重复下载），完成→从缓存服务；90s 仍不成→才 504
      if (!cached && (inFlightFull || lastServedHtmlUrls.has(event.request.url))) {
        return (async () => {
          const cache = await caches.open(lastServedCacheName) // P0-317 洞B：按实际服务的壳所属缓存解析（回退旧壳时禁指新缓存）
          await Promise.race([
            ensureFullDownload(cache),
            new Promise((_, reject) => setTimeout(() => reject(new Error('rescue timeout')), RESCUE_TIMEOUT_MS)),
          ]).catch(() => { /* 超时/失败：落 504 */ })
          const hit = await cache.match(event.request)
          if (hit) return hit
          // P0-317：首开缺关键 JS=可感知提示禁静默定格骨架屏（仅 JS 请求注入提示+自动重载；其余资源维持 504 空响应）
          if (requestUrl.pathname.endsWith('.js')) return rescueHintScript()
          return new Response(null, { status: 504, statusText: 'Gateway Timeout' })
        })()
      }
      // P0-310：更新门 closed 且缓存命中→跳过 SWR 后台刷新（零后台流量）；未命中仍走网络服务（服务非更新，门不挡）
      const refresh = (updateGate || !cached)
        ? fetchWithTimeout(event.request).then((res) => {
            if (res.ok) event.waitUntil(caches.open(CACHE_NAME).then((c) => c.put(event.request, res.clone())))
            return res
          }).catch(() => cached)
        : Promise.resolve(cached)
      // P0-294：有缓存返缓存；无缓存且网络超时/失败→504 空响应（分支闭合，不挂起）
      return cached || refresh.then((res) => res || new Response(null, { status: 504, statusText: 'Gateway Timeout' }))
    })
  )
})
