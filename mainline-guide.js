// Presentation and teaching preferences only. All actions, tasks and rewards
// remain owned by the existing app/model commands.
(function (root) {
 'use strict';
 const IDLE_MS = 5000;
 let host, context, lastInput = performance.now(), currentTarget = null;
 let hand, lastMode = '', lastTargetKey = '', targetResize;
 const preferences = s => s.uiPreferences?.mainlineGuide || {};
 function afterAction(action, value, result, s) {
  lastInput = performance.now();
  if (action !== 'task' || !['claimed', 'locate'].includes(result?.kind)) return;
  const d = {...preferences(s), version: 1, started: true};
  if (result.kind === 'locate') { d.locatedTask = s.task; d.located = true; }
  else {
   d.claimed = true;
   if (d.located && d.locatedTask === result.completedTaskId) d.done = true;
  }
  s.uiPreferences = {...s.uiPreferences, mainlineGuide: d};
 }
 function element(className, role) {
  let el = host.querySelector('.' + className);
  if (!el) { el = document.createElement('aside'); el.className = className; if (role) el.setAttribute('role', role); host.append(el); }
  return el;
 }
 function visible(el) {
  if (!el?.isConnected || el.disabled) return false;
  const r = el.getBoundingClientRect(), s = getComputedStyle(el);
  return r.width > 0 && r.height > 0 && s.display !== 'none' && s.visibility !== 'hidden';
 }
 function find(action, value) {
  return [...host.querySelectorAll('[data-action]')].find(el => el.dataset.action === action && (value === undefined || String(value) === el.dataset.value) && visible(el));
 }
 function byTarget(target, s, M) {
  if (!target) return null;
  if (target.startsWith('device-')) return find('device', M.active(s, +target.split('-')[1])?.id);
  return find(target);
 }
 // 只读取已到店、未完成的真实需求；已预留的份数不重复指向制作。
 function orderCue(s, M) {
  if (s.shopAutomation?.enabled) return null;
  const orders = s.orders.filter(o => !o.done).sort((a,b) => (b.type || 0) - (a.type || 0));
  const needs = [];
  let delivery = false;
  for (const order of orders) {
   if (order.arrive > 0) continue;
   for (const need of order.needs) {
    const good = M.good(need.goods);
    if (!good || M.stationGood(s, M.stationType(good))?.id !== good.id) continue;
    if (need.finish < need.count && need.reserved > 0) delivery = true;
    if (need.count - need.finish - need.reserved <= 0) continue;
    needs.push({good, stock:s.inventory[good.id] || 0, cooking:s.cooking[good.id]});
   }
  }
  const ready = needs.find(n => !n.cooking && n.stock > 0);
  const make = needs.find(n => !n.cooking && n.stock < 5);
  if (ready || make) return {...(ready || make), kind:ready ? 'serve' : 'make'};
  const cooking = needs.find(n => n.cooking);
  if (cooking) return {...cooking, kind:'cooking'};
  if (delivery) return {kind:'delivery'};
  if (orders.some(o => o.arrive > 0 && o.needs.some(n => n.finish < n.count))) return {kind:'arriving'};
  return null;
 }
 function mount({stage, getContext}) {
  host = stage; context = getContext;
  for (const type of ['pointerdown', 'keydown']) host.addEventListener(type, () => { lastInput = performance.now(); }, true);
  window.addEventListener('resize', () => sync());
  let pending = false;
  const follow = () => { if (!pending) { pending = true; requestAnimationFrame(() => { pending = false; if (visible(currentTarget)) placeHand(currentTarget, lastMode); }); } };
  targetResize = new ResizeObserver(follow);
  new MutationObserver(records => { if (currentTarget && records.some(r => r.target === currentTarget || r.target.contains(currentTarget))) follow(); }).observe(host, {subtree:true,childList:true,attributes:true,attributeFilter:['style']});
 }
 function clearHand(clearWeakGuided = false) {
  if (hand) { hand.hidden = true; for (const animation of hand._xslgAnimations || []) animation.pause(); }
  if (host) {
   for (const el of host.querySelectorAll('.mainline-soft-target')) el.classList.remove('mainline-soft-target');
   if (clearWeakGuided && !host.hasAttribute('data-guide-spotlight')) {
    for (const el of host.querySelectorAll('.guided,.guide-hint')) el.classList.remove('guided', 'guide-hint');
   }
  }
  if (currentTarget) targetResize?.unobserve(currentTarget);
  currentTarget = null; lastMode = ''; lastTargetKey = '';
 }
 function placeHand(target, mode) {
  if (!hand?.isConnected) {
   hand = element('mainline-hand'); hand.setAttribute('aria-hidden', 'true');
   // 复用 XSLG GuidebtnUI 的原贴图与60Hz采样曲线，不创建输入热区。
   hand.innerHTML = '<div class="mainline-hand-art"><span class="mainline-xslg-ring ring-1"></span><span class="mainline-xslg-ring ring-2"></span><span class="mainline-xslg-ring ring-3"></span><img class="mainline-finger" src="assets/mainline-xslg-r58/hand.webp" width="184" height="184" alt="" draggable="false"></div>';
   hand.dataset.effectSource = 'XSLG-GuidebtnUI';
   const motion = root.XslgGuideMotion;
   hand._xslgAnimations = [];
   if (motion && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const options = {duration:motion.duration,iterations:Infinity,easing:'linear'};
    hand._xslgAnimations.push(hand.querySelector('.mainline-finger').animate(motion.finger, options));
    [...hand.querySelectorAll('.mainline-xslg-ring')].forEach((ring, i) => hand._xslgAnimations.push(ring.animate(motion.rings[i], options)));
   }
  }
  if (hand.hidden || currentTarget !== target) for (const animation of hand._xslgAnimations || []) { animation.currentTime = 0; animation.play(); }
  if (currentTarget !== target) { if (currentTarget) { currentTarget.classList.remove('mainline-soft-target'); targetResize?.unobserve(currentTarget); } targetResize?.observe(target); }
  currentTarget = target; lastMode = mode;
  // Enforce strictly single highlight target across #stage
  for (const el of host.querySelectorAll('.mainline-soft-target')) {
   if (el !== target) el.classList.remove('mainline-soft-target');
  }
  if (!host.hasAttribute('data-guide-spotlight')) {
   for (const el of host.querySelectorAll('.guided,.guide-hint')) {
    if (el !== target) el.classList.remove('guided', 'guide-hint');
   }
  }
  target.classList.toggle('mainline-soft-target', mode !== 'teaching');
  const base = host.getBoundingClientRect(), r = target.getBoundingClientRect(), scale = base.width / host.offsetWidth;
  const x = (r.left + r.width * .5 - base.left) / scale, y = (r.top + r.height * .5 - base.top) / scale;
  hand.style.left = x + 'px'; hand.style.top = y + 'px';
  hand.dataset.side = y > host.offsetHeight - 210 ? 'above' : 'below';
  hand.style.setProperty('--hand-flip-x', x > host.offsetWidth - 190 ? '-1' : '1');
  hand.style.setProperty('--hand-flip-y', y > host.offsetHeight - 210 ? '-1' : '1');
  hand.dataset.targetAction = target.dataset.action;
  hand.dataset.targetValue = target.dataset.value || '';
  hand.dataset.mode = mode;
  hand.hidden = false;
  lastTargetKey = target.dataset.action + ':' + (target.dataset.value || '');
  // Follow the existing dialogue placement, correcting only a real collision.
  const panel = host.querySelector('.narrative-guide .module-dialogue');
  if (panel) {
   const p = panel.getBoundingClientRect();
   if (p.left < r.right && p.right > r.left && p.top < r.bottom && p.bottom > r.top) {
    const top = (r.top - base.top) / scale - p.height / scale - 32;
    if (top >= 105) panel.style.top = top + 'px';
    else panel.style.top = Math.min(host.offsetHeight - p.height / scale - 24, (r.bottom - base.top) / scale + 32) + 'px';
   }
  }
 }
 function sync(weak) {
  if (!host || !context) return;
  const {s, M} = context(), story = root.StoryFlow.current(s), module = M.modules.current(s);
  const blocked = root.GeminiUI.hasOverlay() || host.hasAttribute('data-resources-pending') || document.body.classList.contains('acceptance-loading');
  const reading = story && !story.unit.expect && !story.unit.bubble;
  if (blocked || reading || s.phase === 'gate-opening' || s.modules?.promotionWait > 0) { clearHand(); return; }
  let target = host.querySelector('.guided,.guide-hint'), mode = target ? 'teaching' : 'soft';
  const d = preferences(s), learned = d.done || (!d.started && s.claimed.length > 1);
  const free = s.open && !s.guide && !module && !s.business && ['map', 'shop'].includes(s.phase);
  if (s.delay > 0) {
   clearHand();
   return;
  }
  if (!visible(target)) target = null;
  if (!target && free) {
   if (M.ready(s)) { target = find('task'); mode = 'reward'; }
   else if (!learned && d.claimed && !d.located) { target = find('task'); mode = 'task-entry'; }
   else if (weak) { target = byTarget(weak, s, M); mode = 'locate'; }
   else if (!learned && d.located && d.locatedTask === s.task) {
    const t = M.row(s);
    target = t.type === 12 && s.phase === 'shop' && s.money >= root.RECOVERY_DATA.costs[s.level - 1] ? find('upgrade') : null;
    mode = 'locate';
   }
   if (!target && performance.now() - lastInput >= IDLE_MS) { target = find('task'); mode = 'soft'; }
  }
  // 玩家主动“前往”是一次明确定位，不由普通订单提示覆盖。
  // 售餐任务的 device 路由仍按实际订单选择工位。
  const forcedGuide = !!(root.StoryFlow.expected(s) || M.modules.onboardingSelector(s) || M.guideTarget(s));
  const navigation = free && !root.StoryFlow.expected(s) && !M.modules.onboardingSelector(s);
  const locatingMainline = navigation && weak && !weak.startsWith('device-');
  if (locatingMainline) {
   const nextTarget = byTarget(weak, s, M);
   if (target && target !== nextTarget && !forcedGuide) target.classList.remove('guided', 'guide-hint');
   target = nextTarget; mode = 'locate';
  }
  const canServe = navigation && s.phase === 'shop' && !locatingMainline;
  const service = canServe ? orderCue(s, M) : null;
  if (service && (target || performance.now() - lastInput >= IDLE_MS || service.kind === 'cooking' || service.kind === 'delivery')) {
   if (target && !forcedGuide) target.classList.remove('guided', 'guide-hint');
   if (service.kind === 'make' || service.kind === 'serve') {
    target = find('device', service.good.id); mode = 'order-' + service.kind;
   } else {
    clearHand(!forcedGuide);
    return;
   }
  }
  if (target?.dataset.action === 'device' && s.cooking[target.dataset.value]) {
   clearHand(!forcedGuide); return;
  }
  if (!target && free && Object.keys(s.cooking).length && !M.ready(s)) {
   clearHand(!forcedGuide); return;
  }
  if (!visible(target)) { clearHand(!forcedGuide); return; }
  placeHand(target, mode);
 }
 root.MainlineGuide = {mount, sync, afterAction, snapshot: () => ({target:lastTargetKey, mode:lastMode, handVisible:!!hand?.isConnected&&!hand.hidden, cooking:context?Object.keys(context().s.cooking):[], delay:context?context().s.delay:0})};
})(globalThis);
