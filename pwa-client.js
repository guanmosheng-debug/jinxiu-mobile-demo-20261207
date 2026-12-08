(function () {
 'use strict';
 if (!('serviceWorker' in navigator) || !window.isSecureContext) return;
 const ROOT = new URL('./', document.currentScript.src);
 const nextAssets = ["assets/wardrobe-r38/layers/3001_Face_f_10.webp","assets/wardrobe-r38/layers/3001_Hair_b_115.webp","assets/wardrobe-r38/layers/3001_Hair_f_205.webp","assets/wardrobe-r38/layers/3001_Jack_f_87.webp","assets/wardrobe-r38/layers/3001_Shoes_f_63.webp","assets/wardrobe-r38/layers/3001_Skirt_f_85.webp","assets/wardrobe-r38/layers/baremold_0.webp","assets/wardrobe-r38/thumbs/bottom_3001.jpg","assets/wardrobe-r38/thumbs/bottom_4001.jpg","assets/wardrobe-r38/thumbs/dress_5001.jpg","assets/wardrobe-r38/thumbs/dress_6001.jpg","assets/wardrobe-r38/thumbs/hair_3001.jpg","assets/wardrobe-r38/thumbs/hair_4001.jpg","assets/wardrobe-r38/thumbs/hair_5001.jpg","assets/wardrobe-r38/thumbs/hair_6001.jpg","assets/wardrobe-r38/thumbs/makeup_3001.jpg","assets/wardrobe-r38/thumbs/makeup_4001.jpg","assets/wardrobe-r38/thumbs/makeup_5001.jpg","assets/wardrobe-r38/thumbs/makeup_6001.jpg","assets/wardrobe-r38/thumbs/shoes_3001.jpg","assets/wardrobe-r38/thumbs/shoes_4001.jpg","assets/wardrobe-r38/thumbs/shoes_5001.jpg","assets/wardrobe-r38/thumbs/shoes_6001.jpg","assets/wardrobe-r38/thumbs/suit_3001.jpg","assets/wardrobe-r38/thumbs/suit_4001.jpg","assets/wardrobe-r38/thumbs/suit_5001.jpg","assets/wardrobe-r38/thumbs/suit_6001.jpg","assets/wardrobe-r38/thumbs/top_3001.jpg","assets/wardrobe-r38/thumbs/top_4001.jpg"];
 let queued = false;
 function prefetchNext() {
  if (queued || navigator.connection?.saveData || /(^|-)2g$/.test(navigator.connection?.effectiveType || '')) return;
  queued = true;
  const run = async () => {
   let cursor = 0;
   await Promise.all([0,1].map(async () => {
    while (cursor < nextAssets.length) {
     const asset = nextAssets[cursor++];
     try { const r = await fetch(new URL(asset, ROOT), {cache:'force-cache',priority:'low'}); if (r.ok) await r.arrayBuffer(); } catch {}
    }
   }));
  };
  setTimeout(() => ('requestIdleCallback' in window ? requestIdleCallback(run, {timeout:3000}) : run()), 1500);
 }
 async function start() {
  try {
   const registration = await navigator.serviceWorker.register(new URL('sw.js', ROOT), {scope:ROOT.pathname,updateViaCache:'none'});
   await navigator.serviceWorker.ready;
   const cacheSeen = () => {
    const urls = performance.getEntriesByType('resource').map(r => r.name).filter(u => {
     const url = new URL(u);
     return url.origin === ROOT.origin && url.pathname.startsWith(ROOT.pathname) && /\.(webp|png|jpg|woff2|css|js|json)$/.test(url.pathname);
    });
    navigator.serviceWorker.controller?.postMessage({type:'CACHE_VISITED',urls:[...new Set(urls)]});
   };
   cacheSeen();
   navigator.serviceWorker.addEventListener('controllerchange', cacheSeen);
   registration.update().catch(() => {});
   // Loading the next outfit begins only after the player plays or skips the opening.
   document.addEventListener('playing', prefetchNext, {capture:true,once:true});
   document.addEventListener('pointerup', () => {
    if (document.querySelector('#stage')?.classList.contains('contract')) prefetchNext();
   });
  } catch (error) {
   // Cache unavailability never prevents online play.
   console.info('Browser cache unavailable:', error.name);
  }
 }
 if (document.readyState === 'complete') start(); else window.addEventListener('load', start, {once:true});
})();
