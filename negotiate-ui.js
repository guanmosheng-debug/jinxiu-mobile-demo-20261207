(function (root) {
    'use strict';
    /* negotiate-ui.js — Ancient-style Workshop Map + Full Negotiation Loop (r46 Pitch Polish) */
    const M = root.RecoveryModel, U = root.GeminiUI, old = { render: ExtraScreens.render };
    const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const box = r => `left:${r[0]}px;top:${r[1]}px;width:${r[2]}px;height:${r[3]}px`;

    const BATTLE_LINES = [
        { side: 'opp', text: '小丫头初来乍到，也敢打城南二街的主意？' },
        { side: 'hero', text: '月旦评新晋东家在此，客流账本你可敢比一比？' },
        { side: 'hero', text: '厨神大哥坐镇、华服盈门，这商路我接定了！' },
        { side: 'opp', text: '竟有这般底气与气派……罢了，这地段让与东家！' }
    ];

    /* ── Workshop Map ── */
    function workshopMap(ctx) {
        const { s } = ctx, p = s.workshop?.progress || { now_progress: 0, total_progress: 30, chapter: 1, section: 1 };
        const done = p.now_progress >= p.total_progress;
        const acquired = s.negotiation?.state === 'acquired';
        const canNegotiate = s.task === 3200 && done && !acquired;
        const inProgress = s.negotiation?.state === 'in_progress';

        let body = `<div class="wmap-bg"></div>`;
        body += `<div class="wmap-water"></div>`;
        body += `<img class="wmap-tree-art" src="assets/market-map-v04/blossom.webp" style="left:28px;top:160px;width:96px" alt="" draggable="false">`;
        body += `<img class="wmap-tree-art" src="assets/market-map-v04/blossom.webp" style="right:24px;top:340px;width:90px" alt="" draggable="false">`;
        body += `<img class="wmap-tree-art" src="assets/market-map-v04/blossom.webp" style="left:24px;top:730px;width:92px" alt="" draggable="false">`;
        body += `<img class="wmap-tree-art" src="assets/market-map-v04/blossom.webp" style="right:36px;top:930px;width:96px" alt="" draggable="false">`;
        body += `<div class="wmap-road" style="top:210px;height:900px"></div>`;
        body += `<div class="wmap-bridge" style="top:590px"></div>`;

        body += `<div class="wmap-node is-current" style="top:240px">
  <div class="wmap-node-body">
   <h2 class="wmap-node-title">第1条流水线</h2>
   <p class="wmap-node-subtitle">酸梅汤制作工坊</p>
   <div class="wmap-node-progress"><i style="width:${100 * p.now_progress / p.total_progress}%"></i><span>${p.now_progress}/${p.total_progress}</span></div>
  </div>
 </div>`;

        const avatarY = acquired ? 770 : done ? 560 : 380;
        body += `<div class="wmap-avatar" style="top:${avatarY}px">${ctx.appearance('wmap-heroine')}</div>`;

        if (done || canNegotiate || inProgress || acquired) {
            body += `<button class="wmap-acquire ${acquired ? 'is-acquired' : ''}" style="top:620px" data-action="${acquired ? 'module-open' : inProgress ? 'module-open' : canNegotiate ? 'module-open' : 'screen-preview'}" data-value="${acquired ? 'negotiation-epilogue' : inProgress ? 'negotiation-running' : canNegotiate ? 'negotiation' : 'negotiation-prepare'}" ${!canNegotiate && !inProgress && !acquired ? 'disabled' : ''}>
   <span class="wmap-acquire-scroll"><img src="assets/ui-unified-r37/wmap-acquire.webp" alt="" draggable="false"></span>
   <span class="wmap-acquire-label">${acquired ? '已收购' : '收购'}</span>
  </button>`;
            body += `<div class="wmap-acquire-path" style="top:430px;height:190px"></div>`;
        }

        body += `<div class="wmap-node ${acquired ? 'is-current' : 'is-locked'}" style="top:780px">
  <div class="wmap-node-body">
   <h2 class="wmap-node-title">第2关 · ${acquired ? '商路已贯通' : '待收购'}</h2>
   <p class="wmap-node-subtitle">城南二街商贩区域</p>
  </div>
  <div class="wmap-lock">${acquired ? '✓ 收购成功 · 正式版开启二店' : '完成收购后解锁'}</div>
 </div>`;

        body += `<div class="wmap-topbar">
  <div class="wmap-topbar-left">关卡地图</div>
  <div class="wmap-topbar-right">进度 ${p.now_progress}/${p.total_progress}</div>
 </div>`;

        body += `<button class="wmap-back r37-wmap-back" data-action="screen-back"><img src="assets/ui-unified-r37/stall-back-button.webp" alt="" draggable="false"><span>返回工坊</span></button>`;

        if (!done) body += `<div style="position:absolute;bottom:100px;left:50%;transform:translateX(-50%);background:#fff0d5e8;border:3px solid #b68d4c;border-radius:14px;padding:10px 24px;font-size:24px;color:#8c6b45;white-space:nowrap">完成研发30/30后可洽谈收购</div>`;
        else if (acquired) body += `<div style="position:absolute;bottom:100px;left:50%;transform:translateX(-50%);background:#3b9c63ee;border-radius:14px;padding:10px 24px;font-size:24px;color:white;white-space:nowrap">✓ 已完成收购 · 点击节点回看试玩总结</div>`;
        else if (inProgress) body += `<div style="position:absolute;bottom:100px;left:50%;transform:translateX(-50%);background:#4aaf70ee;border-radius:14px;padding:10px 24px;font-size:24px;color:white;white-space:nowrap">谈判进行中 · 点击收购节点继续</div>`;

        return `<section class="wmap-ui" aria-label="关卡地图"><div class="wmap-canvas">${body}</div></section>`;
    }

    /* ── r46b Live Negotiation: preserves original approved r30 Peach-Blossom illustration + live stats ── */
    function r30Render(ctx, page, preview = false) {
        const A = 'assets/acquisition-r30/', s = ctx.s;
        const p = M.modules.negotiationPower(s);
        const eligible = s.task === 3200 && s.workshop?.progress?.now_progress === 30 && s.negotiation?.state !== 'in_progress';
        const r30box = r => `left:${r[0]}px;top:${r[1]}px;width:${r[2]}px;height:${r[3]}px;`;
        const art = (id, r) => `<img class="acq30-art" data-component="${id}" src="${A}reused/${id}.webp" style="${r30box(r)}" alt="" draggable="false">`;
        const text = (str, r, size = 18, cls = '') => `<div class="acq30-text acq30-${cls}" style="${r30box(r)}font-size:${size}px">${str}</div>`;
        const button = (id, label, r, size, action = '', disabled = true) => `<button type="button" class="acq30-action" ${action ? `data-action="${action}"` : ''} ${disabled ? 'disabled' : ''} style="${r30box(r)}" aria-label="${label}">${id === 'primary' ? `<div class="acq30-art" data-component="primary" style="${r30box([0, 0, r[2], r[3]])}border:12px solid transparent;border-image:url('${A}reused/primary.webp') 40 fill stretch"></div>` : art(id, [0, 0, r[2], r[3]])}${text(label, [0, 0, r[2], r[3]], size)}</button>`;

        const heroName = esc(s.name || '云知意'), oppName = '隔壁摊主';
        const num = n => GameUI.number(n);

        // Original approved unified watercolor Peach-Blossom pavilion scene (no pasted counter or mismatched collage!)
        const round = page === 'running' ? Math.max(1, Math.min(4, s.negotiation?.round || 1)) : 0;
        let html = `<img class="acq30-scene" src="${A}characters-scene-clean.webp" alt="收购谈判场景" draggable="false">`;
        if (page === 'running') html += '<div class="r46-acq-clash-flash" aria-hidden="true"></div>';

        if (page === 'prepare') {
            const winHint = p.totalPower >= p.opponentPower ? '胜券在握' : '建议鼓舞';
            const canCheer = !preview && p.cheerCount < p.maxCheer && s.money >= p.cheerCost;
            const cheerTen = !!s.negotiationPrep?.ten;

            html += art('panel', [178, 155, 294, 68.5])
                + text(oppName, [197, 161, 246, 24], 20)
                + text(`经营实力：<b>${num(p.opponentPower)}</b>`, [197, 187, 246, 25], 18);

            html += art('panel', [68, 610, 366, 98])
                + text(`${heroName} <em class="r46-acq-tag ${p.totalPower >= p.opponentPower ? 'is-win' : 'is-warn'}">${winHint}</em>`, [84, 617, 334, 24], 19)
                + text(`经营实力：<strong>${num(p.totalPower)}</strong>`, [84, 642, 334, 24], 19, 'power-hero')
                + text(`伙伴${num(p.partnerPower)} · 店铺${num(p.incomePower)} · ${p.charmStars}★华服+${num(p.charmPower)}`, [84, 666, 334, 20], 13, 'breakdown')
                + text(`鼓舞加成：+${p.cheerBonusPct}%（${p.cheerCount}/${p.maxCheer}层）`, [84, 685, 334, 19], 13, 'cheer-line');

            html += text('谈判', [215, 330, 146, 104], 56, 'title');
            html += button('primary', '开始洽谈', [190, 896, 196, 54], 26, 'module-negotiate', preview || !eligible);
            html += button('gold', p.cheerCount >= p.maxCheer ? '已满层' : '鼓舞 +12%', [428, 864, 132, 40], 17, 'module-negotiate-cheer', !canCheer);
            html += art('panel', [424, 912, 140, 33.5]) + art('coin', [432, 918, 21, 21]) + text(`${p.cheerCost} 铜币`, [454, 915, 104, 26], 15);
            html += `<button type="button" class="r46-cheer-ten ${cheerTen ? 'is-on' : ''}" data-action="module-negotiate-cheer-ten" ${preview ? 'disabled' : ''} style="${r30box([432, 952, 126, 30])}"><i>${cheerTen ? '✓' : ''}</i><span>连续鼓舞</span></button>`;
            html += `<button class="acq30-action r41-acq-back" data-action="${preview ? 'screen-back' : 'module-close'}" aria-label="返回" style="${r30box([12, 944, 68, 68])}"><img src="assets/ui-unified-r37/stall-back-button.webp" alt="" draggable="false" style="width:100%;height:100%;object-fit:contain"></button>`;
            html += text(`当前铜币：${num(s.money)}`, [158, 976, 260, 26], 15, 'effect');
        } else if (page === 'running') {
            const neg = s.negotiation || {};
            const pMax = neg.playerMax || p.totalPower, pHp = Number.isFinite(neg.playerHp) ? neg.playerHp : pMax;
            const oMax = neg.oppMax || p.opponentPower, oHp = Number.isFinite(neg.oppHp) ? neg.oppHp : oMax;
            const pPct = Math.max(0, Math.min(100, (pHp / Math.max(1, pMax)) * 100));
            const oPct = Math.max(0, Math.min(100, (oHp / Math.max(1, oMax)) * 100));
            const line = BATTLE_LINES[Math.min(BATTLE_LINES.length - 1, Math.max(0, round - 1))];

            for (const [x, right] of [[0, false], [315, true]]) {
                html += art('panel', [x, 3, 260, 62]);
                html += `<div class="acq30-portrait acq30-${right ? 'opponent' : 'player'}" style="${r30box([right ? x + 208 : x + 7, 10, 44, 44])}" aria-label="角色头像"><img src="${A}characters-scene-clean.webp" alt=""></div>`;
                html += text(right ? oppName : heroName, [right ? x + 10 : x + 59, 7, 190, 24], 19);
                const tx = right ? x + 18 : x + 64;
                const pct = right ? oPct : pPct;
                const hpTxt = right ? `${num(oHp)}/${num(oMax)}` : `${num(pHp)}/${num(pMax)}`;
                html += `<div class="acq30-rail r46-hp-rail" style="${r30box([tx, 34, 174, 21])}"><i class="r46-hp-fill ${right ? 'is-opp' : 'is-hero'}" ${right ? 'data-neg-opp-bar' : 'data-neg-hero-bar'} style="width:${pct.toFixed(1)}%"></i><b ${right ? 'data-neg-opp-hp' : 'data-neg-hero-hp'}>${hpTxt}</b></div>`;
            }

            html += text(`第${round}回合`, [252, 14, 72, 40], 18, 'title');
            html += `<div class="r46-battle-bubble is-${line.side}" data-neg-bubble><strong>${line.side === 'hero' ? heroName : oppName}</strong><p>${line.text}</p></div>`;
            html += button('gold', '跳过结算', [224, 948, 128, 38], 19, preview ? 'screen-back' : 'module-negotiate-finish', false);
        } else throw Error('Unknown review page');

        return '<section class="acq30-ui" aria-label="' + (page === 'prepare' ? '收购谈判准备' : '谈判进行中') + '"><div class="acq30-canvas" data-acquisition-page="' + page + '">' + html + '</div></section>';
    }

    function negotiatePrepare(ctx) { return r30Render(ctx, 'prepare', M.modules.current(ctx.s)?.name === 'screen-preview'); }
    function negotiateRunning(ctx) { return r30Render(ctx, 'running', M.modules.current(ctx.s)?.name === 'screen-preview'); }

    /* ── Victory Result ("大功告成") ── */
    function negotiateResult(ctx) {
        const { s } = ctx, mod = M.modules.init(s), p = M.modules.negotiationPower(s);
        const level = mod.identityLevel;
        const levelNames = ['坊市新手', '新晋东家', '商坊掌柜', '街市名商', '京城巨贾'];
        const levelName = levelNames[Math.min(level - 1, levelNames.length - 1)] || '东家';
        const rate = M.income(s);

        const body = `<div class="r46-result-screen">
          <div class="r46-result-rays" aria-hidden="true"></div>
          <div class="r46-result-ribbon"><span>商路拓展 · 收购成功</span><h1>大功告成</h1></div>
          <div class="r46-result-hero">${ctx.appearance('r46-result-heroine')}</div>
          <div class="r46-result-card">
            <div class="r46-result-who"><b>${esc(s.name || '云知意')}</b><em>身份 ${level}级 · ${levelName}</em></div>
            <div class="r46-result-metrics">
              <div><span>我方谈判实力</span><strong>${GameUI.number(p.totalPower)}</strong></div>
              <div><span>当前每秒收入</span><strong>${GameUI.number(rate)}铜币/秒</strong></div>
            </div>
            <div class="r46-result-rewards-title">收购战利品（已入账）</div>
            <div class="r46-result-rewards">
              <div class="r46-reward-chip"><img src="assets/stall-v14/stall-copper-icon-default-v1.webp" alt=""><b>+3万</b><small>铜币</small></div>
              <div class="r46-reward-chip"><img src="assets/ui-unified-r37/nav-identity.webp" alt=""><b>+15</b><small>东家阅历</small></div>
              <div class="r46-reward-chip"><img src="assets/ui-unified-r37/nav-partner.webp" alt=""><b>+1,200</b><small>伙伴经验</small></div>
              <div class="r46-reward-chip"><img src="assets/ui-unified-r37/wmap-acquire.webp" alt=""><b>第2关</b><small>商路契书</small></div>
            </div>
            <button type="button" class="r46-result-cta confirm-button" data-action="module-negotiate-epilogue">查看试玩总结与后续规划</button>
          </div>
        </div>`;

        return `<section class="neg-ui r46-neg-result" aria-label="谈判胜利结算"><div class="neg-canvas">${body}</div></section>`;
    }

    /* ── 10-Min Pitch Demo Finale / Roadmap Showcase for Boss ── */
    function negotiateEpilogue(ctx) {
        const { s } = ctx, mod = M.modules.init(s), charm = M.modules.wardrobeCharm(s), h = M.modules.hero(s);
        const body = `<div class="r46-epilogue">
          <header class="r46-epilogue-head">
            <small>《锦绣商途》10 分钟立项试玩 · 圆满通关</small>
            <h1>城南商路，初露锋芒</h1>
          </header>
          <section class="r46-epilogue-summary">
            <div class="r46-epilogue-portrait">${ctx.appearance('r46-epilogue-heroine')}</div>
            <div class="r46-epilogue-stats">
              <h2>${esc(s.name || '云知意')}</h2>
              <p><span>美食摊等级</span><b>${s.level} 级</b></p>
              <p><span>累计出餐</span><b>${s.sold} 份</b></p>
              <p><span>当前秒收入</span><b>${GameUI.number(M.income(s))} 铜币/秒</b></p>
              <p><span>高定华服</span><b>${charm.stars}★ · 风雅 +${GameUI.number(charm.charm)}</b></p>
              <p><span>核心伙伴</span><b>养家大哥 ${h ? h.level + '级' : '已入驻'}</b></p>
            </div>
          </section>
          <section class="r46-epilogue-roadmap">
            <h3>正式版核心长线与商业化规划</h3>
            <div class="r46-roadmap-grid">
              <article><b>🏮 14 大古风业态</b><p>百味超市进货、霓裳坊手绘改衣、留影斋抓拍，逐店换玩法</p></article>
              <article><b>👘 高定华服 &amp; 仙邸</b><p>3★–6★ 套装收集、江南府邸陈设，外观属性全线回流经营</p></article>
              <article><b>🧑‍🍳 群像伙伴 &amp; 羁绊</b><p>多位性格迥异古风伙伴多岗位派驻、专属共事轻剧情与缘分</p></article>
              <article><b>🏆 商战竞标 &amp; 商会</b><p>坊市台座排位、商会共筑、跨服厨神争霸与多元商业化闭环</p></article>
            </div>
          </section>
          <footer class="r46-epilogue-actions">
            <button type="button" class="r46-ep-btn primary confirm-button" data-action="module-negotiate-done">返回坊市自由试玩</button>
            <button type="button" class="r46-ep-btn secondary" data-action="r46-replay-pitch">从序章再玩一遍</button>
          </footer>
        </div>`;
        return `<section class="neg-ui r46-neg-epilogue" aria-label="试玩通关总结"><div class="neg-canvas">${body}</div></section>`;
    }

    /* ── Router: intercept ExtraScreens.render ── */
    ExtraScreens.render = function (ctx) {
        const top = M.modules.current(ctx.s)?.name;
        if (top === 'workshop-map') return workshopMap(ctx);
        if (top === 'negotiation') return negotiatePrepare(ctx);
        if (top === 'negotiation-running') return negotiateRunning(ctx);
        if (top === 'negotiation-result') return negotiateResult(ctx);
        if (top === 'negotiation-epilogue') return negotiateEpilogue(ctx);
        if (top === 'screen-preview') {
            const view = M.modules.current(ctx.s)?.view;
            if (view === 'workshop-map') return workshopMap(ctx);
            if (view === 'negotiation-prepare') return negotiatePrepare(ctx);
            if (view === 'negotiation-running') return negotiateRunning(ctx);
        }
        return old.render(ctx);
    };

    const oldHeight = U.logicalHeight;
    U.logicalHeight = function (s, M) {
        const top = M.modules.current(s)?.name;
        if (['negotiation', 'negotiation-running'].includes(top)) return 750 * 1024 / 575;
        if (['workshop-map', 'negotiation-result', 'negotiation-epilogue'].includes(top)) return 1334;
        if (top === 'screen-preview') {
            const view = M.modules.current(s)?.view;
            if (['negotiation-prepare', 'negotiation-running'].includes(view)) return 750 * 1024 / 575;
            if (view === 'workshop-map') return 1334;
        }
        return oldHeight?.(s, M);
    };

    const oldControls = ExtraScreens.controls;
    ExtraScreens.controls = function (ctx) {
        const top = M.modules.current(ctx.s)?.name;
        if (['workshop-map', 'negotiation', 'negotiation-running', 'negotiation-result', 'negotiation-epilogue'].includes(top)) return '';
        if (top === 'screen-preview') {
            const view = M.modules.current(ctx.s)?.view;
            if (['workshop-map', 'negotiation-prepare', 'negotiation-running'].includes(view)) return '';
        }
        return oldControls(ctx);
    };

    root.NegotiateUI = Object.freeze({
        build: '20261207-r46',
        battleLines: BATTLE_LINES,
        render(ctx) {
            const n = M.modules.current(ctx.s)?.name;
            if (n === 'workshop-map') return workshopMap(ctx);
            if (n === 'negotiation') return negotiatePrepare(ctx);
            if (n === 'negotiation-running') return negotiateRunning(ctx);
            if (n === 'negotiation-result') return negotiateResult(ctx);
            if (n === 'negotiation-epilogue') return negotiateEpilogue(ctx);
            return null;
        }
    });
})(globalThis);
