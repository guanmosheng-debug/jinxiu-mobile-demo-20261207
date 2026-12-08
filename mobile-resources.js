(function () {
 'use strict';
 const records = new Map();
 let stage, cover, current = [], frame = 0;
 const canonical = value => { const u = new URL(value, document.baseURI); u.searchParams.delete('asset_retry'); return u.href; };
 function paint() {
  if (!cover) return;
  const pending = current.filter(r => r.status !== 'ready'), failed = pending.some(r => r.status === 'failed');
  cover.hidden = !pending.length;
  stage?.toggleAttribute('data-resources-pending', !!pending.length);
  if (!pending.length) return;
  cover.querySelector('p').textContent = failed ? '部分图片未加载成功，请重试' : `正在加载画面 ${current.length - pending.length}/${current.length}`;
  cover.querySelector('button').hidden = !failed;
 }
 function apply(record) {
  if (!stage) return;
  for (const el of stage.querySelectorAll('img,svg image')) {
   const attr = el.localName === 'img' ? 'src' : 'href', value = el.getAttribute(attr);
   if (value && canonical(value) === record.key && value !== record.url) el.setAttribute(attr, record.url);
  }
  // Background images have no DOM load/error event. Restore failed backgrounds
  // from the same successfully retried URL as regular images.
  for (const binding of record.backgrounds || []) {
   if (binding.el.isConnected) binding.el.style.backgroundImage = binding.css.replace(binding.source, record.url);
  }
 }
 function start(record) {
  record.status = 'loading'; record.attempt = 0;
  const attempt = () => {
   const image = new Image(), url = new URL(record.key);
   if (record.attempt) url.searchParams.set('asset_retry', `${Date.now()}-${record.attempt}`);
   record.url = url.href;
   let settled = false;
   const finish = success => {
    if (settled) return; settled = true; clearTimeout(timer);
    image.onload = image.onerror = null;
    if (success) { record.status = 'ready'; apply(record); paint(); return; }
    image.src = '';
    if (++record.attempt < 3) setTimeout(attempt, 600 * record.attempt);
    else { record.status = 'failed'; paint(); }
   };
   const timer = setTimeout(() => finish(false), 12000);
   image.onload = () => finish(image.naturalWidth > 0);
   image.onerror = () => finish(false);
   image.fetchPriority = 'high'; image.src = record.url;
  };
  attempt();
 }
 function ensure(value) {
  if (!value || /^(data:|blob:|#)/.test(value)) return null;
  const key = canonical(value);
  if (new URL(key).origin !== location.origin) return null;
  let record = records.get(key);
  if (!record) { record = { key, backgrounds: [] }; records.set(key, record); start(record); }
  return record;
 }
 function scan() {
  frame = 0; const wanted = new Set();
  for (const el of stage.querySelectorAll('img,svg image')) {
   // Locked shops outside the close-up may load lazily; they must not hold up
   // the playable scene. The main shop, outfit layers and controls are required.
   if (el.closest('.market-locked,.market-tree')) continue;
   const record = ensure(el.getAttribute(el.localName === 'img' ? 'src' : 'href'));
   if (record) { wanted.add(record); if (record.status === 'ready') apply(record); }
  }
  for (const el of stage.querySelectorAll('.market-board,.market-road,.market-road-junction,.r38-wardrobe')) {
   const css = getComputedStyle(el).backgroundImage;
   for (const match of css.matchAll(/url\(["']?([^"')]+)["']?\)/g)) {
    const record = ensure(match[1]);
    if (record) {
     record.backgrounds = record.backgrounds.filter(b => b.el.isConnected && b.el !== el);
     record.backgrounds.push({el, css, source: match[1]}); wanted.add(record);
     if (record.status === 'ready') apply(record);
    }
   }
  }
  current = [...wanted]; paint();
 }
 function schedule() { if (!frame) frame = requestAnimationFrame(scan); }
 function mount() {
  stage = document.querySelector('#stage'); if (!stage) return;
  cover = document.createElement('section'); cover.className = 'mobile-resource-cover'; cover.hidden = true;
  cover.setAttribute('role', 'status'); cover.setAttribute('aria-live', 'polite');
  cover.innerHTML = '<div><p></p><button type="button" hidden>重新加载图片</button></div>';
  document.querySelector('#viewport').appendChild(cover);
  cover.querySelector('button').onclick = () => { for (const r of current) if (r.status === 'failed') start(r); paint(); };
  new MutationObserver(schedule).observe(stage, {childList:true, subtree:true});
  // Retry images that fail after a render scan, including optional map art.
  stage.addEventListener('error', event => {
   const el = event.target; if (el.localName !== 'img') return;
   const record = ensure(el.getAttribute('src'));
   if (record?.status === 'ready' && el.getAttribute('src') !== record.url) apply(record);
  }, true);
  window.addEventListener('online', () => { for (const r of current) if (r.status === 'failed') start(r); paint(); });
  scan();
 }
 window.MobileResources = { snapshot: () => current.map(r => ({url:r.key,status:r.status,attempt:r.attempt})) };
 if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount, {once:true}); else mount();
})();
