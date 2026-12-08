(function (root) {
  'use strict';

  // Zero-latency Web Audio SFX engine + streaming BGM using Zhuixu reference WAVs.
  // Pre-decodes all 21 SFX into memory AudioBuffers and auto-trims leading silence so every click/action fires in <5ms.
  const BASE = 'qa/zhuixu-audio-ref/';
  const PREF_KEY = 'jinxiu.r46.audioMuted';

  const BGM_FILES = {
    market: BASE + 'BGM_100.m4a',
    beauty: BASE + 'BGM_BeautyScene.m4a',
    stall: BASE + 'BGM_Restaurant.m4a',
    workshop: BASE + 'BGM_Chapter.m4a',
    tension: BASE + 'BGM_Fight.m4a',
  };

  const SFX_FILES = {
    click: BASE + 'Audio_m61c3.m4a',
    paper: BASE + 'CommonPaperOpen.m4a',
    gate: BASE + '1OpenDoor.m4a',
    renovate: BASE + '24BuildShop.m4a',
    openShop: BASE + '80OpenShop.m4a',
    bbq: BASE + '14Barbecue1.m4a',
    drink: BASE + '20Drink.m4a',
    fry: BASE + '16Fry1.m4a',
    bake: BASE + '20burning.m4a',
    cookReady: BASE + '21CookFinished.m4a',
    coin: BASE + '22OrderIncome.m4a',
    itemFly: BASE + '3CommonItemFly.m4a',
    upgrade: BASE + '4CommonLvUp.m4a',
    unlockBiz: BASE + '25UnlockBusiness.m4a',
    deploy: BASE + '9DeployPartners.m4a',
    claim: BASE + '2CommonResult.m4a',
    promote: BASE + '69NextClass.m4a',
    build: BASE + 'hammer.m4a',
    cheer: BASE + 'btnReadyForFight.m4a',
    clash: BASE + '23battle.m4a',
    victory: BASE + '34CommonBattleWin.m4a',
  };

  let muted = false;
  try { muted = localStorage.getItem(PREF_KEY) === '1'; } catch {}
  let unlocked = false;
  let currentTrack = null;
  let bgmEl = null;
  let fadeTimer = null;
  let lastSfxAt = {};

  // Web Audio Context & pre-decoded SFX buffer cache
  const AudioCtx = root.AudioContext || root.webkitAudioContext;
  let audioCtx = null;
  const rawCache = new Map();     // key -> ArrayBuffer (fetched eagerly on page load)
  const bufCache = new Map();     // key -> { buffer: AudioBuffer, offset: number }
  const decoding = new Map();     // key -> Promise
  const activeCooking = new Map();// goodsId -> { source, gain }

  function ensureCtx() {
    if (!AudioCtx) return null;
    if (!audioCtx) audioCtx = new AudioCtx();
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  // Detect exact leading silence in decoded PCM so playback starts right at the real transient (<2ms pre-roll)
  function computeTrimOffset(audioBuffer) {
    const sr = audioBuffer.sampleRate;
    const ch = audioBuffer.numberOfChannels;
    const len = audioBuffer.length;
    const threshold = 0.015;
    const channels = [];
    for (let c = 0; c < ch; c++) channels.push(audioBuffer.getChannelData(c));
    let firstFrame = 0;
    for (let i = 0; i < len; i++) {
      let mx = 0;
      for (let c = 0; c < ch; c++) {
        const a = Math.abs(channels[c][i]);
        if (a > mx) mx = a;
      }
      if (mx >= threshold) {
        firstFrame = i;
        break;
      }
    }
    const leadSec = Math.max(0, firstFrame / sr - 0.002);
    return Math.min(leadSec, Math.max(0, audioBuffer.duration - 0.03));
  }

  function decodeKey(key) {
    if (bufCache.has(key)) return Promise.resolve(bufCache.get(key));
    if (decoding.has(key)) return decoding.get(key);
    const ctx = ensureCtx();
    if (!ctx || !SFX_FILES[key]) return Promise.resolve(null);
    const p = (rawCache.has(key)
      ? Promise.resolve(rawCache.get(key).slice(0))
      : fetch(SFX_FILES[key]).then(r => r.ok ? r.arrayBuffer() : null).then(ab => {
          if (ab) rawCache.set(key, ab);
          return ab ? ab.slice(0) : null;
        })
    ).then(ab => ab ? ctx.decodeAudioData(ab) : null)
      .then(buffer => {
        if (!buffer) return null;
        const entry = { buffer, offset: computeTrimOffset(buffer) };
        bufCache.set(key, entry);
        return entry;
      })
      .catch(() => null)
      .finally(() => decoding.delete(key));
    decoding.set(key, p);
    return p;
  }

  // Eagerly preload all 21 SFX ArrayBuffers immediately on load, and decode as soon as AudioContext exists
  function preloadAllSfx() {
    for (const [key, url] of Object.entries(SFX_FILES)) {
      fetch(url)
        .then(r => r.ok ? r.arrayBuffer() : null)
        .then(ab => {
          if (!ab) return;
          rawCache.set(key, ab);
          if (audioCtx) decodeKey(key);
        })
        .catch(() => {});
    }
  }

  function targetBgmVolume() {
    return muted ? 0 : 0.34;
  }

  function setBgmVolumeSmooth(target) {
    if (!bgmEl) return;
    clearInterval(fadeTimer);
    fadeTimer = setInterval(() => {
      if (!bgmEl) { clearInterval(fadeTimer); return; }
      const diff = target - bgmEl.volume;
      if (Math.abs(diff) <= 0.03) {
        bgmEl.volume = Math.max(0, Math.min(1, target));
        if (target === 0 && !bgmEl.paused) bgmEl.pause();
        clearInterval(fadeTimer);
        return;
      }
      bgmEl.volume = Math.max(0, Math.min(1, bgmEl.volume + diff * 0.3));
    }, 45);
  }

  function unlock() {
    const first = !unlocked;
    unlocked = true;
    const ctx = ensureCtx();
    if (ctx && first) {
      if (!document.body.classList.contains('mobile-share')) for (const key of Object.keys(SFX_FILES)) decodeKey(key);
    }
    if (first && currentTrack && !muted) playBgm(currentTrack, true);
  }

  function playBgm(track, force = false) {
    if (track === 'none' || !BGM_FILES[track]) {
      currentTrack = null;
      if (bgmEl && !bgmEl.paused) setBgmVolumeSmooth(0);
      return;
    }
    if (!force && currentTrack === track && bgmEl && !bgmEl.paused) {
      setBgmVolumeSmooth(targetBgmVolume());
      return;
    }
    currentTrack = track;
    if (!unlocked || muted) return;
    const src = BGM_FILES[track];
    if (!bgmEl) {
      bgmEl = new Audio();
      bgmEl.loop = true;
      bgmEl.preload = 'auto';
    }
    if (!bgmEl.src.endsWith(src)) {
      bgmEl.src = src;
      bgmEl.currentTime = 0;
    }
    bgmEl.volume = 0.03;
    bgmEl.play().then(() => setBgmVolumeSmooth(targetBgmVolume())).catch(() => {});
  }

  function fireBuffer(entry, volume) {
    const ctx = ensureCtx();
    if (!ctx || !entry?.buffer) return null;
    try {
      const src = ctx.createBufferSource();
      const gain = ctx.createGain();
      src.buffer = entry.buffer;
      gain.gain.value = Math.max(0, Math.min(1, volume));
      src.connect(gain);
      gain.connect(ctx.destination);
      src.start(0, entry.offset);
      return { source: src, gain };
    } catch { return null; }
  }

  function playSfx(name, volume = 0.72) {
    if (muted || !unlocked || !SFX_FILES[name]) return null;
    const now = performance.now();
    if (now - (lastSfxAt[name] || 0) < 35) return null;
    lastSfxAt[name] = now;
    const cached = bufCache.get(name);
    if (cached) return fireBuffer(cached, volume);
    // First-hit race if still decoding: decode and play right away
    decodeKey(name).then(entry => {
      if (entry && !muted) fireBuffer(entry, volume);
    });
    return null;
  }

  function startCookingSfx(goodsId, stationType) {
    if (muted || !unlocked) return;
    stopCookingSfx(goodsId);
    const key = stationType === 2 ? 'drink' : stationType === 3 ? 'fry' : stationType === 4 ? 'bake' : 'bbq';
    const k = String(goodsId);
    const run = entry => {
      if (!entry || muted) return;
      stopCookingSfx(k);
      const node = fireBuffer(entry, 0.62);
      if (node) {
        activeCooking.set(k, node);
        node.source.onended = () => { if (activeCooking.get(k) === node) activeCooking.delete(k); };
      }
    };
    const cached = bufCache.get(key);
    if (cached) run(cached);
    else decodeKey(key).then(run);
  }

  function stopCookingSfx(goodsId) {
    const k = String(goodsId);
    const node = activeCooking.get(k);
    if (node) {
      activeCooking.delete(k);
      try {
        const ctx = audioCtx;
        if (ctx) {
          const now = ctx.currentTime;
          node.gain.gain.cancelScheduledValues(now);
          node.gain.gain.setValueAtTime(node.gain.gain.value, now);
          node.gain.gain.linearRampToValueAtTime(0.0001, now + 0.04);
          node.source.stop(now + 0.045);
        } else {
          node.source.stop();
        }
      } catch {}
    }
  }

  function stopAllCookingSfx() {
    for (const k of [...activeCooking.keys()]) stopCookingSfx(k);
  }

  function syncScene(s) {
    if (!s) return;
    const videoPlaying = !!document.querySelector('.opening-drama.playing, .opening-drama-preview');
    if (s.phase === 'story' || videoPlaying) {
      playBgm('none');
      stopAllCookingSfx();
      return;
    }
    const mod = root.RecoveryModel?.modules?.current?.(s)?.name;
    if (s.phase !== 'shop' || mod) stopAllCookingSfx();
    if (['meeting', 'target', 'negotiation', 'negotiation-running'].includes(mod)) {
      playBgm('tension');
    } else if (mod === 'workshop' || mod === 'workshop-map') {
      playBgm('workshop');
    } else if (s.phase === 'wardrobe' || mod === 'wardrobe' || mod === 'identity') {
      playBgm('beauty');
    } else if (s.phase === 'shop' && !mod && !s.business) {
      playBgm('stall');
    } else {
      playBgm('market');
    }
  }

  function toggleMute() {
    muted = !muted;
    try { localStorage.setItem(PREF_KEY, muted ? '1' : '0'); } catch {}
    if (muted) {
      if (bgmEl) bgmEl.pause();
      stopAllCookingSfx();
    } else {
      unlocked = true;
      if (currentTrack) playBgm(currentTrack, true);
      playSfx('click', 0.65);
    }
    updateToggleButton();
  }

  function updateToggleButton() {
    const btn = document.getElementById('r46AudioToggle');
    if (!btn) return;
    btn.classList.toggle('is-muted', muted);
    btn.setAttribute('aria-pressed', String(!muted));
    btn.setAttribute('aria-label', muted ? '开启游戏音乐音效' : '静音游戏音乐音效');
    btn.title = muted ? '开启声音' : '静音';
    btn.innerHTML = muted
      ? '<span class="r46-audio-ic" aria-hidden="true">🔇</span>'
      : '<span class="r46-audio-ic" aria-hidden="true">♪</span>';
  }

  function mountToggle() {
    if (document.getElementById('r46AudioToggle')) return;
    const vp = document.getElementById('viewport');
    if (!vp) return;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'r46AudioToggle';
    btn.className = 'r46-audio-toggle';
    btn.addEventListener('click', e => { e.stopPropagation(); toggleMute(); });
    vp.appendChild(btn);
    updateToggleButton();
  }

  function bindGlobalUnlock() {
    const onInteract = () => unlock();
    window.addEventListener('pointerdown', onInteract, true);
    window.addEventListener('keydown', onInteract, true);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        if (bgmEl && !bgmEl.paused) bgmEl.pause();
        stopAllCookingSfx();
      } else if (!muted && unlocked && currentTrack) {
        playBgm(currentTrack, true);
      }
    });
  }

  function hookGameActions() {
    const stage = document.getElementById('stage');
    if (!stage) return;
    stage.addEventListener('pointerdown', e => {
      unlock();
      const btn = e.target.closest('[data-action]');
      if (!btn || btn.disabled) return;
      const a = btn.dataset.action;
      if (a === 'device') return; // fired synchronously inside command wrapper
      if (a === 'upgrade' || a === 'module-hero-up' || a === 'module-skill-up') playSfx('upgrade', 0.72);
      else if (a === 'unlock') playSfx('unlockBiz', 0.75);
      else if (a === 'gate-open') playSfx('gate', 0.78);
      else if (a === 'renovate') playSfx('renovate', 0.72);
      else if (a === 'open') playSfx('openShop', 0.75);
      else if (a === 'sign' || a === 'business' || a === 'screen-zoom') playSfx('paper', 0.7);
      else if (a === 'module-promote' || a === 'module-profile-promote') playSfx('promote', 0.78);
      else if (a === 'module-assign') playSfx('deploy', 0.78);
      else if (a === 'module-research') playSfx('build', 0.75);
      else if (a === 'module-negotiate-cheer') playSfx('cheer', 0.75);
      else if (a === 'task' || a === 'module-target-claim' || a === 'module-promotion-next') playSfx('claim', 0.72);
      else playSfx('click', 0.65);
    }, true);
  }

  if (!document.body.classList.contains('mobile-share')) preloadAllSfx();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => { mountToggle(); bindGlobalUnlock(); hookGameActions(); }, { once: true });
  } else {
    mountToggle(); bindGlobalUnlock(); hookGameActions();
  }

  const noop = () => {};
  root.PitchAudio = Object.freeze({
    playBgm,
    playSfx,
    startCookingSfx,
    stopCookingSfx,
    playVoice: noop,
    replayVoice: noop,
    syncScene,
    toggleMute,
    unlock,
    isMuted: () => muted,
  });
})(globalThis);
