// A presentation/input layer only: target actions still use the original commands.
(function(root){
 let stage,target,hint,layer,observer,onPlace;
 function clear(){if(target)observer?.unobserve(target);layer?.remove();hint?.classList.remove('guide-hint');hint=null;layer=null;target=null;onPlace=null;stage?.removeAttribute('data-guide-spotlight');stage?.removeAttribute('data-guide-presentation');}
 // First partner / workshop teaching alternates bright in-page actions with
 // focused navigation. Keep this presentation choice separate from transactions.
 function presentation(s,el){
  const mod=s.modules,n=mod?.screens?.at(-1)?.name,id=s.storyFlow?.active?.id||'';
  const teaching=mod?.onboarding==='skill'||(mod?.onboarding==='research'&&(s.workshop?.progress?.now_progress||0)<10)||/^B1[234]\./.test(id);
  if(!teaching)return 'spotlight';
  const a=el.dataset.action,v=el.dataset.value;
  if(a==='module-tab'&&['heroes','workshop'].includes(v))return 'spotlight';
  if(!n&&((a==='module-open'&&v==='workshop')||(a==='screen-open'&&v==='heroes')))return 'spotlight';
  return 'hint';
 }
 function update(){
  if(hint){if(!hint.isConnected)return clear();onPlace?.();return;}
  if(!target?.isConnected||!layer?.isConnected)return clear();
  const b=stage.getBoundingClientRect(),r=target.getBoundingClientRect(),scale=b.width/stage.offsetWidth;
  const w=stage.offsetWidth,h=stage.offsetHeight;
  const related=target.dataset.action==='module-research'?[...stage.querySelectorAll('.stage-node.is-current .stage-node-track,.stage-progress')]:[];
  const rects=[target,...related].map(el=>{const r=el.getBoundingClientRect();return {x:Math.max(0,(r.x-b.x)/scale),y:Math.max(0,(r.y-b.y)/scale),w:Math.min(w,r.width/scale),h:Math.min(h,r.height/scale)};});
  const rect=(r,attrs='')=>`<rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" rx="8" ${attrs}/>`;
  layer.innerHTML=`<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true"><defs><mask id="guide-mask"><rect width="${w}" height="${h}" fill="white"/>${rects.map(r=>rect(r,'fill="black"')).join('')}</mask></defs><rect width="${w}" height="${h}" fill="rgba(0,0,0,.64)" mask="url(#guide-mask)"/>${rects.map((r,i)=>rect(r,'fill="none" stroke="#172b36" stroke-width="12"')+rect(r,`fill="none" stroke="#00e5ff" stroke-width="6" class="${i?'guide-progress-aperture':'guide-action-aperture'}"`)).join('')}</svg>`;
  onPlace?.();
 }
 function show(host,el,place,mode='spotlight'){
  clear();if(!el||el.disabled)return;stage=host;stage.dataset.guidePresentation=mode;
  if(mode==='hint'){hint=el;hint.classList.add('guide-hint');onPlace=place;onPlace?.();return;}
  target=el;onPlace=place;
  layer=document.createElement('div');layer.className='guide-spotlight';layer.setAttribute('aria-hidden','true');
  layer.innerHTML='<i class="guide-dimmer"></i>'.repeat(4)+'<i class="guide-aperture"></i>';
  stage.append(layer);stage.dataset.guideSpotlight='active';update();
  if(!observer){observer=new ResizeObserver(()=>requestAnimationFrame(update));observer.observe(stage);
   for(const type of ['click','pointerdown','pointerup'])stage.addEventListener(type,e=>{if(target?.isConnected&&!target.contains(e.target)){e.preventDefault();e.stopImmediatePropagation();}},true);
   stage.addEventListener('keydown',e=>{if(!target?.isConnected)return;if(e.key==='Tab'){e.preventDefault();target.focus({preventScroll:true});}else if(['Enter',' '].includes(e.key)&&!target.contains(e.target)){e.preventDefault();e.stopImmediatePropagation();}},true);
   window.addEventListener('resize',()=>requestAnimationFrame(update));
   // The map positions its building buttons after DOM insertion. Follow that
   // final placement as well as later ancestor transforms, without observing
   // our own mask/tooltip style writes.
   new MutationObserver(records=>{if(target&&records.some(r=>r.target===target||r.target.contains(target)))update();}).observe(stage,{subtree:true,attributes:true,attributeFilter:['style']});
  }
  // Images can acquire their intrinsic height after the map and guide mount.
  // The stage itself does not resize, so observe the actual action as well.
  observer.observe(target);
 }
 root.GuideSpotlight={show,clear,update,presentation};
})(globalThis);
