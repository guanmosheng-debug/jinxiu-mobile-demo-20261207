(function (root) {
  'use strict';

  const M = root.RecoveryModel;
  const U = root.GeminiUI;
  const audio = () => root.PitchAudio;

  let lastEventSeq = 0;
  let lastNegRound = 0;

  // Mount FX layer on #viewport (NOT inside #stage) so stage.innerHTML re-renders never wipe out flying coins!
  function spawnFxLayer() {
    const vp = document.getElementById('viewport');
    if (!vp) return null;
    let layer = vp.querySelector(':scope > .r46-fx-layer');
    if (!layer) {
      layer = document.createElement('div');
      layer.className = 'r46-fx-layer';
      layer.setAttribute('aria-hidden', 'true');
      vp.appendChild(layer);
    }
    return layer;
  }

  function spawnCoinBurst(stage, slotPos, amount) {
    const layer = spawnFxLayer();
    const vp = document.getElementById('viewport');
    if (!layer || !vp) return;
    const vr = vp.getBoundingClientRect();
    if (!vr.width || !vr.height) return;

    // Exact start: served customer slot position in viewport coordinates
    const cust = stage.querySelector(`.stall-customer.slot-${slotPos % 3}`);
    let startX = vr.width * ([0.22, 0.5, 0.78][slotPos % 3] || 0.5);
    let startY = vr.height * 0.36;
    if (cust) {
      const cr = cust.getBoundingClientRect();
      if (cr.width > 0) {
        startX = cr.left + cr.width * 0.5 - vr.left;
        startY = cr.top + cr.height * 0.28 - vr.top;
      }
    }

    // Exact destination: copper coin icon center inside top-bar .stall-wallet.copper
    const copperWallet = stage.querySelector('.stall-wallet.copper') || stage.querySelector('[data-resource="copper"]');
    let targetX = vr.width * 0.65;
    let targetY = vr.height * 0.045;
    if (copperWallet) {
      const wr = copperWallet.getBoundingClientRect();
      if (wr.width > 0) {
        targetX = wr.left + wr.width * 0.16 - vr.left;
        targetY = wr.top + wr.height * 0.5 - vr.top;
      }
    }

    // Floating +copper amount label
    const pop = document.createElement('div');
    pop.className = 'r46-float-text is-coin';
    pop.textContent = `+${root.GameUI.number(amount)} 铜币`;
    pop.style.left = startX + 'px';
    pop.style.top = (startY - 12) + 'px';
    layer.appendChild(pop);
    setTimeout(() => pop.remove(), 1050);

    // 5 flying copper coins arcing directly into the copper wallet UI slot
    for (let i = 0; i < 5; i++) {
      const coin = document.createElement('img');
      coin.className = 'r46-fly-coin';
      coin.src = 'assets/stall-v14/stall-copper-icon-default-v1.webp';
      coin.alt = '';
      const ox = startX + (i - 2) * 11;
      const oy = startY + (i % 2 === 0 ? -5 : 7);
      const dx = targetX - ox;
      const dy = targetY - oy;
      coin.style.left = ox + 'px';
      coin.style.top = oy + 'px';
      coin.style.setProperty('--dx', dx.toFixed(1) + 'px');
      coin.style.setProperty('--dy', dy.toFixed(1) + 'px');
      coin.style.setProperty('--arc-x', (dx * 0.42 + (i - 2) * 14).toFixed(1) + 'px');
      coin.style.setProperty('--arc-y', (dy * 0.48 - 32).toFixed(1) + 'px');
      const delay = i * 55;
      coin.style.animationDelay = delay + 'ms';
      layer.appendChild(coin);

      // Pulse the live wallet UI slot at the exact moment the coin lands
      setTimeout(() => {
        const liveWallet = document.querySelector('#stage .stall-wallet.copper');
        if (liveWallet) {
          liveWallet.classList.remove('r46-bump');
          void liveWallet.offsetWidth;
          liveWallet.classList.add('r46-bump');
        }
      }, delay + 620);
      setTimeout(() => coin.remove(), delay + 720);
    }
  }

  function spawnWorkshopBurst(stage, expGain) {
    const layer = spawnFxLayer();
    const vp = document.getElementById('viewport');
    if (!layer || !vp) return;
    const vr = vp.getBoundingClientRect();
    const curNode = stage.querySelector('.stage-node.is-current');
    let x = vr.width * 0.5, y = vr.height * 0.48;
    if (curNode) {
      const nr = curNode.getBoundingClientRect();
      if (nr.width > 0) {
        x = nr.left + nr.width * 0.5 - vr.left;
        y = nr.top - vr.top;
      }
    }
    const burst = document.createElement('div');
    burst.className = 'r46-build-spark';
    burst.style.left = x + 'px';
    burst.style.top = y + 'px';
    layer.appendChild(burst);
    setTimeout(() => burst.remove(), 700);

    const pop = document.createElement('div');
    pop.className = 'r46-float-text is-exp';
    pop.textContent = expGain > 0 ? `+${expGain} 伙伴经验 · 收入提升！` : '工位精进 · 收入提升！';
    pop.style.left = x + 'px';
    pop.style.top = Math.max(54, y - 16) + 'px';
    layer.appendChild(pop);
    setTimeout(() => pop.remove(), 1100);
  }

  function spawnSparklePop(stage, label) {
    const layer = spawnFxLayer();
    const vp = document.getElementById('viewport');
    if (!layer || !vp) return;
    const vr = vp.getBoundingClientRect();
    const pop = document.createElement('div');
    pop.className = 'r46-float-text is-charm';
    pop.textContent = label;
    pop.style.left = (vr.width * 0.5) + 'px';
    pop.style.top = (vr.height * 0.34) + 'px';
    layer.appendChild(pop);
    setTimeout(() => pop.remove(), 1050);
  }

  // 2. ShopUI.render kept clean (no brother figure injected into food stall)

  // 3. Wrap StageUI / U.renderModule to inject living ambience in Workshop + Wardrobe charm pill
  const origRenderModule = U.renderModule;
  U.renderModule = function (ctx) {
    let html = origRenderModule(ctx);
    if (!html) return html;
    const top = M.modules.current(ctx.s)?.name;
    if (top === 'workshop') {
      const ambience = `<div class="r46-workshop-ambience" aria-hidden="true">
        <i class="r46-water-glint g1"></i><i class="r46-water-glint g2"></i><i class="r46-water-glint g3"></i>
        <i class="r46-lantern-glow l1"></i><i class="r46-lantern-glow l2"></i><i class="r46-lantern-glow l3"></i>
      </div>`;
      html = html.replace('<div class="stage-canvas">', '<div class="stage-canvas">' + ambience);
    } else if (top === 'identity') {
      const charm = M.modules.wardrobeCharm(ctx.s);
      const pill = `<div class="r46-profile-charm-pill" aria-label="华服风雅加成">
        <b>${'★'.repeat(charm.stars)} ${charm.title}</b>
        <span>风雅 +${root.GameUI.number(charm.charm)} · 谈判实力加成</span>
      </div>`;
      html = html.replace('<div class="confirmed-profile-hero">', pill + '<div class="confirmed-profile-hero">');
    }
    return html;
  };

  // 4. Wrap GeminiUI.dress to show Wardrobe Commercial Charm Value Badge (3★ -> 6★)
  const origDress = U.dress;
  U.dress = function (ctx, original) {
    let html = origDress(ctx, original);
    const r38 = ctx.s.appearance?.draft?.r38;
    const starOf = c => c === '6001' ? 6 : c === '5001' ? 5 : c === '4001' ? 4 : 3;
    const pts = st => st === 6 ? 1700 : st === 5 ? 1050 : st === 4 ? 600 : 300;
    const slots = r38
      ? (r38.dressMode === 'dress' ? [r38.hair, r38.makeup, r38.dress, r38.dress, r38.shoes] : [r38.hair, r38.makeup, r38.top, r38.bottom, r38.shoes])
      : ['3001', '3001', '3001', '3001', '3001'];
    const vals = slots.map(starOf);
    const charm = Math.round(vals.reduce((a, st) => a + pts(st), 0) * 0.8);
    const stars = Math.max(3, Math.min(6, Math.round(vals.reduce((a, b) => a + b, 0) / vals.length)));
    const bonus = { 3: 5, 4: 12, 5: 25, 6: 50 }[stars] || 5;
    const card = `<div class="r46-wardrobe-charm-card" aria-label="华服风雅属性">
      <div class="r46-wcharm-stars">${'★'.repeat(stars)} ${stars >= 6 ? '典藏华服' : stars === 5 ? '高定仙裳' : stars === 4 ? '雅韵霓裳' : '清雅初装'}</div>
      <div class="r46-wcharm-nums"><span>风雅值 <b>+${root.GameUI.number(charm)}</b></span><em>商谈气场 +${bonus}%</em></div>
    </div>`;
    const marker = '<div class="r38-pedestal-glow"';
    if (html.includes(marker)) {
      html = html.replace(marker, card + marker);
    }
    return html;
  };

  // 5. Friendly roadmap preview for locked shops / locked features (replaces cold "界面筹备中")
  const origOverlay = U.overlay;
  let roadmapHint = null;
  const LOCKED_PREVIEWS = {
    locked: { title: '正式版长线内容预告', desc: '当前为《锦绣商途》10 分钟立项试玩版，后续完整版将逐步开放百味超市、霓裳坊、江南仙邸与城南商会竞标！', tag: '正式版开放' },
    supermarket: { title: '百味超市 · 第二业态', desc: '区别于美食摊出餐玩法：进货选品、货架补货与限时抢购，带来全新经营循环。', tag: '收购第2关后开放' },
    clothing: { title: '霓裳坊 · 形象改造', desc: '按贵客要求手绘裁衣、挑选配色与高定搭配，打通换装图鉴与经营收益。', tag: '正式版第3店' },
    pet: { title: '萌宠坊 · 趣味店铺', desc: '收养照顾古风灵宠与洗护装扮，提升坊市人气与舒适度加成。', tag: '趣味业态' },
    street: { title: '京城商业街 · 长线社交', desc: '汇聚我的仙邸家装、台座排位挑战、名媛商会与跨服厨神争霸。', tag: '身份4级解锁' },
  };
  const origHandle = U.handle;
  U.handle = function (a, v, ctx) {
    if (a === 'r46-replay-pitch') {
      if (root.GMPanel?.startOpening) root.GMPanel.startOpening({ key: 'jinxiu.recovery.v04' });
      else location.assign(location.pathname + '?accept=opening');
      return true;
    }
    if (a === 'kit-open' && v === 'locked') {
      roadmapHint = LOCKED_PREVIEWS.locked;
      return origHandle(a, v, ctx);
    }
    if (a === 'kit-close') {
      roadmapHint = null;
    }
    return origHandle(a, v, ctx);
  };
  U.overlay = function (ctx) {
    const html = origOverlay(ctx);
    if (!html || !roadmapHint) return html;
    if (html.includes('界面筹备中')) {
      return html.replace(
        /<div class="confirmed-text confirmed-paper"[^>]*>界面筹备中<\/div>/,
        `<div class="r46-preview-card"><em>${roadmapHint.tag}</em><h2>${roadmapHint.title}</h2><p>${roadmapHint.desc}</p></div>`
      );
    }
    return html;
  };

  // 5b. Wrap M.command synchronously so cooking/delivery/negotiation SFX fire on the exact click frame (0ms polling delay!)
  const origCommand = M.command;
  M.command = function (s, a, v) {
    const beforeLen = s?.events?.length || 0;
    const res = origCommand(s, a, v);
    const events = s?.events || [];
    for (let i = beforeLen; i < events.length; i++) {
      const ev = events[i];
      if (!ev) continue;
      if ((ev.sequence || 0) > lastEventSeq) lastEventSeq = ev.sequence;
      if (ev.action === 'food.make') {
        const g = M.good(ev.goods);
        audio()?.startCookingSfx(ev.goods, g?.type || 1);
      } else if (ev.action === 'food.dispatched') {
        audio()?.playSfx('itemFly', 0.62);
      } else if (ev.action === 'acquisition.completed') {
        audio()?.playSfx('victory', 0.78);
      }
    }
    return res;
  };

  // 6. Sync Zhuixu BGM/SFX, floating FX, and live negotiation DOM (zero voiceover, zero brother in stall)
  function onFrame(stage, s) {
    if (!s || !stage) return;
    audio()?.syncScene(s);

    const events = s.events || [];
    if (lastEventSeq === 0 && events.length > 0) {
      lastEventSeq = events[events.length - 1].sequence || 0;
    } else if (events.length > 0) {
      for (const ev of events) {
        if ((ev.sequence || 0) <= lastEventSeq) continue;
        lastEventSeq = ev.sequence || lastEventSeq;
        if (ev.action === 'food.make') {
          const g = M.good(ev.goods);
          audio()?.startCookingSfx(ev.goods, g?.type || 1);
        } else if (ev.action === 'food.ready') {
          audio()?.stopCookingSfx(ev.goods);
          audio()?.playSfx('cookReady', 0.74);
        } else if (ev.action === 'food.dispatched') {
          audio()?.playSfx('itemFly', 0.58);
        } else if (ev.action === 'food.settled') {
          audio()?.playSfx('coin', 0.68);
          const recentOrder = (s.orders || []).find(o => o.done && (o.feedbackRemaining || 0) > 0) || (s.orders || []).find(o => o.needs?.some(n => n.finish > 0));
          const pos = Number.isInteger(recentOrder?.pos) ? recentOrder.pos : ((s.sold || 1) % 3);
          const lastSale = [...(s.ledger || [])].reverse().find(x => x.origin === ev.sale);
          spawnCoinBurst(stage, pos, lastSale?.amount || 50);
        } else if (ev.action === 'workshop.researched' || ev.action === 'workshop.built') {
          spawnWorkshopBurst(stage, ev.heroExpReward || ev.hero_exp || 130);
        } else if (ev.action === 'acquisition.cheered') {
          spawnSparklePop(stage, '气势大振 · 经营实力 +12%！');
        } else if (ev.action === 'acquisition.completed') {
          audio()?.playSfx('victory', 0.78);
        }
      }
    }

    // Smoothly update negotiation-running bars & clash beats at 10Hz
    const top = M.modules.current(s)?.name || '';
    if (top === 'negotiation-running' && s.negotiation?.state === 'in_progress') {
      const neg = s.negotiation;
      const hBar = stage.querySelector('[data-neg-hero-bar]');
      const oBar = stage.querySelector('[data-neg-opp-bar]');
      const hTxt = stage.querySelector('[data-neg-hero-hp]');
      const oTxt = stage.querySelector('[data-neg-opp-hp]');
      if (hBar && neg.playerMax) hBar.style.width = Math.max(0, Math.min(100, neg.playerHp / neg.playerMax * 100)).toFixed(1) + '%';
      if (oBar && neg.oppMax) oBar.style.width = Math.max(0, Math.min(100, neg.oppHp / neg.oppMax * 100)).toFixed(1) + '%';
      if (hTxt && neg.playerMax) hTxt.textContent = `${root.GameUI.number(neg.playerHp)}/${root.GameUI.number(neg.playerMax)}`;
      if (oTxt && neg.oppMax) oTxt.textContent = `${root.GameUI.number(neg.oppHp)}/${root.GameUI.number(neg.oppMax)}`;
      if (neg.round && neg.round !== lastNegRound) {
        lastNegRound = neg.round;
        audio()?.playSfx('clash', 0.72);
        const lines = root.NegotiateUI?.battleLines || [];
        const line = lines[Math.min(lines.length - 1, Math.max(0, neg.round - 1))];
        const bub = stage.querySelector('[data-neg-bubble]');
        if (bub && line) {
          bub.className = `r46-battle-bubble is-${line.side} is-pop`;
          bub.innerHTML = `<strong>${line.side === 'hero' ? (s.name || '云知意') : '隔壁摊主'}</strong><p>${line.text}</p>`;
        }
        const titleEl = stage.querySelector('.acq30-title');
        if (titleEl) titleEl.textContent = `第${neg.round}回合`;
        const du = stage.querySelector('.acq30-canvas');
        if (du) {
          du.classList.remove('is-hit');
          void du.offsetWidth;
          du.classList.add('is-hit');
        }
      }
    } else {
      lastNegRound = 0;
    }
  }

  // Hide developer review bar by default for clean boss pitch mode (unlock with ?dev=1 or double-Tab)
  function applyPitchChrome() {
    const params = new URLSearchParams(location.search);
    if (!params.has('dev') && !root.Acceptance?.active) {
      document.body.classList.add('pitch-clean-mode');
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', applyPitchChrome, { once: true });
  else applyPitchChrome();

  root.PitchPolish = Object.freeze({ build: '20261207-r46', onFrame });
})(globalThis);
