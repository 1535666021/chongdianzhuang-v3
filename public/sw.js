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

// P0-294：离线兜底页（内联 HTML，零网络依赖）
function offlineFallback() {
  return new Response('<!doctype html><html lang="zh-CN"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"><title>充电桩订单助手</title></head><body style="margin:0;display:flex;flex-direction:column;align-items:center;justify-content:center;height:100vh;background:#f9fafb;font-family:system-ui,sans-serif;"><p style="color:#1f2937;font-weight:700;">充电桩订单助手</p><p style="color:#6b7280;font-size:13px;">当前网络不可用，请稍后重试</p></body></html>', { headers: { 'Content-Type': 'text/html; charset=utf-8' } })
}

self.addEventListener('install', (event) => {
  // P0-301（甲方12-21 17:03令）：install 禁自动预下载——脚本比对可过，但绝不拉资源；
  // 全套资源只在手动更新流程内由页面发 PRECACHE_NOW 令才 addAll（中途失败重试幂等续传）。
  // P0-099 取向废弃：不 skipWaiting，等手动确认才切换（P0-301 手动更新链）。
  event.waitUntil(Promise.resolve())
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      // P0-294：保留最近 2 个版本缓存（含当前），版本切换瞬间不禁空；更老的才删
      const ours = cacheNames.filter((name) => name.startsWith('cdz-v3-cache-')).sort()
      const stale = ours.filter((name) => name !== CACHE_NAME).slice(0, Math.max(0, ours.length - 2))
      return Promise.all(stale.map((name) => caches.delete(name)))
    })
  )
  self.clients.claim()
})

self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') { self.skipWaiting(); return }
  // P0-301：手动更新令——全套资源下载（新 SW 自己 CACHE_NAME；失败回 PRECACHE_FAIL，重试幂等续传）
  if (event.data?.type === 'PRECACHE_NOW') {
    event.waitUntil(
      caches.open(CACHE_NAME)
        .then((c) => c.addAll([...new Set([...STATIC_ASSETS, ...PRECACHE_ASSETS])]))
        .then(() => event.source?.postMessage({ type: 'PRECACHE_DONE' }))
        .catch(() => event.source?.postMessage({ type: 'PRECACHE_FAIL' }))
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
    event.respondWith(
      caches.match('./index.html').then((cached) => {
        if (cached) {
          // 命中即返（缓存优先）；后台 fetch 比对 HTML，不一致→更新缓存+通知 clients
          const checkUpdate = fetch(event.request)
            .then((res) => {
              if (!res.ok) return
              return caches.open(CACHE_NAME).then(async (cache) => {
                // P0-223：ETag/Last-Modified 头比对（读头不消费 body，避开 respondWith 流式占用时序）
                const newTag = res.headers.get('etag') || res.headers.get('last-modified') || ''
                const oldTag = cached.headers.get('etag') || cached.headers.get('last-modified') || ''
                if (newTag && newTag !== oldTag) {
                  await cache.put('./index.html', res.clone())
                  const all = await self.clients.matchAll({ includeUncontrolled: true, type: 'window' })
                  all.forEach((c) => c.postMessage({ type: 'NEW_VERSION' }))
                }
              })
            })
            .catch(() => { /* 离线静默：继续用缓存 */ })
          event.waitUntil(checkUpdate)
          return cached
        }
        // 未命中：走网络（3 秒超时）并写缓存；超时/失败→缓存兜底→离线占位页，绝不无限挂起
        return fetchWithTimeout(event.request).then((res) => {
          if (res.ok) event.waitUntil(caches.open(CACHE_NAME).then((c) => c.put('./index.html', res.clone())))
          return res
        }).catch(() => caches.match('./index.html').then((c) => c || offlineFallback()))
      })
    )
    return
  }

  // P0-217 G2b：静态资源 stale-while-revalidate——立即返回缓存，后台静默更新；未命中才等网络
  event.respondWith(
    caches.match(event.request).then((cached) => {
      const refresh = fetchWithTimeout(event.request).then((res) => {
        if (res.ok) event.waitUntil(caches.open(CACHE_NAME).then((c) => c.put(event.request, res.clone())))
        return res
      }).catch(() => cached)
      // P0-294：有缓存返缓存；无缓存且网络超时/失败→504 空响应（分支闭合，不挂起）
      return cached || refresh.then((res) => res || new Response(null, { status: 504, statusText: 'Gateway Timeout' }))
    })
  )
})
