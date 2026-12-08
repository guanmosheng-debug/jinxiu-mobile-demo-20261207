(function (root) {
    'use strict';
    const U = root.GeminiUI, previous = { market: U.market, navigation: U.navigation, handle: U.handle }, D = root.MARKET_MAP_DATA;
    // The reference close-up is 1.02 on a 450px map; this stage uses 750 units.
    const closeScale = 1.02 * 750 / 450, view = { scale: closeScale, mode: 'shop', x: 0, y: 0, focused: false }, scenery = [{ x: 240, y: -70 }, { x: 1270, y: 1620 }];
    let stage = null, observer = null, resizeObserver = null, activeCamera = null;
    const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const source = (shop, s) => shop.id === 'food_stall' && s.renovated ? shop.after : shop.before;
    function render(ctx) {
        const { s } = ctx;
        const shops = D.shops.map(shop => {
            const main = shop.id === 'food_stall', label = main ? (s.open ? '美食摊 · 点击进店' : s.delay ? '美食摊 · 改造中' : s.renovated ? '美食摊 · 点击开业' : '美食摊 · 待翻新') : shop.name + ' · 尚未开放';
            return `<button class="market-sprite ${main ? 'market-primary' : 'market-locked'}" data-market-id="${shop.id}" data-market-state="${main && s.renovated ? 'after' : 'before'}" data-action="${main ? 'map-store' : 'kit-open'}" data-value="${main ? '' : 'locked'}" aria-label="${label}" style="--anchor-x:${shop.anchor[0] * 100}%;--anchor-y:${shop.anchor[1] * 100}%;"><img src="${source(shop, s)}" alt="${shop.name}" loading="${main ? 'eager' : 'lazy'}" fetchpriority="${main ? 'high' : 'low'}" draggable="false"></button>`;
        }).join('');
        const plots = D.shops.map(shop => `<div class="market-plot" data-market-plot="${shop.id}" style="grid-column:${shop.col};grid-row:${shop.row}"><div class="market-platform"></div></div>`).join('');
        return `<section class="market-shell" data-market-build="${D.version}" aria-label="城南坊市地图">
  <div class="market-camera" aria-label="拖动浏览坊市">
   <div class="market-world"><div class="market-water"></div><div class="market-garden north"></div><div class="market-garden south"></div>
    <div class="market-board">
     <div class="market-road horizontal" style="grid-column:1 / 7;grid-row:1 / 2"></div>
     <div class="market-road vertical" style="grid-column:1 / 2;grid-row:2 / 9"></div>
     <div class="market-road vertical" style="grid-column:6 / 7;grid-row:2 / 8"></div>
     <div class="market-road horizontal middle" style="grid-column:2 / 6;grid-row:4 / 5"></div>
     <div class="market-road vertical branch" style="grid-column:4 / 5;grid-row:5 / 8"></div>
     <div class="market-road horizontal" style="grid-column:2 / 7;grid-row:8 / 9"></div>
     ${plots}<div class="market-road-junction"></div>
    </div>${scenery.map((p, i) => `<i class="market-tree-point" data-market-tree="${i}" style="left:${p.x}px;top:${p.y}px"></i>`).join('')}
   </div><div class="market-sprites">${shops}${scenery.map((p, i) => `<div class="market-tree" data-market-tree-art="${i}"><img src="assets/market-map-v04/blossom.webp" alt="" draggable="false"></div>`).join('')}<span class="market-shop-title">美食摊 · ${s.open ? '点击进店' : s.delay ? '改造中' : s.renovated ? '点击开业' : '待翻新'}</span></div>
  </div>
  <header class="market-topbar"><button class="market-profile" data-action="module-open" data-value="identity" aria-label="女主个人主页"><span class="market-avatar">${ctx.appearance('market-portrait')}</span><span><b>${esc(s.name || '东家')}</b><small>身份${ctx.M.modules.init(s).identityLevel}级</small></span></button>${root.GameUI.wallet(s)}</header>
  <span class="market-name">城南坊市</span>
  <div class="market-camera-controls"><button data-action="market-camera" data-value="overview" aria-label="查看坊市全景">全景</button><button data-action="market-camera" data-value="shop" aria-label="定位美食摊">美食摊</button><button data-action="market-camera" data-value="zoom-in" aria-label="放大地图">＋</button><button data-action="market-camera" data-value="zoom-out" aria-label="缩小地图">－</button></div>
  ${s.delay && !s.open ? '<div class="market-build-progress">商铺改造中<div class="build-progress" role="progressbar" aria-label="商铺改造进度"><i data-build-progress></i></div></div>' : ''}
  ${s.open && (s.claimed.includes(1200) || ctx.M.modules.init(s).target.info) ? `<div class="market-feature-rail" aria-label="坊市功能入口"><button class="market-feature market-income ${ctx.M.modules.target(s)?.canRequestClaim ? 'claimable' : ''}" data-action="module-target-entry" aria-label="收入考核"><img src="assets/ui-unified-r37/market-income-target.webp" alt="" draggable="false"><b>收入考核</b><small data-market-target-status>${ctx.M.modules.target(s)?.canRequestClaim ? '可领奖' : ctx.M.modules.target(s) ? `${ctx.M.income(s)}/${ctx.M.modules.target(s).goal}每秒` : '接下考核'}</small></button></div>` : ''}
 </section>`;
    }
    function navigation(ctx) {
        const { s, M } = ctx; if (s.phase !== 'map' || !s.open || M.modules.current(s)) return previous.navigation(ctx);
        const nav = [['坊市', 'market-camera', 'overview', 'nav-market', false], ['京城', 'kit-open', 'locked', 'nav-street', false], ['工坊', 'module-open', 'workshop', 'nav-workshop', !M.modules.canResearch(s)], ['伙伴', 'screen-open', 'heroes', 'nav-partner', !M.modules.hero(s)], ['身份', 'module-open', 'identity', 'nav-identity', false], ['背包', 'kit-open', 'locked', 'nav-bag', false]];
        return `<nav class="market-navigation" aria-label="坊市导航">${nav.map(([label, a, v, asset, disabled]) => `<button data-action="${a}" data-value="${v}" aria-label="${label}" ${disabled ? 'disabled' : ''}><img src="assets/ui-unified-r37/${asset}.webp" alt="" draggable="false"><span>${label}</span></button>`).join('')}</nav>`;
    }
    function position(camera) {
        if (!camera?.isConnected) return;
        const world = camera.querySelector('.market-world'), rect = camera.getBoundingClientRect(), unit = rect.width / 750;
        if (!unit) return;
        world.style.transform = `translate(-50%,-50%) translate(${view.x}px,${view.y}px) scale(${view.scale}) rotateX(58deg) rotateZ(45deg)`;
        const positions = D.shops.map(shop => {
            const r = camera.querySelector(`[data-market-plot="${shop.id}"] .market-platform`).getBoundingClientRect();
            return { element: camera.querySelector(`[data-market-id="${shop.id}"]`), x: (r.left + r.width / 2 - rect.left) / unit, y: (r.top + r.height / 2 - rect.top) / unit, scale: view.scale * shop.scale };
        });
        scenery.forEach((p, i) => { const r = camera.querySelector(`[data-market-tree="${i}"]`).getBoundingClientRect(); positions.push({ element: camera.querySelector(`[data-market-tree-art="${i}"]`), x: (r.left - rect.left) / unit, y: (r.top - rect.top) / unit, scale: view.scale }); });
        positions.sort((a, b) => a.y - b.y).forEach((p, i) => { p.element.style.left = p.x + 'px'; p.element.style.top = p.y + 'px'; p.element.style.zIndex = i + 1; p.element.style.setProperty('--market-scale', p.scale); });
        const main = positions.find(p => p.element.dataset.marketId === 'food_stall'), title = camera.querySelector('.market-shop-title'), shopRect = main.element.getBoundingClientRect();
        title.style.left = main.x + 'px'; title.style.top = (shopRect.bottom - rect.top) / unit + 8 + 'px';
    }
    function focus(camera) {
        view.x = 0; view.y = 0; position(camera);
        if (view.mode === 'shop') {
            const r = camera.querySelector('[data-market-plot="food_stall"] .market-platform').getBoundingClientRect(), c = camera.getBoundingClientRect(), unit = c.width / 750;
            view.x = (c.left + c.width * .46 - r.left - r.width / 2) / unit;
            view.y = (c.top + c.height * .62 - r.top - r.height / 2) / unit;
            position(camera);
        }
        view.focused = true;
    }
    function mount() {
        const camera = stage.querySelector('.market-camera'); if (!camera) { activeCamera = null; return; }
        if (camera === activeCamera) return; activeCamera = camera;
        const board = camera.querySelector('.market-board'), branch = board.querySelector('.branch'), middle = board.querySelector('.middle'), junction = board.querySelector('.market-road-junction');
        Object.assign(junction.style, { left: branch.offsetLeft + 'px', top: middle.offsetTop + 'px', width: branch.offsetWidth + 'px', height: branch.offsetWidth + 'px' });
        if (!view.focused) focus(camera); else position(camera);
        let pointer = null;
        camera.addEventListener('pointerdown', e => { if (!e.isPrimary) return; pointer = { id: e.pointerId, x: e.clientX, y: e.clientY, viewX: view.x, viewY: view.y, dragged: false }; });
        camera.addEventListener('pointermove', e => {
            if (!pointer || pointer.id !== e.pointerId) return;
            const dx = e.clientX - pointer.x, dy = e.clientY - pointer.y;
            if (Math.hypot(dx, dy) > 6 && !pointer.dragged) { pointer.dragged = true; camera.setPointerCapture(e.pointerId); }
            if (pointer.dragged) { e.preventDefault(); const unit = camera.getBoundingClientRect().width / 750; view.x = Math.max(-1300, Math.min(1300, pointer.viewX + dx / unit)); view.y = Math.max(-900, Math.min(900, pointer.viewY + dy / unit)); view.mode = 'free'; position(camera); }
        });
        const end = e => { if (pointer?.dragged) { e.stopPropagation(); e.preventDefault(); } pointer = null; };
        camera.addEventListener('pointerup', end); camera.addEventListener('pointercancel', end);
        camera.addEventListener('wheel', e => { e.preventDefault(); view.scale = Math.max(.28, Math.min(2.6, view.scale + (e.deltaY < 0 ? .12 : -.12))); position(camera); }, { passive: false });
    }
    U.market = render; U.navigation = navigation;
    U.handle = (a, v, ctx) => {
        if (a === 'market-camera') {
            if (v === 'overview') { view.mode = 'overview'; view.scale = .31; view.focused = false; }
            else if (v === 'shop') { view.mode = 'shop'; view.scale = closeScale; view.focused = false; }
            else view.scale = Math.max(.28, Math.min(2.6, view.scale + (v === 'zoom-in' ? .12 : -.12)));
            return true;
        }
        return previous.handle(a, v, ctx);
    };
    // Stage replacement is the app's existing render boundary; camera state lives
    // outside the save model and survives income/order refreshes without new rules.
    function start() { stage = document.querySelector('#stage'); if (!stage) return; observer = new MutationObserver(mount); observer.observe(stage, { childList: true }); resizeObserver = new ResizeObserver(() => position(activeCamera)); resizeObserver.observe(stage); mount(); }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true }); else start();
    root.MarketMap = { version: D.version, position: () => position(activeCamera) };
})(globalThis);
