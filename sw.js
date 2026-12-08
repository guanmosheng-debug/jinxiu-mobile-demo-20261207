'use strict';
const BUILD = '20261208-r63b';
const PREFIX = 'jinxiu-pwa-';
const CORE_NAME = PREFIX + BUILD + '-core';
const VISITED_NAME = PREFIX + BUILD + '-visited';
const ROOT = new URL('./', self.registration.scope);
const INDEX = new URL('index.html', ROOT).href;
const CORE = ["index.html","manifest.webmanifest","pwa/icon-192.png","pwa/icon-512.png","style.css?v=20261208-r63b","modules.css?v=20261208-r63b","shop-ui.css?v=20261208-r63b","screens.css?v=20261208-r63b","shared-ui.css?v=20261208-r63b","gemini-ui.css?v=20261208-r63b","confirmed-ui.css?v=20261208-r63b","profile-ui.css?v=20261208-r63b","market-map.css?v=20261208-r63b","opening-drama.css?v=20261208-r63b","partner-art.css?v=20261208-r63b","story-flow.css?v=20261208-r63b","dialogue-layout.css?v=20261208-r63b","guide-spotlight.css?v=20261208-r63b","income-banner.css?v=20261208-r63b","partner-ui.css?v=20261208-r63b","stage-ui.css?v=20261208-r63b","negotiate-ui.css?v=20261208-r63b","visual-r21.css?v=20261208-r63b","feedback-r22.css?v=20261208-r63b","wardrobe-parts.css?v=20261208-r63b","demo-feedback.css?v=20261208-r63b","acceptance.css?v=20261208-r63b","ui-icons-r37.css?v=20261208-r63b","ui-polish-r40.css?v=20261208-r63b","pitch-polish-r46.css?v=20261208-r63b","mainline-guide.css?v=20261208-r63b","cooking-anim-r59.css?v=20261208-r63b","customer-motion-r62.css?v=20261208-r63b","mobile-share.css?v=20261208-r63b","mobile-share.js?v=20261208-r63b","mobile-resources.js?v=20261208-r63b","pwa-client.js?v=20261208-r63b","source.js?v=20261208-r63b","module-data.js?v=20261208-r63b","domains.js?v=20261208-r63b","demo-pacing.js?v=20261208-r63b","business-data.js?v=20261208-r63b","customer-motion-r62.js?v=20261208-r63b","model.js?v=20261208-r63b","modules.js?v=20261208-r63b","wardrobe-data.js?v=20261208-r63b","partner-art.js?v=20261208-r63b","screens.js?v=20261208-r63b","gm.js?v=20261208-r63b","module-ui.js?v=20261208-r63b","stall-data.js?v=20261208-r63b","shared-ui.js?v=20261208-r63b","shop-ui.js?v=20261208-r63b","assets/gemini-ui-20261112/ui-assets-bundle.js?v=20261208-r63b","gemini-ui.js?v=20261208-r63b","confirmed-ui.js?v=20261208-r63b","profile-assets.js?v=20261208-r63b","profile-ui.js?v=20261208-r63b","market-map-data.js?v=20261208-r63b","market-map.js?v=20261208-r63b","opening-drama.js?v=20261208-r63b","offline-return.js?v=20261208-r63b","story-flow-data.js?v=20261208-r63b","demo-feedback-data.js?v=20261208-r63b","story-flow.js?v=20261208-r63b","dialogue-layout.js?v=20261208-r63b","guide-spotlight.js?v=20261208-r63b","income-banner.js?v=20261208-r63b","partner-ui.js?v=20261208-r63b","stage-ui.js?v=20261208-r63b","negotiate-ui.js?v=20261208-r63b","wardrobe-parts.js?v=20261208-r63b","gm-panel.css?v=20261208-r63b","gm-panel.js?v=20261208-r63b","zhuixu-motion-data.js?v=20261208-r63b","demo-feedback.js?v=20261208-r63b","pitch-audio.js?v=20261208-r63b","pitch-polish-r46.js?v=20261208-r63b","cooking-anim-r59.js?v=20261208-r63b","acceptance.js?v=20261208-r63b","xslg-guide-motion.js?v=20261208-r63b","mainline-guide.js?v=20261208-r63b","app.js?v=20261208-r63b","assets/fonts/a98111bf-8e95-40ee-b7fa-4c038b4d668e.woff2?v=20261208-r63b","assets/fonts/aefa819f-19b9-42ff-babc-39a81c3e82a5.woff2?v=20261208-r63b"];
function navigationCopy(response) {
 if (!response?.redirected) return response;
 const headers = new Headers(response.headers);
 headers.delete('content-encoding'); headers.delete('content-length');
 return new Response(response.body, {status:response.status,statusText:response.statusText,headers});
}
const scopeURL = value => { const u = new URL(value, ROOT); return u.origin === ROOT.origin && u.pathname.startsWith(ROOT.pathname) ? u : null; };
async function remember(request, response) {
 if (response?.ok && response.status === 200 && response.type !== 'opaque') {
  try { const c = await caches.open(VISITED_NAME); await c.put(request, response.clone()); } catch {}
 }
 return response;
}
self.addEventListener('install', event => event.waitUntil((async () => {
 const cache = await caches.open(CORE_NAME); let cursor = 0;
 await Promise.all([0,1,2,3].map(async () => {
  while (cursor < CORE.length) {
   const request = new Request(new URL(CORE[cursor++], ROOT), {cache:'force-cache'});
   const response = await fetch(request);
   if (!response.ok) throw Error('Bootstrap unavailable: ' + request.url);
   await cache.put(request, navigationCopy(response));
  }
 }));
 // An update waits until old tabs close, preserving an active game session.
})()));
self.addEventListener('activate', event => event.waitUntil((async () => {
 for (const key of await caches.keys()) if (key.startsWith(PREFIX) && ![CORE_NAME,VISITED_NAME].includes(key)) await caches.delete(key);
 await self.clients.claim();
})()));
self.addEventListener('fetch', event => {
 const request = event.request, url = scopeURL(request.url);
 if (!url || request.method !== 'GET' || request.headers.has('range')) return;
 if (request.mode === 'navigate') {
  event.respondWith((async () => {
   try { const response = await fetch(request); if (response.ok) { const cache = await caches.open(CORE_NAME); await cache.put(INDEX, navigationCopy(response.clone())); } return navigationCopy(response); }
   catch { return navigationCopy(await (await caches.open(CORE_NAME)).match(INDEX)) || Response.error(); }
  })()); return;
 }
 // Media is streamed with native Range requests. Never store partial responses.
 if (!/\.(js|css|json|webp|png|jpg|jpeg|svg|woff2)$/.test(url.pathname)) return;
 let cacheWrite;
 const responsePromise = (async () => {
  const core = await caches.open(CORE_NAME), visited = await caches.open(VISITED_NAME);
  const cached = await core.match(request) || await visited.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  cacheWrite = remember(request, response);
  return response;
 })();
 event.respondWith(responsePromise);
 event.waitUntil(responsePromise.then(() => cacheWrite).catch(() => {}));
});
self.addEventListener('message', event => {
 if (event.data?.type !== 'CACHE_VISITED') return;
 event.waitUntil((async () => {
  let cursor = 0; const urls = event.data.urls || [];
  await Promise.all([0,1].map(async () => {
   while (cursor < urls.length) {
    const url = scopeURL(urls[cursor++]);
    if (!url || !/\.(js|css|json|webp|png|jpg|woff2)$/.test(url.pathname)) continue;
    try {
     if (await caches.match(url.href)) continue;
     const request = new Request(url, {cache:'force-cache'});
     await remember(request, await fetch(request));
    } catch {}
   }
  }));
 })());
});
