(function (root) {
    'use strict';
    // Session lifecycle only. Income settlement is not inferred from online rates.
    let options = null, storageKey = null, active = false, ready = false; const prior = root.GeminiUI.handle;
    function read() { if (!storageKey) return {}; try { return JSON.parse(localStorage.getItem(storageKey)) || {}; } catch { return {}; } }
    function write(value) { try { localStorage.setItem(storageKey, JSON.stringify(value)); return true; } catch { return false; } }
    function leave() { if (!options?.context().s.open) return; const record = read(); if (!record.leftAt && !record.pending) { record.leftAt = Date.now(); write(record); } }
    function check(reloading = false) { if (!options || active || !options.context().s.open) return; const ctx = options.context(); if (ctx.M.modules.current(ctx.s) || ctx.s.business || root.GeminiUI?.hasOverlay?.()) return; const record = read(); if (!record.pending && record.leftAt) { const elapsed = Math.max(0, Date.now() - record.leftAt); if (reloading || elapsed < 1000) { record.leftAt = null; write(record); return; } record.pending = { id: String(record.leftAt) + ':' + Date.now(), leftAt: record.leftAt, returnedAt: Date.now(), seconds: Math.floor(elapsed / 1000) }; record.leftAt = null; if (!write(record)) return; } if (record.pending) { active = true; options.show(); } }
    function acknowledge() { const record = read(); if (record.pending) { record.handledId = record.pending.id; record.pending = null; record.leftAt = null; write(record); } active = false; }
    function time(seconds) { seconds = Math.max(0, Math.floor(seconds || 0)); return seconds >= 3600 ? `${Math.floor(seconds / 3600)}时${Math.floor(seconds % 3600 / 60)}分` : `${Math.floor(seconds / 60)}分${seconds % 60}秒`; }
    function reloading() { const kind = root.navigation?.activation?.navigationType; if (kind) return kind === 'reload'; const navigation = performance.getEntriesByType('navigation')[0]; return navigation ? navigation.type === 'reload' : performance.navigation?.type === 1; }
    function start(value) { if (options) return; options = value; storageKey = value.key + '.offline-return'; if (!value.context().s.open) write({}); window.addEventListener('pagehide', leave); window.addEventListener('pageshow', event => { ready = true; check(!event.persisted && reloading()); }); document.addEventListener('visibilitychange', () => { if (document.hidden) leave(); else if (ready) check(); }); if (document.readyState === 'complete') { ready = true; check(reloading()); } }
    root.GeminiUI.handle = (a, v, ctx) => { const handled = prior(a, v, ctx); if (handled && a === 'kit-close' && active) acknowledge(); return handled; };
    root.OfflineReturn = { start, view: () => read().pending || null, time };
})(globalThis);
