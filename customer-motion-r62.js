(function (root) {
  'use strict';

  const ROSTER = [
    { id: 'strongman',     name: '石大壮',   review: '扎实管饱，痛快！' },
    { id: 'scholar',       name: '吕子云',   review: '咳…确有几分风味！' },
    { id: 'fan-lady',      name: '喜媒孙婶', review: '手艺真俏，下回带人来！' },
    { id: 'coin-lady',     name: '钱小算',   review: '省柴又省时，值当！' },
    { id: 'landlady',      name: '沈多金',   review: '这回算本夫人捡到宝啦！' },
    { id: 'catboy',        name: '陆狸奴',   review: '橘爷都点头说香了！' },
    { id: 'foodie',        name: '许圆圆',   review: '减肥的事改后天！' },
    { id: 'luckymerchant', name: '赵红运',   review: '满堂红，痛快！' },
    { id: 'trendygranny',  name: '顾霓裳',   review: '带劲，比酒楼还绝！' }
  ];

  const clamp01 = v => Math.max(0, Math.min(1, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeOutCubic = t => 1 - Math.pow(1 - t, 3);
  const easeInOutSine = t => -(Math.cos(Math.PI * t) - 1) / 2;

  // Track which orders already popped their demand bubble or satisfaction review so
  // full stage.innerHTML re-renders NEVER replay entrance animations or cause flashing.
  const poppedBubbles = new Set();
  const poppedReviews = new Set();

  function pruneSet(set, maxSize = 80) {
    if (set.size <= maxSize) return;
    let drop = set.size - maxSize;
    for (const k of set) {
      set.delete(k);
      if (--drop <= 0) break;
    }
  }

  function bubblePopClass(o) {
    if (!o) return '';
    if (o.arrive > 0) {
      poppedBubbles.delete(o.id);
      poppedReviews.delete(o.id);
      return '';
    }
    if (o.done) return '';
    if (poppedBubbles.has(o.id)) return '';
    poppedBubbles.add(o.id);
    pruneSet(poppedBubbles);
    return 'is-bubble-pop';
  }

  function reviewPopClass(o) {
    if (!o || !o.done || (o.feedbackRemaining || 0) <= 0) return '';
    if (poppedReviews.has(o.id)) return '';
    poppedReviews.add(o.id);
    pruneSet(poppedReviews);
    return 'is-review-pop';
  }

  function pickInfo(customerIndex) {
    const idx = Number.isFinite(customerIndex) ? ((Math.floor(customerIndex) % ROSTER.length) + ROSTER.length) % ROSTER.length : 0;
    return ROSTER[idx];
  }

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = a[i]; a[i] = a[j]; a[j] = tmp;
    }
    return a;
  }

  function pickBatchCustomers(prevList, count = 3) {
    const prev = new Set(Array.isArray(prevList) ? prevList : []);
    const all = ROSTER.map((_, i) => i);
    const fresh = shuffle(all.filter(i => !prev.has(i)));
    const fallback = shuffle(all.filter(i => prev.has(i)));
    return fresh.concat(fallback).slice(0, count);
  }

  // Natural side direction for each counter slot so 2D front-facing portraits
  // stroll cleanly along the street without crossing over other waiting customers' faces.
  // slot-0 -> left (-1), slot-2 -> right (+1), slot-1 -> uses order dir (-1 or +1).
  function slotSide(pos, dir) {
    if (pos === 0) return -1;
    if (pos === 2) return 1;
    return dir === 2 ? 1 : -1;
  }

  // Grounded 2D-portrait walk-in / wait / happy-bounce / natural side-stroll walk-out.
  // - Anchored near counter edge (transform-origin: 50% 68%) so characters stay grounded behind the counter.
  // - Never applies scaleX(-1) mirror snaps on static front-facing portraits (keeps props/hairpins consistent).
  function pose(o, dtExtra = 0) {
    const pos = Math.max(0, Math.min(2, o.pos || 0));
    const dir = o.dir === 2 ? 2 : 1;
    const side = slotSide(pos, dir);

    const arriveTotal = Math.max(0.2, o.arriveTotal || (0.65 + pos * 0.15));
    const arrive = Math.max(0, (o.arrive || 0) - dtExtra);

    // 1. WALKING IN: stroll gently from the nearest street side up to the counter
    if (arrive > 0) {
      const p = clamp01(1 - arrive / arriveTotal);
      const u = easeOutCubic(p);
      const travel = pos === 1 ? 195 : 235;
      const dx = lerp(side * travel, 0, u);
      const dy = lerp(-16, 0, u);
      const scale = lerp(0.88, 1.0, u);

      const steps = 4.0;
      const amp = 1 - u * 0.85;
      const phase = p * Math.PI * steps;
      const bobY = -Math.abs(Math.sin(phase)) * 6.5 * amp;
      // Slight subtle lean into walking direction (toward center: -side)
      const lean = -side * 1.15 * amp + Math.sin(phase) * 0.75 * amp;
      const opacity = p < 0.24 ? clamp01(p / 0.24) : 1;
      const zIndex = pos === 1 ? 52 : 55;

      return {
        state: 'arriving',
        dx, dy: dy + bobY, scale, rot: lean, opacity, zIndex,
        bubbleVisible: false,
        bubbleOpacity: 0
      };
    }

    // 2. DONE -> HAPPY BOUNCE -> NATURAL SIDE STROLL WALK-OUT -> DEPARTED
    if (o.done) {
      const fbTotal = Math.max(0.1, o.feedbackTotal || (root.DEMO_PACING?.satisfaction || 0.85));
      const fbRem = Math.max(0, (o.feedbackRemaining || 0) - dtExtra);
      const depTotal = Math.max(0.2, o.departureTotal || (root.DEMO_PACING?.departure || 0.95));
      let depRem = o.departureRemaining || 0;
      if ((o.feedbackRemaining || 0) <= 0) {
        depRem = Math.max(0, depRem - dtExtra);
      } else if (dtExtra > (o.feedbackRemaining || 0)) {
        depRem = Math.max(0, depRem - (dtExtra - (o.feedbackRemaining || 0)));
      }

      if (fbRem > 0) {
        const hp = clamp01(1 - fbRem / fbTotal);
        let hopY = 0, hopScale = 1;
        if (hp < 0.40) {
          const u = hp / 0.40;
          hopY = -Math.sin(u * Math.PI) * 11;
          hopScale = 1 + Math.sin(u * Math.PI) * 0.028;
        }
        return {
          state: 'satisfied',
          dx: 0, dy: hopY, scale: hopScale, rot: 0, opacity: 1, zIndex: 62,
          bubbleVisible: true,
          bubbleOpacity: 1
        };
      }

      if (depRem > 0) {
        const p = clamp01(1 - depRem / depTotal);
        const u = easeInOutSine(p);
        // Stroll away toward nearest side (slot-0 left, slot-2 right, slot-1 gentle stroll behind neighbors)
        const travel = pos === 1 ? 165 : 230;
        const dx = lerp(0, side * travel, u);
        // Subtle grounded step back behind counter (NOT floating up into the sky)
        const dy = lerp(0, -14, u);
        const scale = lerp(1.0, 0.88, u);

        const steps = 3.5;
        const phase = p * Math.PI * steps;
        const bobY = -Math.abs(Math.sin(phase)) * 5.5;
        // Soft lean toward exit direction (side) + gentle rhythmic sway
        const lean = side * 1.35 * Math.min(1, p * 3) + Math.sin(phase) * 0.65;
        // Smooth dissolve into the bustling street before ever colliding with neighbors
        const fadeStart = pos === 1 ? 0.25 : 0.42;
        const opacity = p <= fadeStart ? 1 : clamp01(1 - (p - fadeStart) / (1 - fadeStart));
        const bubbleOpacity = p < 0.28 ? clamp01(1 - p / 0.28) : 0;
        // Step behind waiting customers so middle slot never covers side customers
        const zIndex = 44;

        return {
          state: 'leaving',
          dx, dy: dy + bobY, scale, rot: lean, opacity, zIndex,
          bubbleVisible: bubbleOpacity > 0.02,
          bubbleOpacity
        };
      }

      return {
        state: 'departed',
        dx: side * (pos === 1 ? 165 : 230),
        dy: -14,
        scale: 0.88,
        rot: side * 1.35,
        opacity: 0,
        zIndex: 10,
        bubbleVisible: false,
        bubbleOpacity: 0
      };
    }

    // 3. WAITING AT COUNTER
    return {
      state: 'waiting',
      dx: 0, dy: 0, scale: 1, rot: 0, opacity: 1, zIndex: 60,
      bubbleVisible: true,
      bubbleOpacity: 1
    };
  }

  function bodyTransform(p) {
    return `translate3d(${p.dx.toFixed(1)}px,${p.dy.toFixed(1)}px,0) scale(${p.scale.toFixed(3)}) rotate(${p.rot.toFixed(2)}deg)`;
  }

  function inlineAttrs(o) {
    const p = pose(o, 0);
    let bubbleStyle = '';
    if (!p.bubbleVisible) {
      bubbleStyle = 'opacity:0;pointer-events:none;';
    } else if (p.bubbleOpacity < 0.999) {
      bubbleStyle = `opacity:${p.bubbleOpacity.toFixed(3)};pointer-events:none;`;
    }
    return {
      wrapStyle: `z-index:${p.zIndex};opacity:${p.opacity.toFixed(3)};transform:${bodyTransform(p)};`,
      imgStyle: '',
      bubbleStyle,
      bubbleClass: bubblePopClass(o),
      reviewClass: reviewPopClass(o),
      state: p.state
    };
  }

  // Smooth 60fps rAF interpolator between 100ms model ticks (automatically idles when all customers are waiting)
  let rafId = 0;
  let lastStage = null;
  let lastOrders = null;
  let lastSyncAt = 0;

  function applyFrame(now) {
    rafId = 0;
    if (!lastStage || !lastOrders || !lastOrders.length) return;
    if (typeof document !== 'undefined' && document.hidden) return;

    const dtExtra = Math.max(0, Math.min(0.14, (now - lastSyncAt) / 1000));
    let anyMoving = false;

    for (const o of lastOrders) {
      const el = lastStage.querySelector(`.stall-customer[data-order="${o.id}"]`);
      if (!el) continue;
      const p = pose(o, dtExtra);
      if (p.state === 'arriving' || p.state === 'leaving' || p.state === 'satisfied') anyMoving = true;

      el.style.zIndex = String(p.zIndex);
      el.style.opacity = p.opacity.toFixed(3);
      el.style.transform = bodyTransform(p);

      const bubble = el.querySelector('.stall-order');
      if (bubble) {
        if (o.arrive > 0) {
          bubble.style.opacity = '0';
          bubble.style.pointerEvents = 'none';
        } else if (p.state === 'leaving' || p.state === 'departed') {
          bubble.style.opacity = p.bubbleOpacity.toFixed(3);
          bubble.style.pointerEvents = 'none';
        } else {
          // Waiting or satisfied: let CSS handle layout/one-shot pop without fighting inline opacity
          if (bubble.style.opacity) bubble.style.opacity = '';
          if (bubble.style.pointerEvents) bubble.style.pointerEvents = '';
        }
      }
    }

    if (anyMoving && typeof requestAnimationFrame === 'function') {
      rafId = requestAnimationFrame(applyFrame);
    }
  }

  function sync(stage, s) {
    if (!stage || !s || s.phase !== 'shop' || !Array.isArray(s.orders)) {
      lastOrders = null;
      if (rafId && typeof cancelAnimationFrame === 'function') { cancelAnimationFrame(rafId); rafId = 0; }
      return;
    }
    lastStage = stage;
    lastOrders = s.orders;
    lastSyncAt = typeof performance !== 'undefined' ? performance.now() : Date.now();
    applyFrame(lastSyncAt);
  }

  root.CustomerMotion = { ROSTER, pickInfo, pickBatchCustomers, pose, inlineAttrs, sync };
  if (typeof module !== 'undefined') module.exports = root.CustomerMotion;
})(globalThis);
