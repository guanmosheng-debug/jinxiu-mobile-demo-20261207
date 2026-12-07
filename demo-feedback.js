(function(root){'use strict';
// r35 presentation only. Wardrobe files and appearance data are owned by another task.
const U=root.GeminiUI,oldRender=root.StoryFlow.renderExtra,oldHeight=U.logicalHeight,oldControls=ExtraScreens.controls;
const esc=t=>String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const button=(label,a,cls='',disabled=false)=>`<button class="r35-button ${cls}" data-action="${a}" ${disabled?'disabled':''}>${label}</button>`;
function gazette(ctx,zoom=false){const {s,M}=ctx,mod=M.modules.init(s),level=mod.identityLevel;
 return `<section class="r35-promotion r35-gazette ${zoom?'is-zoomed':''}" aria-label="月旦评报道"><div class="r35-paper"><header><small>京城商事 · 城南专刊</small><h1>月旦评</h1><p>人物新评 · 第${level}期</p></header><h2>${esc(s.name||'新晋东家')}荣登商榜</h2><div class="r35-gazette-columns"><div class="r35-gazette-picture">${ExtraScreens.portrait(ctx)}<span>新晋东家 · 身份${level}级</span></div><div class="r35-gazette-copy"><b>坊市经营实录</b><dl><dt>商铺等级</dt><dd>${s.level}级</dd><dt>累计售卖</dt><dd>${s.sold}份</dd><dt>每秒收入</dt><dd>${GameUI.number(M.income(s))}铜币</dd><dt>晋升阅历</dt><dd>${GameUI.number(s.exp)}</dd></dl></div></div><div class="r35-gazette-seal" aria-hidden="true">新晋</div><footer>城南坊市 · 美食摊</footer></div><div class="r35-promotion-actions">${zoom?button('返回报道','screen-back'):button('放大报道','screen-zoom','r35-secondary')+button(mod.promotionWait>0?'报道刊印中…':'查看晋升奖励','module-promotion-next','',mod.promotionWait>0)}</div></section>`;
}
function reward(ctx){const {s,M}=ctx,mod=M.modules.init(s),pending=mod.identity.promotion,level=pending?.level||mod.identityLevel;
 return `<section class="r35-promotion r35-reward" aria-label="晋升奖励"><header><small>身份晋升</small><h1>晋升奖励</h1><p>身份 ${Math.max(1,level-1)}级 → ${level}级</p></header><article class="r35-reward-card">${PartnerArt.figure('r35-reward-figure')}<div class="r35-reward-meta"><span>晋升伙伴奖励</span><h2>养家大哥</h2><p>美食摊经营伙伴 ×1</p></div></article><div class="r35-promotion-actions">${button('领取大哥','module-promotion-next')}</div></section>`;
}
root.StoryFlow.renderExtra=function(ctx){const n=ctx.M.modules.current(ctx.s)?.name;if(n==='promotion-show')return gazette(ctx);if(n==='promotion-zoom')return gazette(ctx,true);if(n==='promotion-result')return reward(ctx);return oldRender(ctx);};
U.logicalHeight=(s,M)=>['promotion-show','promotion-zoom','promotion-result'].includes(M.modules.current(s)?.name)?1334:oldHeight?.(s,M);
ExtraScreens.controls=ctx=>['promotion-show','promotion-zoom','promotion-result'].includes(ctx.M.modules.current(ctx.s)?.name)?'':oldControls(ctx);
function gate(ctx){const {s,img,action}=ctx,opening=s.phase==='gate-opening',duration=1.8,elapsed=opening?Math.max(0,duration-s.delay):0;
 return `<section class="r35-gate-scene ${opening?'is-opening':''}" style="--gate-time:${duration}s;--gate-elapsed:-${elapsed}s" aria-label="推开坊市大门"><div class="gate-bg">${img('opening.ui.market.fallback','full','坊市街景')}</div><div class="r35-gate-light" aria-hidden="true"></div><div class="r35-gate-doors">${img('opening.gate.door.left','door left-door','左门')}${img('opening.gate.door.right','door right-door','右门')}</div>${img('opening.gate.frame','gate-frame','门框')}<div class="r35-gate-caption" role="status">${opening?'坊市大门缓缓开启':'城南坊市'}</div>${action(opening?'开启中…':'推开坊市大门','gate-open','','gold-button gate-button',opening)}</section>`;
}
root.DemoFeedback=Object.freeze({build:'20261203-r35',gateDuration:1.8,gate});
const shopUpdate=root.ShopUI.update;
const feedbackAsset=name=>'assets/gemini-feedback-r35/'+name+'.webp';
function grillArt(layer,g,c,p,t){
 const dish={100101:'skewer',100105:'wing-rice',100109:'lamb-chop'}[g.id];if(!dish)return;
 layer.classList.add('r35-grill');
 for(const unit of layer.querySelectorAll('.stall-food-unit')){
  const cooked=unit.querySelector('.stall-food');if(!cooked)continue;
  const src=feedbackAsset('food-'+dish+'-cooked');if(cooked.getAttribute('src')!==src)cooked.src=src;
  let raw=unit.querySelector('.r35-food-raw');if(!raw){raw=document.createElement('img');raw.className='r35-food-raw';raw.alt='';raw.draggable=false;unit.append(raw);}
  const rawSrc=feedbackAsset('food-'+dish+'-raw');if(raw.getAttribute('src')!==rawSrc)raw.src=rawSrc;
  raw.style.opacity=c?String(1-Math.max(0,Math.min(1,(p-.15)/.65))):'0';
 }
 if(!layer.querySelector('.r35-cooking-tools')){const tools=document.createElement('span');tools.className='r35-cooking-tools';tools.setAttribute('aria-hidden','true');tools.innerHTML=['fan','sauce-brush','spice-bottle'].map(n=>`<img class="r35-tool r35-tool-${n}" src="${feedbackAsset('tool-'+n)}" alt="" draggable="false">`).join('');layer.append(tools);}
 const phase=p*6,fan=layer.querySelector('.r35-tool-fan'),brush=layer.querySelector('.r35-tool-sauce-brush'),spice=layer.querySelector('.r35-tool-spice-bottle');
 fan.hidden=!c||phase<.7||phase>=4.2;brush.hidden=!c||phase<4.2||phase>=4.96667;spice.hidden=!c||phase<4.96667||phase>=5.63333;
 fan.style.transform=`rotate(${-15+Math.sin(t*15)*18}deg)`;
 brush.style.left=(25+45*Math.max(0,Math.min(1,(phase-4.2)/.76667)))+'%';brush.style.transform=`rotate(${Math.sin(t*22)*9}deg)`;
 spice.style.left=(35+35*Math.max(0,Math.min(1,(phase-4.96667)/.66666)))+'%';spice.style.transform=`translateY(${Math.sin(t*35)*3}px) rotate(-20deg)`;
}
root.ShopUI.update=function(stage,s,M,D){shopUpdate(stage,s,M,D);
 for(const ws of stage.querySelectorAll('.stall-workstation[data-value]')){
  const id=+ws.dataset.value,g=M.good(id),c=s.cooking[id],layer=ws.querySelector('.stall-layered-cooking:not(.r28-motion)');if(!g||!layer)continue;
  const p=c?Math.min(1,Math.max(0,1-c.remaining/(c.total||c.remaining))):1,t=c?Math.max(0,(c.total||c.remaining)-c.remaining):0;
  if(g.type===1)grillArt(layer,g,c,p,t);
  ws.dataset.cookPhase=c?String(Math.min(3,Math.floor(p*4))):'ready';
  for(const [i,unit] of [...layer.querySelectorAll('.stall-food-unit')].entries()){
   const reference=root.ZHUIXU_COOKING_MOTION,frame=reference?.frames[Math.min(180,Math.round(p*180))],pose=frame?.[i];
   if(c&&g.type===1&&pose){unit.style.left=pose[0]+'%';unit.style.top=pose[1]+'%';unit.style.transform=`translate(-50%,-50%) rotate(${pose[2]}deg)`;ws.dataset.motionSource='zhuixu-food-slots';ws.dataset.sourceFrame=String(Math.min(180,Math.round(p*180)));ws.dataset.motionStage=reference.phases.find(x=>p*6>=x.start&&p*6<x.end)?.name||'起串出餐';}
   else{unit.style.left='';unit.style.top='';unit.style.transform=c&&g.type===4?`translateY(${-Math.sin(p*Math.PI)*3}px)`:'';if(!c){delete ws.dataset.sourceFrame;delete ws.dataset.motionStage;}}
   unit.style.opacity=c&&g.type===2?String(.35+.65*Math.max(0,Math.min(1,p*5-i))):'';
  }
  if(g.type===2){let stream=layer.querySelector('.r35-pour-stream');if(!stream){stream=document.createElement('i');stream.className='r35-pour-stream';stream.setAttribute('aria-hidden','true');layer.append(stream);}const index=Math.min(4,Math.floor(p*5)),pos=[[57,54],[78,54],[36,74],[57,74],[78,74]][index];stream.style.left=(pos[0]+10)+'%';stream.style.top=(pos[1]-18)+'%';stream.hidden=!c||p<.04||p>.96;}
  const progress=ws.querySelector('.stall-cook-track');if(progress){progress.setAttribute('role','progressbar');progress.setAttribute('aria-label',g.name+'制作进度');progress.setAttribute('aria-valuemin','0');progress.setAttribute('aria-valuemax','100');progress.setAttribute('aria-valuenow',String(Math.round(p*100)));}
 }
};
})(globalThis);
