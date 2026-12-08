(function (root) {
  'use strict';

  // r59: Full multi-phase cooking animations for ALL 4 food-stall categories.
  // Station 1 (BBQ): keeps r35 Gemini art + Zhuixu 181-frame choreography, enhanced with smooth 60fps interpolation.
  // Station 2 (Drinks): 冰镇酸梅汤 / 桂花桃胶甘露 — bowls slide under barrel spigot to fill directly from tap + ice tongs + osmanthus spoon.
  // Station 3 (Griddle Noodles): 铁板葱油炒面 / 铁板三鲜炒面 — sizzling raw->cooked mound stays directly on iron griddle (shrinking as stock is served) + spatula & chopsticks toss + oil cruet.
  // Station 4 (Brick Oven Pastries): 桂花梅花酥 / 金丝蛋黄酥 — oven peel load + hearth glow & dough rise + golden egg-wash brush + honey spoon.

  const ASSET_BASE = 'assets/cooking-anim-r59/';
  const asset = (name) => ASSET_BASE + name + '.webp';

  const DISH_MAP = Object.freeze({
    100102: { type: 2, slug: 'plum-soup', label: '冰镇酸梅汤' },
    100106: { type: 2, slug: 'peach-gum', label: '桂花桃胶甘露' },
    100103: { type: 3, slug: 'scallion-noodles', label: '铁板葱油炒面' },
    100107: { type: 3, slug: 'seafood-noodles', label: '铁板三鲜炒面' },
    100104: { type: 4, slug: 'plum-pastry', label: '桂花梅花酥' },
    100108: { type: 4, slug: 'egg-yolk-puff', label: '金丝蛋黄酥' }
  });

  const PRELOAD_FILES = [
    'food-plum-soup-cooked', 'food-plum-soup-raw',
    'food-peach-gum-cooked', 'food-peach-gum-raw',
    'food-scallion-noodles-cooked', 'food-scallion-noodles-raw',
    'food-seafood-noodles-cooked', 'food-seafood-noodles-raw',
    'food-plum-pastry-cooked', 'food-plum-pastry-raw',
    'food-egg-yolk-puff-cooked', 'food-egg-yolk-puff-raw',
    'tool-ice-tongs', 'tool-garnish-spoon',
    'tool-iron-spatula', 'tool-cooking-chopsticks', 'tool-oil-bottle',
    'tool-oven-peel', 'tool-egg-brush', 'tool-honey-spoon'
  ];

  if (typeof Image !== 'undefined' && !document.body.classList.contains('mobile-share')) {
    root.__r59CookingPreload = PRELOAD_FILES.map((n) => {
      const im = new Image();
      im.src = asset(n);
      return im;
    });
  }

  const clamp01 = (v) => Math.max(0, Math.min(1, v));
  const lerp = (a, b, t) => a + (b - a) * clamp01(t);
  const smoothstep = (e0, e1, x) => {
    const t = clamp01((x - e0) / Math.max(1e-5, e1 - e0));
    return t * t * (3 - 2 * t);
  };

  function setImgSrc(el, src) {
    if (el && el.getAttribute('src') !== src) el.src = src;
  }

  // ==========================================================================
  // STATION 2: Drinks (冰镇酸梅汤 / 桂花桃胶甘露) — poured directly from barrel spigot!
  // ==========================================================================
  const SPIGOT_BOWL_POS = { x: 42.5, y: 66.5 }; // Bowl centered directly beneath barrel faucet nozzle (53.5%, 61.5%)
  const DRINK_SLOTS = [
    { x: 60, y: 50 },
    { x: 80, y: 50 },
    { x: 46, y: 73 },
    { x: 64, y: 73 },
    { x: 82, y: 73 }
  ];

  const DRINK_PHASES = [
    { name: '备盏接汤', start: 0.0, end: 0.55 },
    { name: '启栓接汤', start: 0.55, end: 4.05 },
    { name: '夹冰镇凉', start: 4.05, end: 4.95 },
    { name: '点花撒料', start: 4.95, end: 5.65 },
    { name: '满盏出餐', start: 5.65, end: 6.01 }
  ];

  function updateDrinks(ws, layer, g, c, stock, p, t) {
    const cfg = DISH_MAP[g.id];
    if (!cfg) return;
    layer.classList.add('r59-station', 'r59-drinks');
    layer.classList.toggle('is-peach-gum', g.id === 100106);

    // Hide legacy r35 gradient bar if created
    const oldStream = layer.querySelector('.r35-pour-stream');
    if (oldStream) oldStream.hidden = true;

    const cookedSrc = asset(`food-${cfg.slug}-cooked`);
    const rawSrc = asset(`food-${cfg.slug}-raw`);
    const units = [...layer.querySelectorAll('.stall-food-unit')];

    for (const unit of units) {
      const cooked = unit.querySelector('.stall-food');
      if (cooked) setImgSrc(cooked, cookedSrc);
      let raw = unit.querySelector('.r59-food-raw');
      if (!raw) {
        raw = document.createElement('img');
        raw.className = 'r59-food-raw';
        raw.alt = '';
        raw.draggable = false;
        unit.prepend(raw);
      }
      setImgSrc(raw, rawSrc);
    }

    // Create dedicated tools (ice tongs + garnish spoon; NO ladle — liquid pours straight from barrel spigot!)
    let tools = layer.querySelector('.r59-tools');
    if (!tools) {
      tools = document.createElement('span');
      tools.className = 'r59-tools';
      tools.setAttribute('aria-hidden', 'true');
      tools.innerHTML = [
        `<img class="r59-tool r59-tool-tongs" src="${asset('tool-ice-tongs')}" alt="" draggable="false" hidden>`,
        `<img class="r59-tool r59-tool-garnish" src="${asset('tool-garnish-spoon')}" alt="" draggable="false" hidden>`
      ].join('');
      layer.append(tools);
    }

    let fx = layer.querySelector('.r59-fx-layer');
    if (!fx) {
      fx = document.createElement('span');
      fx.className = 'r59-fx-layer';
      fx.setAttribute('aria-hidden', 'true');
      fx.innerHTML = [
        '<i class="r59-spigot-pulse" hidden></i>',
        '<i class="r59-drink-stream" hidden></i>',
        '<i class="r59-drink-splash" hidden></i>',
        '<i class="r59-chill-mote m0" hidden></i>',
        '<i class="r59-chill-mote m1" hidden></i>',
        '<i class="r59-chill-mote m2" hidden></i>',
        '<i class="r59-osmanthus-mote o0" hidden></i>',
        '<i class="r59-osmanthus-mote o1" hidden></i>',
        '<i class="r59-osmanthus-mote o2" hidden></i>'
      ].join('');
      layer.append(fx);
    }

    const tongs = tools.querySelector('.r59-tool-tongs');
    const garnish = tools.querySelector('.r59-tool-garnish');
    const spigotPulse = fx.querySelector('.r59-spigot-pulse');
    const stream = fx.querySelector('.r59-drink-stream');
    const splash = fx.querySelector('.r59-drink-splash');
    const chills = [...fx.querySelectorAll('.r59-chill-mote')];
    const osms = [...fx.querySelectorAll('.r59-osmanthus-mote')];

    if (!c) {
      tongs.hidden = true;
      garnish.hidden = true;
      spigotPulse.hidden = true;
      stream.hidden = true;
      splash.hidden = true;
      chills.forEach((m) => (m.hidden = true));
      osms.forEach((m) => (m.hidden = true));
      units.forEach((unit, i) => {
        unit.classList.toggle('is-empty-slot', i >= stock);
        unit.classList.remove('is-under-spigot');
        unit.style.left = '';
        unit.style.top = '';
        unit.style.opacity = '1';
        unit.style.transform = '';
        const cooked = unit.querySelector('.stall-food');
        const raw = unit.querySelector('.r59-food-raw');
        if (cooked) { cooked.style.opacity = '1'; cooked.style.clipPath = ''; }
        if (raw) raw.style.opacity = '0';
      });
      delete ws.dataset.motionStage;
      delete ws.dataset.r59Frame;
      ws.dataset.motionSource = 'r59-drinks';
      return;
    }

    const phase = p * 6;
    const stageObj = DRINK_PHASES.find((x) => phase >= x.start && phase < x.end) || DRINK_PHASES[DRINK_PHASES.length - 1];
    ws.dataset.motionSource = 'r59-drinks';
    ws.dataset.motionStage = stageObj.name;
    ws.dataset.r59Frame = String(Math.min(180, Math.round(p * 180)));

    const pourStart = 0.55, pourEnd = 4.05, perCup = (pourEnd - pourStart) / 5;
    let spigotOpen = false;

    // 1. Move each bowl sequentially under the barrel spigot, fill from tap, then slide into its resting counter slot!
    units.forEach((unit, i) => {
      const slot = DRINK_SLOTS[i];
      const cooked = unit.querySelector('.stall-food');
      const raw = unit.querySelector('.r59-food-raw');
      const cupStart = pourStart + i * perCup;
      const cupEnd = cupStart + perCup;

      let posX = slot.x;
      let posY = slot.y;
      let opacity = 1;
      let scale = 1;
      let bumpY = 0;
      let fill = 0;
      let underSpigot = false;

      if (phase < pourStart) {
        // Phase 0: bowl 0 slides into position directly under the barrel spigot; remaining empty bowls wait neatly queued at their slots
        if (i === 0) {
          const u = smoothstep(0.0, pourStart, phase);
          posX = lerp(slot.x + 8, SPIGOT_BOWL_POS.x, u);
          posY = lerp(slot.y + 4, SPIGOT_BOWL_POS.y, u);
          opacity = smoothstep(0.0, 0.25, phase);
          scale = lerp(0.84, 1.04, u);
          underSpigot = true;
        } else {
          // Remaining empty bowls appear quietly waiting on the counter
          const appear = smoothstep(0.12 + (i - 1) * 0.08, 0.42 + (i - 1) * 0.08, phase);
          opacity = appear * 0.85;
          scale = lerp(0.82, 0.94, appear);
        }
        fill = 0;
      } else if (phase < cupStart) {
        // Waiting empty in its counter slot until its turn under the barrel tap
        fill = 0;
        opacity = 0.88;
        scale = 0.94;
      } else if (phase < cupEnd) {
        // Active bowl being filled directly from the barrel spigot!
        const local = (phase - cupStart) / perCup;
        underSpigot = true;
        if (local < 0.14) {
          // Slide empty bowl from waiting slot under the barrel faucet
          const u = smoothstep(0.0, 0.14, local);
          posX = lerp(slot.x, SPIGOT_BOWL_POS.x, u);
          posY = lerp(slot.y, SPIGOT_BOWL_POS.y, u);
          scale = lerp(0.94, 1.05, u);
          fill = 0;
        } else if (local < 0.78) {
          // Hold steadily under the barrel spigot while drink streams in and rises to brim!
          spigotOpen = true;
          posX = SPIGOT_BOWL_POS.x;
          posY = SPIGOT_BOWL_POS.y;
          scale = 1.05;
          fill = clamp01((local - 0.14) / (0.78 - 0.14));
          bumpY = Math.sin(t * 24) * 0.7;
        } else {
          // Slide full bowl smoothly out from under the spigot into its final counter slot!
          const u = smoothstep(0.78, 1.0, local);
          posX = lerp(SPIGOT_BOWL_POS.x, slot.x, u);
          posY = lerp(SPIGOT_BOWL_POS.y, slot.y, u);
          scale = lerp(1.05, 1.0, u);
          fill = 1;
        }
      } else {
        // Already filled from the barrel and parked in its counter slot
        fill = 1;
        // Subtle bounce when ice drops onto cup i during Phase 3 (4.05..4.95)
        const iceCupT = (phase - 4.05) / ((4.95 - 4.05) / 5) - i;
        if (iceCupT > 0 && iceCupT < 1) bumpY = Math.sin(iceCupT * Math.PI) * 2.5;
        if (phase >= 5.65) scale = 1 + Math.sin(clamp01((phase - 5.65) / 0.35) * Math.PI) * 0.08;
      }

      unit.classList.remove('is-empty-slot');
      unit.classList.toggle('is-under-spigot', underSpigot);
      unit.style.left = posX.toFixed(2) + '%';
      unit.style.top = posY.toFixed(2) + '%';
      unit.style.opacity = String(opacity);
      unit.style.transform = `translateY(${bumpY.toFixed(2)}px) scale(${scale.toFixed(3)})`;

      if (raw) raw.style.opacity = String(1 - smoothstep(0.78, 1, fill));
      if (cooked) {
        if (fill <= 0.01) {
          cooked.style.opacity = '0';
          cooked.style.clipPath = 'inset(100% 0 0 0)';
        } else if (fill >= 0.99) {
          cooked.style.opacity = '1';
          cooked.style.clipPath = '';
        } else {
          const topInset = lerp(66, 0, fill);
          cooked.style.opacity = String(Math.min(1, 0.4 + fill * 0.7));
          cooked.style.clipPath = `inset(${topInset.toFixed(1)}% 0 0 0)`;
        }
      }
    });

    // 2. Barrel spigot liquid jet + valve glow + surface ripple while spigotOpen
    spigotPulse.hidden = !spigotOpen;
    stream.hidden = !spigotOpen;
    splash.hidden = !spigotOpen;
    if (spigotOpen) {
      spigotPulse.style.opacity = String(0.65 + Math.sin(t * 22) * 0.25);
      const sx = 0.82 + Math.sin(t * 32) * 0.22;
      stream.style.transform = `scaleX(${sx.toFixed(2)})`;
      const spCycle = (t * 5.2) % 1;
      splash.style.transform = `translate(-50%,-50%) scale(${(0.55 + spCycle * 0.8).toFixed(2)})`;
      splash.style.opacity = String(Math.max(0, 1 - spCycle * 0.85));
    }

    // 3. Bamboo ice tongs + frost motes (4.05 .. 4.95)
    const icing = phase >= 4.05 && phase < 4.95;
    tongs.hidden = !icing;
    if (icing) {
      const fIdx = ((phase - 4.05) / (4.95 - 4.05)) * 5;
      const idx = Math.min(4, Math.floor(fIdx));
      const local = fIdx - idx;
      const cur = DRINK_SLOTS[idx];
      const next = DRINK_SLOTS[Math.min(4, idx + 1)];
      const tx = lerp(cur.x, next.x, smoothstep(0.65, 1, local));
      const ty = lerp(cur.y, next.y, smoothstep(0.65, 1, local));
      const dip = Math.sin(local * Math.PI) * 9;
      tongs.style.left = (tx + 3) + '%';
      tongs.style.top = (ty - 26 + dip) + '%';
      tongs.style.transform = `rotate(${(-10 + Math.sin(local * Math.PI) * 14).toFixed(1)}deg)`;
      chills.forEach((m, k) => {
        m.hidden = false;
        const a = ((t * 4.5 + k * 0.33) % 1);
        m.style.left = (cur.x + 8 + (k - 1) * 7) + '%';
        m.style.top = (cur.y + 8 - a * 18) + '%';
        m.style.opacity = String(Math.sin(a * Math.PI));
        m.style.transform = `scale(${(0.7 + a * 0.6).toFixed(2)})`;
      });
    } else {
      chills.forEach((m) => (m.hidden = true));
    }

    // 4. Garnish spoon + osmanthus sparkle motes (4.95 .. 5.65)
    const garnishing = phase >= 4.95 && phase < 5.65;
    garnish.hidden = !garnishing;
    if (garnishing) {
      const u = clamp01((phase - 4.95) / (5.65 - 4.95));
      const gx = lerp(46, 82, u);
      const gy = 30 + Math.sin(u * Math.PI * 3) * 11;
      garnish.style.left = gx + '%';
      garnish.style.top = gy + '%';
      garnish.style.transform = `rotate(${(-16 + Math.sin(t * 28) * 11).toFixed(1)}deg)`;
      osms.forEach((m, k) => {
        m.hidden = false;
        const a = ((t * 5.2 + k * 0.34) % 1);
        m.style.left = (gx + 2 + (k - 1) * 6) + '%';
        m.style.top = (gy + 22 + a * 20) + '%';
        m.style.opacity = String(Math.sin(a * Math.PI));
      });
    } else {
      osms.forEach((m) => (m.hidden = true));
    }
  }

  // ==========================================================================
  // STATION 3: Griddle Noodles (铁板葱油炒面 / 铁板三鲜炒面) — stays right on the iron griddle!
  // ==========================================================================
  const NOODLE_PHASES = [
    { name: '热油下锅', start: 0.0, end: 0.75 },
    { name: '淋油增香', start: 0.75, end: 1.55 },
    { name: '铲箸翻炒', start: 1.55, end: 2.95 },
    { name: '猛火抛面', start: 2.95, end: 4.20 },
    { name: '泼酱收汁', start: 4.20, end: 5.20 },
    { name: '拢面保热', start: 5.20, end: 6.01 }
  ];

  const NOODLE_STOCK_SCALE = [0, 0.58, 0.70, 0.81, 0.91, 1.0];

  function updateNoodles(ws, layer, g, c, stock, p, t) {
    const cfg = DISH_MAP[g.id];
    if (!cfg) return;
    layer.classList.add('r59-station', 'r59-noodles');

    const cookedSrc = asset(`food-${cfg.slug}-cooked`);
    const rawSrc = asset(`food-${cfg.slug}-raw`);

    // Remove legacy bowl container if present
    const oldBowls = layer.querySelector('.r59-noodle-bowls');
    if (oldBowls) oldBowls.remove();

    // Ensure central sizzling noodle mound exists
    let mound = layer.querySelector('.r59-noodle-mound');
    if (!mound) {
      mound = document.createElement('span');
      mound.className = 'r59-noodle-mound';
      mound.setAttribute('aria-hidden', 'true');
      mound.innerHTML = '<img class="r59-mound-cooked" alt="" draggable="false"><img class="r59-mound-raw" alt="" draggable="false">';
      layer.append(mound);
    }
    const moundCooked = mound.querySelector('.r59-mound-cooked');
    const moundRaw = mound.querySelector('.r59-mound-raw');
    setImgSrc(moundCooked, cookedSrc);
    setImgSrc(moundRaw, rawSrc);

    // Ensure tools & FX exist
    let tools = layer.querySelector('.r59-tools');
    if (!tools) {
      tools = document.createElement('span');
      tools.className = 'r59-tools';
      tools.setAttribute('aria-hidden', 'true');
      tools.innerHTML = [
        `<img class="r59-tool r59-tool-spatula" src="${asset('tool-iron-spatula')}" alt="" draggable="false" hidden>`,
        `<img class="r59-tool r59-tool-chopsticks" src="${asset('tool-cooking-chopsticks')}" alt="" draggable="false" hidden>`,
        `<img class="r59-tool r59-tool-oil" src="${asset('tool-oil-bottle')}" alt="" draggable="false" hidden>`
      ].join('');
      layer.append(tools);
    }

    let fx = layer.querySelector('.r59-fx-layer');
    if (!fx) {
      fx = document.createElement('span');
      fx.className = 'r59-fx-layer';
      fx.setAttribute('aria-hidden', 'true');
      fx.innerHTML = [
        '<i class="r59-griddle-heat" hidden></i>',
        '<i class="r59-oil-stream" hidden></i>',
        '<i class="r59-sizzle-spark s0" hidden></i>',
        '<i class="r59-sizzle-spark s1" hidden></i>',
        '<i class="r59-sizzle-spark s2" hidden></i>',
        '<i class="r59-steam-wisp w0" hidden></i>',
        '<i class="r59-steam-wisp w1" hidden></i>'
      ].join('');
      layer.append(fx);
    }

    const spatula = tools.querySelector('.r59-tool-spatula');
    const chopsticks = tools.querySelector('.r59-tool-chopsticks');
    const oil = tools.querySelector('.r59-tool-oil');
    const heat = fx.querySelector('.r59-griddle-heat');
    const oilStream = fx.querySelector('.r59-oil-stream');
    const sparks = [...fx.querySelectorAll('.r59-sizzle-spark')];
    const steams = [...fx.querySelectorAll('.r59-steam-wisp')];

    if (!c) {
      spatula.hidden = true;
      chopsticks.hidden = true;
      oil.hidden = true;
      oilStream.hidden = true;
      sparks.forEach((s) => (s.hidden = true));

      const clampedStock = Math.min(5, Math.max(0, stock || 0));
      if (clampedStock <= 0) {
        mound.hidden = true;
        heat.hidden = true;
        steams.forEach((s) => (s.hidden = true));
      } else {
        // Sizzling cooked noodle pile stays directly on the iron griddle, shrinking proportionally as portions are served (5 -> 1)
        const sc = NOODLE_STOCK_SCALE[clampedStock];
        mound.hidden = false;
        mound.style.opacity = '1';
        mound.style.transform = `translate(-50%,-50%) scale(${sc.toFixed(2)})`;
        moundRaw.style.opacity = '0';
        heat.hidden = false;
        heat.style.opacity = '0.24';
        steams.forEach((st, k) => {
          st.hidden = false;
          st.style.left = (40 + k * 22) + '%';
          st.style.top = (16 + k * 4) + '%';
          st.style.opacity = '0.42';
          st.style.transform = 'scale(0.95)';
        });
      }
      delete ws.dataset.motionStage;
      delete ws.dataset.r59Frame;
      ws.dataset.motionSource = 'r59-noodles';
      return;
    }

    const phase = p * 6;
    const stageObj = NOODLE_PHASES.find((x) => phase >= x.start && phase < x.end) || NOODLE_PHASES[NOODLE_PHASES.length - 1];
    ws.dataset.motionSource = 'r59-noodles';
    ws.dataset.motionStage = stageObj.name;
    ws.dataset.r59Frame = String(Math.min(180, Math.round(p * 180)));

    // Heat glow on hot griddle
    heat.hidden = false;
    heat.style.opacity = String(0.45 + Math.sin(t * 14) * 0.22 + (phase > 1.55 && phase < 4.5 ? 0.25 : 0));

    // Raw -> cooked smooth crossfade across phases 1..4
    const cookedRatio = smoothstep(0.18, 0.78, p);
    moundRaw.style.opacity = String(1 - cookedRatio);

    // Noodle mound stays continuously on the iron griddle through all 6 phases!
    mound.hidden = false;
    mound.style.opacity = '1';
    let mx = 0, my = 0, mr = 0, sx = 1, sy = 1;
    if (phase < 0.75) {
      // Drop onto griddle with soft squash
      const u = clamp01(phase / 0.75);
      my = -24 * Math.pow(1 - u, 2);
      const land = Math.sin(clamp01((u - 0.55) / 0.45) * Math.PI);
      sx = 1 + land * 0.08;
      sy = 1 - land * 0.07;
    } else if (phase >= 1.55 && phase < 4.20) {
      // Lively stir-fry & toss!
      const energy = phase >= 2.95 ? 1.35 : 0.9;
      const wave = Math.sin(t * 16);
      const lift = Math.max(0, Math.sin(t * 11));
      mx = wave * 5.5 * energy;
      my = -lift * 11 * energy;
      mr = wave * 5.5 * energy;
      sx = 1 - lift * 0.05;
      sy = 1 + lift * 0.09;
    } else if (phase >= 4.20 && phase < 5.20) {
      // Glaze fold
      const wave = Math.sin(t * 12);
      mx = wave * 3;
      my = -Math.abs(wave) * 3.5;
      mr = wave * 3;
    } else if (phase >= 5.20) {
      // Neat gather & settle right on the hot iron plate!
      const u = clamp01((phase - 5.20) / 0.80);
      const settle = Math.sin(u * Math.PI);
      sx = 1 - settle * 0.04;
      sy = 1 + settle * 0.05;
      my = -settle * 2.5;
    }
    mound.style.transform = `translate(-50%,-50%) translate(${mx.toFixed(1)}px,${my.toFixed(1)}px) rotate(${mr.toFixed(1)}deg) scale(${sx.toFixed(3)},${sy.toFixed(3)})`;

    // Oil cruet (Phase 1: 0.75..1.55 AND Phase 4: 4.20..5.20)
    const oiling1 = phase >= 0.75 && phase < 1.55;
    const oiling2 = phase >= 4.20 && phase < 5.20;
    const oiling = oiling1 || oiling2;
    oil.hidden = !oiling;
    oilStream.hidden = !oiling;
    if (oiling) {
      const u = oiling1 ? (phase - 0.75) / 0.80 : (phase - 4.20) / 1.0;
      const ox = lerp(34, 62, u);
      const oy = -14 + Math.sin(u * Math.PI * 2) * 5;
      oil.style.left = ox + '%';
      oil.style.top = oy + '%';
      oil.style.transform = `rotate(${(-22 - Math.sin(u * Math.PI) * 14).toFixed(1)}deg)`;

      oilStream.style.left = (ox + 1.5) + '%';
      oilStream.style.top = (oy + 30) + '%';
      oilStream.style.transform = `rotate(12deg) scaleX(${(0.85 + Math.sin(t * 30) * 0.25).toFixed(2)})`;
      oilStream.style.opacity = String(Math.sin(clamp01(u) * Math.PI));
    }

    // Iron spatula (left) & bamboo chopsticks (right) during stir-fry & final neat gather (1.55..5.85)
    const tossing = phase >= 1.55 && phase < 4.30;
    const gathering = phase >= 4.30 && phase < 5.85;
    spatula.hidden = !(tossing || gathering);
    chopsticks.hidden = !tossing;
    if (tossing) {
      const high = phase >= 2.95;
      const freq = high ? 16 : 11;
      const w1 = Math.sin(t * freq);
      const w2 = Math.cos(t * freq);
      spatula.style.left = (15 + w1 * 11) + '%';
      spatula.style.top = (2 - Math.max(0, w1) * (high ? 18 : 11)) + '%';
      spatula.style.transform = `rotate(${(-10 + w1 * (high ? 24 : 16)).toFixed(1)}deg)`;

      chopsticks.style.left = (50 - w2 * 10) + '%';
      chopsticks.style.top = (-6 - Math.max(0, -w2) * (high ? 20 : 12)) + '%';
      chopsticks.style.transform = `rotate(${(8 - w2 * (high ? 22 : 14)).toFixed(1)}deg)`;
    } else if (gathering) {
      const u = clamp01((phase - 4.30) / 1.55);
      spatula.style.left = lerp(14, 34, Math.sin(u * Math.PI)) + '%';
      spatula.style.top = '10%';
      spatula.style.transform = `rotate(${lerp(-18, 12, Math.sin(u * Math.PI)).toFixed(1)}deg)`;
    }

    // Sizzling oil sparks & wok-hei steam wisps
    const sizzling = phase >= 1.2 && phase < 5.4;
    sparks.forEach((sp, k) => {
      sp.hidden = !sizzling;
      if (!sizzling) return;
      const a = ((t * 3.8 + k * 0.33) % 1);
      const baseX = [34, 52, 68][k];
      sp.style.left = (baseX + (k - 1) * a * 12) + '%';
      sp.style.top = (44 - a * 34) + '%';
      sp.style.opacity = String(Math.sin(a * Math.PI));
      sp.style.transform = `scale(${(0.7 + a * 0.6).toFixed(2)})`;
    });
    steams.forEach((st, k) => {
      st.hidden = phase < 0.85;
      if (st.hidden) return;
      const a = ((t * 1.9 + k * 0.5) % 1);
      st.style.left = (38 + k * 24) + '%';
      st.style.top = (24 - a * 30) + '%';
      st.style.opacity = String(Math.sin(a * Math.PI) * 0.7);
      st.style.transform = `scale(${(0.8 + a * 0.6).toFixed(2)})`;
    });
  }

  // ==========================================================================
  // STATION 4: Brick Pastry Oven (桂花梅花酥 / 金丝蛋黄酥)
  // ==========================================================================
  const OVEN_PHASES = [
    { name: '生坯入炉', start: 0.0, end: 0.95 },
    { name: '炭火初烘', start: 0.95, end: 2.35 },
    { name: '刷釉上色', start: 2.35, end: 3.60 },
    { name: '猛火起酥', start: 3.60, end: 4.75 },
    { name: '点蜜撒香', start: 4.75, end: 5.55 },
    { name: '金酥出炉', start: 5.55, end: 6.01 }
  ];

  function updateOven(ws, layer, g, c, stock, p, t) {
    const cfg = DISH_MAP[g.id];
    if (!cfg) return;
    layer.classList.add('r59-station', 'r59-oven');

    const cookedSrc = asset(`food-${cfg.slug}-cooked`);
    const rawSrc = asset(`food-${cfg.slug}-raw`);
    const units = [...layer.querySelectorAll('.stall-food-unit')];

    for (const unit of units) {
      const cooked = unit.querySelector('.stall-food');
      if (cooked) setImgSrc(cooked, cookedSrc);
      let raw = unit.querySelector('.r59-food-raw');
      if (!raw) {
        raw = document.createElement('img');
        raw.className = 'r59-food-raw';
        raw.alt = '';
        raw.draggable = false;
        unit.append(raw);
      }
      setImgSrc(raw, rawSrc);
    }

    let tools = layer.querySelector('.r59-tools');
    if (!tools) {
      tools = document.createElement('span');
      tools.className = 'r59-tools';
      tools.setAttribute('aria-hidden', 'true');
      tools.innerHTML = [
        `<img class="r59-tool r59-tool-peel" src="${asset('tool-oven-peel')}" alt="" draggable="false" hidden>`,
        `<img class="r59-tool r59-tool-egg-brush" src="${asset('tool-egg-brush')}" alt="" draggable="false" hidden>`,
        `<img class="r59-tool r59-tool-honey-spoon" src="${asset('tool-honey-spoon')}" alt="" draggable="false" hidden>`
      ].join('');
      layer.append(tools);
    }

    let fx = layer.querySelector('.r59-fx-layer');
    if (!fx) {
      fx = document.createElement('span');
      fx.className = 'r59-fx-layer';
      fx.setAttribute('aria-hidden', 'true');
      fx.innerHTML = [
        '<i class="r59-oven-hearth-glow" hidden></i>',
        '<i class="r59-oven-arch-glow" hidden></i>',
        '<i class="r59-honey-sparkle h0" hidden></i>',
        '<i class="r59-honey-sparkle h1" hidden></i>',
        '<i class="r59-honey-sparkle h2" hidden></i>',
        '<i class="r59-steam-wisp w0" hidden></i>',
        '<i class="r59-steam-wisp w1" hidden></i>'
      ].join('');
      layer.append(fx);
    }

    const peel = tools.querySelector('.r59-tool-peel');
    const eggBrush = tools.querySelector('.r59-tool-egg-brush');
    const honeySpoon = tools.querySelector('.r59-tool-honey-spoon');
    const hearthGlow = fx.querySelector('.r59-oven-hearth-glow');
    const archGlow = fx.querySelector('.r59-oven-arch-glow');
    const sparkles = [...fx.querySelectorAll('.r59-honey-sparkle')];
    const steams = [...fx.querySelectorAll('.r59-steam-wisp')];

    if (!c) {
      peel.hidden = true;
      eggBrush.hidden = true;
      honeySpoon.hidden = true;
      hearthGlow.hidden = stock <= 0;
      if (stock > 0) hearthGlow.style.opacity = '0.28';
      archGlow.hidden = true;
      sparkles.forEach((s) => (s.hidden = true));
      steams.forEach((s) => (s.hidden = true));
      units.forEach((unit, i) => {
        unit.classList.toggle('is-empty-slot', i >= stock);
        unit.style.opacity = '1';
        unit.style.transform = '';
        const raw = unit.querySelector('.r59-food-raw');
        if (raw) raw.style.opacity = '0';
      });
      delete ws.dataset.motionStage;
      delete ws.dataset.r59Frame;
      ws.dataset.motionSource = 'r59-oven';
      return;
    }

    const phase = p * 6;
    const stageObj = OVEN_PHASES.find((x) => phase >= x.start && phase < x.end) || OVEN_PHASES[OVEN_PHASES.length - 1];
    ws.dataset.motionSource = 'r59-oven';
    ws.dataset.motionStage = stageObj.name;
    ws.dataset.r59Frame = String(Math.min(180, Math.round(p * 180)));

    // Hearth charcoal fire & upper oven arch glow intensify during baking
    hearthGlow.hidden = false;
    archGlow.hidden = false;
    const heatPeak = phase >= 3.5 && phase < 5.0 ? 1.0 : phase >= 0.95 ? 0.72 : 0.35;
    const flicker = Math.sin(t * 16) * 0.14 + Math.cos(t * 23) * 0.08;
    hearthGlow.style.opacity = String(clamp01(heatPeak + flicker));
    hearthGlow.style.transform = `scale(${(0.95 + heatPeak * 0.1 + flicker * 0.25).toFixed(3)})`;
    archGlow.style.opacity = String(clamp01((heatPeak - 0.15) + flicker * 0.8));

    // Raw -> golden baked crossfade (starts softly at 0.22, intensifies during glaze & high bake, done by 0.82)
    const bakeColor = smoothstep(0.22, 0.80, p);

    // 5 pastries: slide in on peel -> puff up -> bake golden -> finish bounce
    units.forEach((unit, i) => {
      unit.classList.remove('is-empty-slot');
      const loadT = smoothstep(i * 0.08, i * 0.08 + 0.45, phase);
      const slideX = (1 - loadT) * -28;
      const slideY = (1 - loadT) * 14;
      // Dough rises & puffs smoothly from 0.82 -> 1.03 -> 1.00
      const puff = lerp(0.82, 1.0, smoothstep(0.95, 4.6, phase));
      const finishPop = phase >= 5.55 ? Math.sin(clamp01((phase - 5.55) / 0.45) * Math.PI) * 0.06 : 0;
      const warmBob = phase >= 1.0 && phase < 5.4 ? Math.sin(t * 6 + i * 0.9) * -1.1 : 0;

      unit.style.opacity = String(loadT);
      unit.style.transform = `translate(${slideX.toFixed(1)}px,${(slideY + warmBob).toFixed(1)}px) scale(${(puff + finishPop).toFixed(3)})`;
      const raw = unit.querySelector('.r59-food-raw');
      if (raw) raw.style.opacity = String(1 - bakeColor);
    });

    // 1. Baker's oven peel (Phase 0: loading raw dough 0..0.95, Phase 5: checking finished tray 5.55..6.0)
    const peelIn = phase < 0.95;
    const peelOut = phase >= 5.55;
    peel.hidden = !(peelIn || peelOut);
    if (peelIn) {
      const u = phase / 0.95;
      const thrust = Math.sin(u * Math.PI);
      peel.style.left = lerp(-18, 14, thrust) + '%';
      peel.style.top = lerp(52, 42, thrust) + '%';
      peel.style.transform = `rotate(${lerp(-14, 4, thrust).toFixed(1)}deg)`;
    } else if (peelOut) {
      const u = clamp01((phase - 5.55) / 0.45);
      const thrust = Math.sin(u * Math.PI);
      peel.style.left = lerp(-16, 12, thrust) + '%';
      peel.style.top = lerp(52, 43, thrust) + '%';
      peel.style.transform = `rotate(${lerp(-10, 6, thrust).toFixed(1)}deg)`;
    }

    // 2. Golden egg-wash glaze brush (Phase 2: 2.35..3.60)
    const brushing = phase >= 2.35 && phase < 3.60;
    eggBrush.hidden = !brushing;
    if (brushing) {
      const u = (phase - 2.35) / (3.60 - 2.35);
      const bx = lerp(24, 62, u);
      const by = 30 + Math.sin(u * Math.PI * 3) * 8;
      eggBrush.style.left = bx + '%';
      eggBrush.style.top = by + '%';
      eggBrush.style.transform = `rotate(${(Math.sin(t * 24) * 14 - 8).toFixed(1)}deg)`;
    }

    // 3. Osmanthus honey spoon + golden sparkles (Phase 4: 4.75..5.55)
    const honeying = phase >= 4.75 && phase < 5.55;
    honeySpoon.hidden = !honeying;
    if (honeying) {
      const u = (phase - 4.75) / (5.55 - 4.75);
      const hx = lerp(26, 62, u);
      const hy = 28 + Math.sin(u * Math.PI * 2) * 7;
      honeySpoon.style.left = hx + '%';
      honeySpoon.style.top = hy + '%';
      honeySpoon.style.transform = `rotate(${(-14 + Math.sin(t * 20) * 11).toFixed(1)}deg)`;
      sparkles.forEach((sp, k) => {
        sp.hidden = false;
        const a = ((t * 4.8 + k * 0.33) % 1);
        sp.style.left = (hx + 2 + (k - 1) * 7) + '%';
        sp.style.top = (hy + 14 + a * 12) + '%';
        sp.style.opacity = String(Math.sin(a * Math.PI));
        sp.style.transform = `scale(${(0.7 + a * 0.6).toFixed(2)})`;
      });
    } else {
      sparkles.forEach((sp) => (sp.hidden = true));
    }

    // Sweet rising oven steam during bake (2.0..5.8)
    const steaming = phase >= 2.0 && phase < 5.85;
    steams.forEach((st, k) => {
      st.hidden = !steaming;
      if (!steaming) return;
      const a = ((t * 1.6 + k * 0.5) % 1);
      st.style.left = (34 + k * 24) + '%';
      st.style.top = (36 - a * 14) + '%';
      st.style.opacity = String(Math.sin(a * Math.PI) * 0.72);
      st.style.transform = `scale(${(0.8 + a * 0.55).toFixed(2)})`;
    });
  }

  // ==========================================================================
  // Unified ShopUI.update wrapper + smooth 60fps rAF interpolation
  // ==========================================================================
  let lastCtx = null;
  let lastSyncAt = 0;
  let rafId = 0;

  function applyAll(stage, s, M, D, dtExtra = 0) {
    if (!stage || !s || !M) return;
    // Also smoothly interpolate Station 1 BBQ if dtExtra > 0 by temporarily adjusting remaining
    const saved = {};
    if (dtExtra > 0 && s.cooking) {
      for (const [id, c] of Object.entries(s.cooking)) {
        if (c && Number.isFinite(c.remaining)) {
          saved[id] = c.remaining;
          c.remaining = Math.max(0, c.remaining - dtExtra);
        }
      }
    }

    try {
      prevUpdate(stage, s, M, D);

      for (const ws of stage.querySelectorAll('.stall-workstation[data-value]')) {
        const id = +ws.dataset.value;
        const g = M.good(id);
        const layer = ws.querySelector('.stall-layered-cooking:not(.r28-motion)');
        if (!g || !layer) continue;
        const c = s.cooking[id];
        const stock = s.inventory[id] || 0;
        const total = c ? (c.total || c.remaining || 1) : 1;
        const p = c ? clamp01(1 - c.remaining / total) : 1;
        const t = c ? Math.max(0, total - c.remaining) : 0;

        if (g.type === 2) updateDrinks(ws, layer, g, c, stock, p, t);
        else if (g.type === 3) updateNoodles(ws, layer, g, c, stock, p, t);
        else if (g.type === 4) updateOven(ws, layer, g, c, stock, p, t);
      }
    } finally {
      for (const [id, rem] of Object.entries(saved)) {
        if (s.cooking[id]) s.cooking[id].remaining = rem;
      }
    }
  }

  function startSmoothLoop() {
    if (rafId || typeof requestAnimationFrame !== 'function') return;
    const step = (now) => {
      rafId = 0;
      if (!lastCtx) return;
      const { stage, s, M, D } = lastCtx;
      if (s.phase !== 'shop' || !s.cooking || !Object.keys(s.cooking).length) return;
      const dtExtra = Math.min(0.11, Math.max(0, (now - lastSyncAt) / 1000));
      applyAll(stage, s, M, D, dtExtra);
      rafId = requestAnimationFrame(step);
    };
    rafId = requestAnimationFrame(step);
  }

  const prevUpdate = root.ShopUI.update;
  root.ShopUI.update = function (stage, s, M, D) {
    lastCtx = { stage, s, M, D };
    lastSyncAt = typeof performance !== 'undefined' ? performance.now() : Date.now();
    applyAll(stage, s, M, D, 0);
    if (s?.phase === 'shop' && s.cooking && Object.keys(s.cooking).length) {
      startSmoothLoop();
    }
  };

  // Ensure initial frame after full stage re-render has r59 sprites immediately (zero flicker, without mutating frozen PitchPolish)
  const prevRender = root.ShopUI.render;
  root.ShopUI.render = function (ctx) {
    const html = prevRender(ctx);
    if (ctx?.s?.phase === 'shop' && typeof queueMicrotask === 'function') {
      queueMicrotask(() => {
        const stage = typeof document !== 'undefined' ? document.querySelector('#stage') : null;
        if (stage && stage.querySelector('.stall-workstation')) {
          root.ShopUI.update(stage, ctx.s, ctx.M, ctx.D);
        }
      });
    }
    return html;
  };

  root.CookingAnimR59 = Object.freeze({
    build: '20261208-r59',
    dishes: DISH_MAP,
    phases: { 2: DRINK_PHASES, 3: NOODLE_PHASES, 4: OVEN_PHASES }
  });
})(globalThis);
