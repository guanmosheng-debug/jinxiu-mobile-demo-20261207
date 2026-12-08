(function (root) {
  'use strict';

  const BASE = 'assets/wardrobe-r38/layers/';
  const THUMB = 'assets/wardrobe-r38/thumbs/';
  const VER = '?v=20261204-r40';

  const SUIT_PRESETS = [
    {
      code: '3001',
      stars: 3,
      name: '素竹晴荷',
      sub: '3星基础分体套',
      cfg: { hair: '3001', makeup: '3001', dressMode: 'split', top: '3001', bottom: '3001', lastTop: '3001', lastBottom: '3001', dress: '', shoes: '3001' },
    },
    {
      code: '4001',
      stars: 4,
      name: '桃夭春昼',
      sub: '4星粉发分体套',
      cfg: { hair: '4001', makeup: '4001', dressMode: 'split', top: '4001', bottom: '4001', lastTop: '4001', lastBottom: '4001', dress: '', shoes: '4001' },
    },
    {
      code: '5001',
      stars: 5,
      name: '琉璃浮光',
      sub: '5星霁蓝仙裙套',
      cfg: { hair: '5001', makeup: '5001', dressMode: 'dress', top: '', bottom: '', lastTop: '3001', lastBottom: '3001', dress: '5001', shoes: '5001' },
    },
    {
      code: '6001',
      stars: 6,
      name: '绛雪鲲梦',
      sub: '6星银发典藏套',
      cfg: { hair: '6001', makeup: '6001', dressMode: 'dress', top: '', bottom: '', lastTop: '4001', lastBottom: '4001', dress: '6001', shoes: '6001' },
    },
  ];

  const SLOTS = [
    {
      id: 'suit',
      label: '套装',
      items: SUIT_PRESETS,
    },
    {
      id: 'hair',
      label: '发型',
      items: [
        { code: '3001', stars: 3, name: '晴水铃兰', sub: '半束乌发' },
        { code: '4001', stars: 4, name: '桃夭山茶', sub: '樱桃粉髻' },
        { code: '5001', stars: 5, name: '琉璃金枝', sub: '乌发云髻' },
        { code: '6001', stars: 6, name: '绛雪流银', sub: '凤冠银发' },
      ],
    },
    {
      id: 'makeup',
      label: '妆容',
      items: [
        { code: '3001', stars: 3, name: '清透素颜', sub: '自然淡妆' },
        { code: '4001', stars: 4, name: '春杏桃妆', sub: '蜜桃粉晕' },
        { code: '5001', stars: 5, name: '绯霞金钿', sub: '清冷花钿' },
        { code: '6001', stars: 6, name: '绯金莲华', sub: '梅钿绛唇' },
      ],
    },
    {
      id: 'top',
      label: '上衣',
      mutexNote: '与连衣裙自动互斥',
      items: [
        { code: '3001', stars: 3, name: '素竹晴荷襦', sub: '宋制交领短襦' },
        { code: '4001', stars: 4, name: '桃夭花袖襦', sub: '水彩广袖披帛' },
      ],
    },
    {
      id: 'bottom',
      label: '下衣',
      mutexNote: '与连衣裙自动互斥',
      items: [
        { code: '3001', stars: 3, name: '青荷百迭裙', sub: '水墨荷影褶裙' },
        { code: '4001', stars: 4, name: '牡丹蔽膝裙', sub: '珊瑚粉百褶裙' },
      ],
    },
    {
      id: 'dress',
      label: '连衣裙',
      mutexNote: '穿戴自动卸下上下装',
      items: [
        { code: '5001', stars: 5, name: '琉璃浮光裙', sub: '霁蓝鎏金仙裙' },
        { code: '6001', stars: 6, name: '绛雪鲲梦裙', sub: '鲛绡灵鱼仙裙' },
      ],
    },
    {
      id: 'shoes',
      label: '鞋子',
      items: [
        { code: '3001', stars: 3, name: '青荷布履', sub: '素白平底布履' },
        { code: '4001', stars: 4, name: '桃粉绣履', sub: '珊瑚系带绣履' },
        { code: '5001', stars: 5, name: '琉璃珠履', sub: '霁蓝缀珠仙履' },
        { code: '6001', stars: 6, name: '鲲梦仙履', sub: '织金宝石仙履' },
      ],
    },
  ];

  const VALID_4 = new Set(['3001', '4001', '5001', '6001']);
  const VALID_TOP_BOT = new Set(['3001', '4001']);
  const VALID_DRESS = new Set(['5001', '6001']);

  function defaultR38() {
    return {
      hair: '3001',
      makeup: '3001',
      dressMode: 'split',
      top: '3001',
      bottom: '3001',
      lastTop: '3001',
      lastBottom: '3001',
      dress: '',
      shoes: '3001',
    };
  }

  function normalizeR38(raw) {
    const d = defaultR38();
    if (!raw || typeof raw !== 'object') return d;
    const out = { ...d };
    if (VALID_4.has(raw.hair)) out.hair = raw.hair;
    if (VALID_4.has(raw.makeup)) out.makeup = raw.makeup;
    if (VALID_4.has(raw.shoes)) out.shoes = raw.shoes;
    if (VALID_TOP_BOT.has(raw.lastTop)) out.lastTop = raw.lastTop;
    if (VALID_TOP_BOT.has(raw.lastBottom)) out.lastBottom = raw.lastBottom;

    if (raw.dressMode === 'dress' && VALID_DRESS.has(raw.dress)) {
      out.dressMode = 'dress';
      out.dress = raw.dress;
      out.top = '';
      out.bottom = '';
    } else {
      out.dressMode = 'split';
      out.dress = '';
      out.top = VALID_TOP_BOT.has(raw.top) ? raw.top : out.lastTop;
      out.bottom = VALID_TOP_BOT.has(raw.bottom) ? raw.bottom : out.lastBottom;
      out.lastTop = out.top;
      out.lastBottom = out.bottom;
    }
    return out;
  }

  function ensureState(s) {
    if (!s) return defaultR38();
    if (!s.appearance) s.appearance = { saved: { mode: 'temporary', outfit: 1, hair: 0, upper: 0, lower: 0 }, draft: { mode: 'temporary', outfit: 1, hair: 0, upper: 0, lower: 0 } };
    for (const k of ['saved', 'draft']) {
      if (!s.appearance[k]) s.appearance[k] = { mode: 'temporary', outfit: 1, hair: 0, upper: 0, lower: 0 };
      s.appearance[k].r38 = normalizeR38(s.appearance[k].r38);
      s.appearance[k].mode = 'temporary';
    }
    return s.appearance;
  }

  // Wrap RecoveryModel lifecycle for clean persistence across saves & reloads
  const M = root.RecoveryModel;
  if (M) {
    const origFresh = M.fresh, origLoad = M.load, origCmd = M.command;
    M.fresh = function (...args) {
      const s = origFresh.apply(this, args);
      ensureState(s);
      return s;
    };
    M.load = function (...args) {
      const s = origLoad.apply(this, args);
      ensureState(s);
      s.appearance.draft.r38 = normalizeR38(s.appearance.saved.r38);
      return s;
    };
    M.command = function (s, a, v) {
      ensureState(s);
      const res = origCmd.call(this, s, a, v);
      ensureState(s);
      if (a === 'screen-open' && v === 'wardrobe') {
        s.appearance.draft.r38 = normalizeR38(s.appearance.saved.r38);
      } else if (a === 'screen-back') {
        s.appearance.draft.r38 = normalizeR38(s.appearance.saved.r38);
      } else if (a === 'outfit-confirm') {
        s.appearance.saved.r38 = normalizeR38(s.appearance.draft.r38);
      }
      return res;
    };
  }

  // Preload all 25 HD web RGBA layers for 0ms instant switching
  const ALL_FILES = [
    'baremold_0.webp', 'leg_5.webp', 'blink_eyes_12.webp',
    '3001_Face_f_10.webp', '4001_Face_f_10.webp', '5001_Face_f_10.webp', '6001_Face_f_10.webp',
    '3001_Hair_b_115.webp', '4001_Hair_b_115.webp', '5001_Hair_b_115.webp', '6001_Hair_b_115.webp',
    '3001_Hair_f_205.webp', '4001_Hair_f_205.webp', '5001_Hair_f_205.webp', '6001_Hair_f_205.webp',
    '3001_Jack_f_87.webp', '4001_Jack_f_87.webp',
    '3001_Skirt_f_85.webp', '4001_Skirt_f_85.webp',
    '5001_Dre_f_85.webp', '6001_Dre_f_85.webp',
    '3001_Shoes_f_63.webp', '4001_Shoes_f_63.webp', '5001_Shoes_f_63.webp', '6001_Shoes_f_63.webp',
  ];
  const imgCache = new Map();
  function warmCache() {
    for (const fn of ALL_FILES) {
      const url = BASE + fn + VER;
      if (!imgCache.has(url)) {
        const im = new Image();
        im.decoding = 'async';
        im.src = url;
        imgCache.set(url, im);
      }
    }
  }
  // Mobile first visits load only the selected outfit. Loading every HD outfit
  // at startup competes with the currently visible scene on slow connections.
  if (!document.body.classList.contains('mobile-share')) {
    if (typeof requestIdleCallback === 'function') requestIdleCallback(warmCache);
    else setTimeout(warmCache, 60);
  }

  function buildLayerList(cfg) {
    const c = normalizeR38(cfg);
    const list = [
      { role: 'hair-back', z: 1, src: `${BASE}${c.hair}_Hair_b_115.webp${VER}` },
      { role: 'body', z: 2, src: `${BASE}baremold_0.webp${VER}` },
      { role: 'legs', z: 3, src: `${BASE}leg_5.webp${VER}` },
      { role: 'shoes', z: 4, src: `${BASE}${c.shoes}_Shoes_f_63.webp${VER}` },
    ];
    if (c.dressMode === 'dress') {
      list.push({ role: 'garment', z: 5, src: `${BASE}${c.dress}_Dre_f_85.webp${VER}` });
    } else {
      list.push({ role: 'skirt', z: 5, src: `${BASE}${c.bottom}_Skirt_f_85.webp${VER}` });
      list.push({ role: 'garment', z: 6, src: `${BASE}${c.top}_Jack_f_87.webp${VER}` });
    }
    // Head & blink sit ABOVE garment collar/neck and BELOW front hair!
    list.push({ role: 'head', z: 8, src: `${BASE}${c.makeup}_Face_f_10.webp${VER}` });
    list.push({ role: 'blink', z: 9, src: `${BASE}blink_eyes_12.webp${VER}` });
    list.push({ role: 'hair-front', z: 10, src: `${BASE}${c.hair}_Hair_f_205.webp${VER}` });
    return list;
  }

  function isSuitSelected(cfg, suit) {
    const p = suit.cfg;
    if (cfg.hair !== p.hair || cfg.makeup !== p.makeup || cfg.shoes !== p.shoes || cfg.dressMode !== p.dressMode) return false;
    return cfg.dressMode === 'dress' ? cfg.dress === p.dress : (cfg.top === p.top && cfg.bottom === p.bottom);
  }

  function currentOutfitSummary(cfg) {
    const c = normalizeR38(cfg);
    const suit = SUIT_PRESETS.find(p => isSuitSelected(c, p));
    if (suit) return `${suit.stars}★ 套装 · ${suit.name}`;
    return c.dressMode === 'dress' ? '自由混搭 · 连衣裙' : '自由混搭 · 上下装';
  }

  function isBlinkingNow(nowMs) {
    if (root.Acceptance?.active) return false;
    const t = (nowMs / 1000) % 11.4;
    return (t >= 2.60 && t <= 2.74) || (t >= 7.80 && t <= 7.93) || (t >= 8.10 && t <= 8.23);
  }

  function renderRigHtml(cfg, cls = '', label = '女主当前穿搭形象') {
    const layers = buildLayerList(cfg);
    const now = typeof performance !== 'undefined' ? performance.now() : 0;
    const phaseSec = -((now / 1000) % 54).toFixed(3);
    const blinking = isBlinkingNow(now) ? ' is-blinking' : '';
    const staticCls = root.Acceptance?.active ? ' is-static' : '';
    const imgs = layers
      .map(l => `<img src="${l.src}" data-r38-layer="${l.role}" style="z-index:${l.z}" alt="" draggable="false">`)
      .join('');
    return `<div class="layered-appearance wdp-layered wdp-ready r38-rig${blinking}${staticCls} ${cls}" data-heroine-outfit="r38" style="--r38-phase:${phaseSec}s" aria-label="${label}">${imgs}</div>`;
  }

  const U = root.GeminiUI;
  const ES = root.ExtraScreens;
  if (ES) {
    ES.portrait = function (ctx, cls = '', draft = false) {
      const app = ensureState(ctx.s);
      const cfg = app[draft ? 'draft' : 'saved'].r38;
      return renderRigHtml(cfg, cls, draft ? '女主试穿形象' : '女主当前形象');
    };
  }
  if (U) {
    U.heroine = function (ctx, cls = '', draft = false) {
      const app = ensureState(ctx.s);
      const cfg = app[draft ? 'draft' : 'saved'].r38;
      return renderRigHtml(cfg, cls, draft ? '女主试穿形象' : '女主当前形象');
    };
  }

  // Wardrobe UI State (Aligned to Fashion Department Store ClothesChangeView!)
  let activeTab = 'suit';
  let closeupZoom = false;
  let statusNotice = '';
  let noticeTimer = null;

  function setNotice(msg) {
    statusNotice = msg;
    clearTimeout(noticeTimer);
    if (msg) {
      noticeTimer = setTimeout(() => {
        statusNotice = '';
        document.querySelectorAll('.r38-toast-pill').forEach(el => { el.hidden = true; });
      }, 2400);
    }
  }

  function starStr(n) {
    return '★'.repeat(n);
  }

  function isItemSelected(cfg, slotId, code) {
    if (slotId === 'suit') {
      const sp = SUIT_PRESETS.find(s => s.code === code);
      return sp ? isSuitSelected(cfg, sp) : false;
    }
    if (slotId === 'hair') return cfg.hair === code;
    if (slotId === 'makeup') return cfg.makeup === code;
    if (slotId === 'shoes') return cfg.shoes === code;
    if (slotId === 'top') return cfg.dressMode === 'split' && cfg.top === code;
    if (slotId === 'bottom') return cfg.dressMode === 'split' && cfg.bottom === code;
    if (slotId === 'dress') return cfg.dressMode === 'dress' && cfg.dress === code;
    return false;
  }

  function applySuitPreset(app, cur, code) {
    const sp = SUIT_PRESETS.find(p => p.code === String(code));
    if (!sp) return false;
    app.draft.r38 = normalizeR38({
      ...sp.cfg,
      lastTop: sp.cfg.top || cur.lastTop || '3001',
      lastBottom: sp.cfg.bottom || cur.lastBottom || '3001',
    });
    setNotice(`已换上 ${sp.stars}★ 套装「${sp.name}」`);
    return true;
  }

  const originalDress = U.dress;
  const originalHandle = U.handle;

  U.dress = function (ctx, original) {
    warmCache();
    const app = ensureState(ctx.s);
    const cfg = app.draft.r38;
    let html = originalDress(ctx, original);

    const slotDef = SLOTS.find(s => s.id === activeTab) || SLOTS[0];

    // Right-most Vertical Category Tab Rail (PartScrollView in ClothesChangeView)
    const tabsHtml = SLOTS.map(sl => {
      const cur = sl.id === activeTab;
      const muted = (cfg.dressMode === 'dress' && (sl.id === 'top' || sl.id === 'bottom')) ||
                    (cfg.dressMode === 'split' && sl.id === 'dress');
      return `<button type="button" class="r38-vtab${cur ? ' active' : ''}${muted ? ' is-muted' : ''}" data-action="r38-tab" data-value="${sl.id}" aria-selected="${cur}">` +
        `<span>${sl.label}</span>${muted ? '<i>互斥</i>' : ''}</button>`;
    }).join('');

    // Vertical Clothing Item Column (ClothesScrollView in ClothesChangeView)
    const cardsHtml = slotDef.items.map(it => {
      const sel = isItemSelected(cfg, slotDef.id, it.code);
      const thumbSrc = `${THUMB}${slotDef.id}_${it.code}.jpg${VER}`;
      const actionAttr = slotDef.id === 'suit'
        ? `data-action="r38-suit" data-value="${it.code}"`
        : `data-action="r38-equip" data-value="${slotDef.id}:${it.code}"`;
      return `<button type="button" class="r38-vcard stars-${it.stars}${sel ? ' selected' : ''}" ${actionAttr} aria-pressed="${sel}" aria-label="${it.stars}星 ${it.name}">` +
        `<div class="r38-vcard-thumb">` +
        `<img src="${thumbSrc}" alt="" draggable="false">` +
        `<span class="r38-star-badge stars-${it.stars}">${starStr(it.stars)}</span>` +
        `${sel ? '<em class="r38-equipped-check">✓ 穿戴</em>' : ''}` +
        `</div>` +
        `<div class="r38-vcard-title"><b>${it.name}</b><small>${it.sub}</small></div>` +
        `</button>`;
    }).join('');

    const mutexBar = slotDef.mutexNote
      ? `<div class="r38-col-mutex">${slotDef.mutexNote}</div>`
      : `<div class="r38-col-header">${slotDef.label}选择</div>`;

    const toastHtml = statusNotice
      ? `<div class="r38-toast-pill" role="status">${statusNotice}</div>`
      : `<div class="r38-toast-pill" role="status" hidden></div>`;

    // Fashion Department Store ClothesChangeView Layout:
    // 1) Top-Left Title Plaque (c_biaoti_bg)
    // 2) Full-Screen-Height Left/Center Heroine Stage (RoleSpine + pedestal + click/btn closeup zoom)
    // 3) Left Floating Tool Buttons (leftNode: 近景/全身 + 还原)
    // 4) Right Vertical Dual-Rail (ClothesScrollView + PartScrollView)
    const fashionCityLayout =
      `<header class="r38-top-plaque"><h1>锦绣衣橱</h1><span>${currentOutfitSummary(cfg)}</span></header>` +
      `<div class="r38-pedestal-glow" aria-hidden="true"></div>` +
      `<div class="r38-wardrobe-stage${closeupZoom ? ' is-zoomed' : ''}" data-action="r38-zoom" title="点击切换近景/全身">` +
      `${renderRigHtml(cfg, 'r38-stage-hero', '女主换装实时全身预览')}` +
      `</div>` +
      `${toastHtml}` +
      `<aside class="r38-left-tools" aria-label="视角与还原">` +
      `<button type="button" class="r38-tool-btn${closeupZoom ? ' active' : ''}" data-action="r38-zoom" aria-pressed="${closeupZoom}">` +
      `<b>${closeupZoom ? '全身' : '近景'}</b><small>${closeupZoom ? '看整身' : '看妆发'}</small></button>` +
      `<button type="button" class="r38-tool-btn" data-action="r38-reset"><b>还原</b><small>原穿搭</small></button>` +
      `</aside>` +
      `<section class="r38-side-wardrobe" aria-label="服饰分类与列表">` +
      `<div class="r38-clothes-col">${mutexBar}<div class="r38-vcard-scroll">${cardsHtml}</div></div>` +
      `<nav class="r38-part-rail" role="tablist" aria-label="服装部位">${tabsHtml}</nav>` +
      `</section>`;

    html = html.replace(
      'confirmed-viewport confirmed-wardrobe',
      'confirmed-viewport confirmed-wardrobe r38-wardrobe'
    );
    const end = html.lastIndexOf('</div></div>');
    return html.slice(0, end) + fashionCityLayout + html.slice(end);
  };

  U.handle = function (action, value, ctx) {
    const isOpen = ctx.s.phase === 'wardrobe' || ctx.M.modules.current(ctx.s)?.name === 'wardrobe';
    if (isOpen) {
      const app = ensureState(ctx.s);
      const cur = normalizeR38(app.draft.r38);

      if (action === 'r38-zoom') {
        closeupZoom = !closeupZoom;
        return true;
      }

      if (action === 'r38-reset') {
        app.draft.r38 = normalizeR38(app.saved.r38);
        setNotice('已还原为保存前的穿搭');
        return true;
      }

      if (action === 'r38-tab') {
        if (SLOTS.some(s => s.id === value)) {
          activeTab = value;
          // Auto closeup when inspecting makeup, auto full-body when inspecting shoes/skirts/dresses/suits!
          if (value === 'makeup') closeupZoom = true;
          else if (['suit', 'bottom', 'dress', 'shoes'].includes(value)) closeupZoom = false;
          statusNotice = '';
          return true;
        }
      }

      if (action === 'r38-suit') {
        return applySuitPreset(app, cur, value);
      }

      if (action === 'r38-equip') {
        const [slotId, code] = String(value).split(':');
        const slotDef = SLOTS.find(s => s.id === slotId);
        if (slotDef && slotDef.items.some(it => it.code === code)) {
          const next = { ...cur };
          if (slotId === 'hair') {
            next.hair = code;
            setNotice('');
          } else if (slotId === 'makeup') {
            next.makeup = code;
            setNotice('');
          } else if (slotId === 'shoes') {
            next.shoes = code;
            setNotice('');
          } else if (slotId === 'dress') {
            if (cur.dressMode === 'split') {
              next.lastTop = cur.top || '3001';
              next.lastBottom = cur.bottom || '3001';
              setNotice('已穿连衣裙（自动卸下上衣与下衣）');
            } else {
              setNotice('');
            }
            next.dressMode = 'dress';
            next.dress = code;
            next.top = '';
            next.bottom = '';
          } else if (slotId === 'top') {
            const switched = cur.dressMode === 'dress';
            next.dressMode = 'split';
            next.dress = '';
            next.top = code;
            next.lastTop = code;
            next.bottom = VALID_TOP_BOT.has(cur.bottom) ? cur.bottom : (cur.lastBottom || '3001');
            setNotice(switched ? '已换上衣（自动卸下连衣裙并配齐下衣）' : '');
          } else if (slotId === 'bottom') {
            const switched = cur.dressMode === 'dress';
            next.dressMode = 'split';
            next.dress = '';
            next.bottom = code;
            next.lastBottom = code;
            next.top = VALID_TOP_BOT.has(cur.top) ? cur.top : (cur.lastTop || '3001');
            setNotice(switched ? '已换下衣（自动卸下连衣裙并配齐上衣）' : '');
          }
          app.draft.r38 = normalizeR38(next);
          return true;
        }
      }
    }
    return originalHandle(action, value, ctx);
  };

  // Wall-clock synchronized blink driver
  setInterval(() => {
    const blinkOn = isBlinkingNow(performance.now());
    for (const rig of document.querySelectorAll('.r38-rig')) {
      rig.classList.toggle('is-blinking', blinkOn);
    }
  }, 65);

})(globalThis);
