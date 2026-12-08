(function (root) {
    'use strict';
    // Presentation adapter. The six original sections, quotes and transactions remain authoritative.
    const U = root.GeminiUI, old = { render: U.renderModule, height: U.logicalHeight, controls: ExtraScreens.controls }, base = 'assets/stage-ui-r21/';
    const clean = (id, r) => `<img class="stage-art" src="assets/dynamic-ui-r28/${id}.webp" style="${box(r)}" alt="">`;
    const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const box = r => `left:${r[0]}px;top:${r[1]}px;width:${r[2]}px;height:${r[3]}px`;
    const art = (id, r, cls = '') => `<img class="stage-art ${cls}" src="${base + id}.webp" style="${box(r)}" alt="" draggable="false">`;
    const text = (t, r, cls = '') => `<div class="stage-text ${cls}" style="${box(r)}">${t}</div>`;
    const btn = (t, a, v, r, disabled = false, cls = '') => `<button class="stage-button ${cls}" data-action="${a}" data-value="${esc(v)}" style="${box(r)}" ${disabled ? 'disabled' : ''}>${t}</button>`;
    const uIcon = (id, label, a, v, r, disabled = false, badge = '') => btn(`<img class="stage-medallion-img" src="assets/ui-unified-r37/${id}.webp" alt="" draggable="false"><span class="stage-icon-label">${badge || label}</span>`, a, v, r, disabled, 'stage-icon r37-stage-icon');
    function render(ctx) {
        const { s, M } = ctx, w = M.modules.workshop(s), p = w.progress, h = M.modules.hero(s), done = p.now_progress >= p.total_progress;
        let body = art('stage-workshop-bg-clean', [0, 0, 1024, 1536], 'stage-background');
        body += clean('stage-header', [8, 8, 498, 124]) + text(`收入提升：+${GameUI.number(w.cumulativeIncome)}铜币/秒`, [143, 22, 296, 40], 'stage-header-income') + text(`第${p.chapter}关`, [143, 77, 88, 40], 'stage-header-chapter') + text(`<i style="width:${100 * p.now_progress / p.total_progress}%"></i><b>${p.now_progress}/${p.total_progress}</b>`, [237, 80, 244, 34], 'stage-progress');
        // Hide the sample portrait; follow the saved player outfit.
        body += `<div class="stage-avatar" style="${box([28, 20, 103, 103])}">${U.heroine(ctx, 'stage-heroine', false)}</div>`;
        body += clean('stage-resources', [506, 0, 262, 140]) + text('经验', [506, 20, 62, 38], 'r28-exp-label') + `<div class="stage-text stage-currency" data-item-id="101003" aria-label="伙伴经验" title="伙伴经验 ${M.modules.item(s, 101003)}" style="${box([580, 25, 128, 36])}">${GameUI.number(M.modules.item(s, 101003))}</div><div class="stage-text stage-currency" data-resource="copper" aria-label="铜币" title="${s.money}铜币" style="${box([580, 85, 128, 36])}">${GameUI.number(s.money)}</div>`;
        body += btn('<span class="stage-sr">伙伴经验来源</span>', 'module-open', 'sources', [506, 14, 262, 58]) + btn('<span class="stage-sr">铜币来源</span>', 'shop-resource-info', 'copper', [506, 76, 262, 58]);
        body += uIcon('stage-map', '关卡地图', 'screen-open', 'workshop-map', [12, 150, 124, 128]);
        body += uIcon('stage-exp-chest', '经验箱', 'screen-open', 'chest', [858, 10, 142, 136], '', '查看经验箱');
        for (const [id, label, r] of [['stage-cheer', '激励', [870, 162, 124, 118]], ['stage-urgent-order', '紧急订单', [870, 326, 124, 118]], ['stage-free-funds', '免费资金', [870, 490, 124, 118]], ['stage-auto-host', '研发托管', [864, 1144, 132, 120]]]) body += uIcon(id, label + '暂未开放', '', '', r, true, label) + text('未开放', [r[0] + 12, r[1] + r[3] - 2, r[2] - 24, 28], 'stage-unavailable');
        // Reveal each station only after the preceding section is complete.
        const positions = [[128, 418], [68, 792], [408, 1065], [748, 948], [660, 416], [400, 690]], names = ['清泉选料', '水力石磨', '铜釜熬汤', '寒潭冰镇', '泥封打包', '工位⑥'];
        for (const m of w.machines) { if (m.section > p.section) continue; const xy = positions[m.section - 1] || [400, 690], current = m.section === p.section && !done; body += `<div class="stage-node ${current ? 'is-current' : ''}" data-machine-section="${m.section}" data-built="${m.built}" style="${box([...xy, current ? 260 : 198, 82])}"><b>${m.section} ${names[m.section - 1] || '工位'}</b><div class="stage-node-track"><i style="width:${100 * m.fill}%"></i><span>${Math.round(m.fill * p.total_steps)}/${p.total_steps}</span></div>${current ? `<button class="stage-inline-action stage-research" data-action="module-research" data-value="${esc(w.quote?.key || '')}" ${!w.quote || s.money < w.quote.cost ? 'disabled' : ''}><b>${w.kind === 'build' ? '建造' : '研发'}</b><small>${w.quote ? GameUI.number(w.quote.cost) + '铜币' : '暂无报价'}</small>${w.quote && s.money < w.quote.cost ? '<small class="stage-insufficient">铜币不足</small>' : ''}</button>` : ''}</div>`; }
        const current = positions[Math.min(p.section - 1, 5)]; if (!done) body += `<img class="stage-art r37-ladle-bubble" src="assets/ui-unified-r37/stage-ladle-bubble.webp" style="${box([current[0] + 45, current[1] - 100, 108, 96])}" alt="" draggable="false">`;
        body += clean('stage-waterwheel-blank', [264, 1122, 142, 142]) + text(`${p.now_progress}/${p.total_progress}`, [286, 1239, 100, 28], 'stage-small-plaque stage-wheel-progress');
        if (done) body += btn(`${art('stage-rnd-main-button-blank', [0, 0, 224, 110])}<b>本关完成</b><small>前往关卡地图</small>`, 'screen-open', 'workshop-map', [396, 1148, 224, 110], false, 'stage-research');
        body += text('伙伴经验<br>按步获得', [626, 1160, 124, 84], 'stage-reward-note');
        body += btn('自动·未开放', '', '', [404, 1262, 204, 48], true, 'stage-auto');
        body += text('完成研发，开拓商路', [12, 1324, 368, 48], 'stage-chat');
        body += '<div class="stage-bottom-bar-bg" style="' + box([0, 1376, 1024, 160]) + '"></div>';
        const nav = [['坊市', 'module-close', '', 'nav-market', false], ['京城', 'kit-open', 'locked', 'nav-street', false], ['工坊', '', '', 'nav-workshop', true], ['伙伴', 'module-tab', 'heroes', 'nav-partner', false], ['身份', 'module-open', 'identity', 'nav-identity', false], ['背包', '', '', 'nav-bag', false]];
        nav.forEach(([label, a, v, imgId, isCur], i) => body += btn(`<img src="assets/ui-unified-r37/${imgId}.webp" alt="" draggable="false"><span>${label}</span>`, a, v, [i * 170.6, 1380, 170.6, 156], !a, 'stage-nav r37-stage-nav' + (isCur ? ' is-current' : '')));
        body += btn('<img src="assets/ui-unified-r37/stall-back-button.webp" alt="" draggable="false"><span class="stage-sr">返回</span>', 'module-close', '', [16, 1134, 110, 110], false, 'stage-back r37-stage-back');
        if (!w.quote && !done) body += text('此成长阶段暂无后续研发报价', [230, 1320, 560, 52], 'stage-quote-notice');
        return `<section class="stage-ui" aria-label="关卡作坊"><div class="stage-canvas">${body}</div></section>`;
    }
    U.renderModule = ctx => ctx.M.modules.current(ctx.s)?.name === 'workshop' ? render(ctx) : old.render(ctx);
    U.logicalHeight = (s, M) => M.modules.current(s)?.name === 'workshop' ? 1125 : old.height?.(s, M);
    ExtraScreens.controls = ctx => ctx.M.modules.current(ctx.s)?.name === 'workshop' ? '' : old.controls(ctx);
    root.StageUI = Object.freeze({ build: '20261116-dynamic-ui-r28', base });
})(globalThis);
