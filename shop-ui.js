(function(root){'use strict';
const A=root.STALL_ASSETS;
// Explicit isolated art-review route. Unapproved r28 art never enters normal play.
const cookingCandidate=new URLSearchParams(root.location?.search||'').get('qa')==='1'&&new URLSearchParams(root.location?.search||'').get('cookingPreview')==='r28';
const recipeMotion={
 100101:['穿签备料','滚签炙烤','翻签撒料','收汁起签'],
 100102:['摆盏备汤','倾注酸梅汤','分盏注汤','满盏停流'],
 100103:['葱面下锅','铲箸拌炒','挑面回落','收面出锅'],
 100104:['花酥入炉','面胚起发','花瓣定形','出炉摆盘'],
 100105:['鸡翅入架','翻翅炙烤','慢转收汁','包饭起架'],
 100106:['备盏桃胶','桂露细注','桃胶分盏','甘露满盏'],
 100107:['三鲜下锅','铲箸推拌','三鲜挑炒','拢面出锅'],
 100108:['酥胚入炉','卷酥起层','酥皮鼓起','整酥出炉'],
 100109:['羊排入架','侧翻炙烤','轮转收汁','羊排起架']
};
const motionAsset=(id,state)=>`assets/cooking-r28/food-${id}-${state}.webp`;
function candidateArt(st,g,c,stock,empty,esc){
 const item=(i)=>`<span class="stall-food-unit unit-${i}" style="--unit:${i}"><img class="stall-food" data-motion-item src="${motionAsset(g.id,c?'raw':'ready')}" alt="${esc(g.name)}" draggable="false">${st.type===2?`<img class="r28-fill" src="${motionAsset(g.id,'ready')}" alt="" draggable="false">`:''}</span>`;
 return `<span class="stall-layered-cooking lane-${st.type} r28-motion" data-motion-good="${g.id}"><img class="stall-station-art" src="${empty}" alt="${esc(st.name)}器具" draggable="false"><span class="stall-food-layer">${Array.from({length:5},(_,i)=>item(i)).join('')}</span>${st.type===2?`<img class="r28-tool r28-pour" src="assets/cooking-r28/pour-${g.id}.webp" alt="" draggable="false">`:st.type===3?`<img class="r28-tool r28-chopstick" src="assets/cooking-r28/chopstick-${g.id}.webp" alt="" draggable="false">`:''}</span>`;
}
function updateCandidate(layer,g,c,stock){
 const info=cookInfo(g.type,c,stock),p=info.ratio,t=c?Math.max(0,(c.total||c.remaining)-c.remaining):0;
 layer.dataset.motionPhase=c?String(info.step):'ready';
 layer.querySelectorAll('.stall-food-unit').forEach((unit,i)=>{
  const img=unit.querySelector('[data-motion-item]'),fill=unit.querySelector('.r28-fill'),active=c&&(g.type!==3||i===0);
  unit.classList.toggle('is-empty-slot',c?!active:i>=info.stock);
  const state=c?(p<.18?'raw':p<.86?'cooking':'ready'):'ready';
  // The cut-open egg-yolk serving image is not a continuous whole-puff frame.
  const src=motionAsset(g.id,g.id===100108&&state==='ready'?'cooking':g.type===2&&c?'raw':state);
  if(img.getAttribute('src')!==src)img.src=src;
  let x=0,y=0,r=0,sx=1,sy=1;
  if(c){const wave=Math.sin(t*(g.id===100107?15:10)+i*.65),heat=Math.sin(p*Math.PI);
   if(g.id===100101){sx=1-Math.abs(wave)*.16;r=-12+wave*9;y=-Math.abs(wave)*2;}
   if(g.id===100105){r=-12+wave*16;y=-Math.abs(wave)*5;}
   if(g.id===100109){r=-12+Math.sin(t*6+i)*7;sx=1-Math.abs(Math.sin(t*6+i))*.22;}
   if(g.type===3){x=wave*(g.id===100107?7:3);y=-Math.max(0,wave)*(g.id===100107?12:19);r=wave*5;}
   if(g.id===100104){sx=1+heat*.04;sy=1+heat*.12;y=-heat*2;}
   if(g.id===100108){sx=1+heat*.09;sy=1+heat*.07;r=p<.25?wave*7:0;}
  }
  unit.style.transform=`translate(${x}px,${y}px) rotate(${r}deg) scale(${sx},${sy})`;
  if(g.type===3)unit.classList.toggle('r28-in-pan',!!c);
  if(fill){const amount=c?Math.max(0,Math.min(1,p*5-i)):1;fill.style.clipPath=`inset(${(1-amount)*100}% 0 0)`;}
 });
 const tool=layer.querySelector('.r28-tool');if(tool){tool.style.visibility=c&&p>.08&&p<.9?'visible':'hidden';if(g.type===3)tool.style.transform=`translate(${Math.sin(t*12)*7}px,${-Math.max(0,Math.sin(t*12))*13}px) rotate(${Math.sin(t*12)*9}deg)`;else{const i=Math.min(4,Math.floor(p*5)),pos=[[57,54],[78,54],[36,74],[57,74],[78,74]][i];tool.style.left=(pos[0]+8)+'%';tool.style.top=(pos[1]-19)+'%';tool.style.transform=`scaleX(${g.id===100106?.7:1})`;}}
 const ws=layer.closest('.stall-workstation');ws.classList.toggle('is-cooking',!!c);
}
const number=n=>root.GameUI.number(n);
const pic=(id,cls='',alt='')=>`<img class="${cls}" src="${A[id]}" alt="${alt}" draggable="false">`;
const artButton=(id,label,action,cls='',value='',disabled=false)=>`<button class="stall-art-button ${cls}" data-action="${action}" data-value="${value}" aria-label="${label}" ${disabled?'disabled':''}>${pic(id)}<span>${label}</span></button>`;
function food(g,cls=''){const dish=root.RecoveryModel.good(g)?.dishIcon,asset=root.GeminiUI?.all.find(a=>a.id===dish);if(asset)return '<img class="stall-food '+cls+'" src="'+root.GeminiUI.base+asset.file+'" alt="'+root.RecoveryModel.good(g).name+'" draggable="false">';const id={100101:'stall-food-skewer',100102:'stall-food-plum-soup',100103:'stall-noodle-station-composite'}[g];return id&&A[id]?pic(id,'stall-food '+cls):'<span class="stall-unopened-recipe">未开放</span>';}
function cookInfo(type,c,stock){
 const cfg=root.STALL_COOKING_FRAMES?.[type];
 if(c){
  const total=c.total||c.remaining||1;
  const ratio=Math.min(0.999,Math.max(0,1-c.remaining/total));
  const step=Math.min(3,Math.floor(ratio*4));
  return {isCooking:true,ratio,step,src:cfg?cfg.frames[step]:'',stage:cfg?cfg.stages[step]:'制作中',clip:c.clip||'zhizuo_3',stock:Math.min(5,Math.max(0,stock||0))};
 }
 const s=Math.min(5,Math.max(0,stock||0));
 return {isCooking:false,ratio:0,step:-1,src:cfg?cfg.stocks[s]:'',stage:'',clip:'zhizuo_0',stock:s};
}
function oven(g,c,stock){
 const info=cookInfo(4,c,stock);
 const src=info.src||'assets/stall-v14/stall-oven-reference-r16.webp';
 return `<img class="stall-station-art stall-oven-reference" data-station-art="4" data-good-id="${g.id}" src="${src}" alt="梅花酥烘炉" draggable="false">`;
}
function grill(g,stock=3,c=null){
 const info=cookInfo(1,c,stock);
 const stateCls=c?`is-cooking-grill step-${info.step}`:`stock-${info.stock}`;
 return `<span class="stall-recipe-grill ${stateCls}" data-grill-good="${g}"><img class="stall-station-art" src="assets/stall-v14/stall-empty-grill-r13.webp" alt="炭火烤炉" draggable="false">${[0,1,2].map(i=>food(g,'stall-grill-food food-'+i+(!c&&i>=info.stock?' is-empty-slot':''))).join('')}</span>`;
}
function stationArt(st,g,c,stock,esc){
 const info=cookInfo(st.type,c,stock),cfg=root.STALL_COOKING_FRAMES?.[st.type];
 const empty=st.type===1?'assets/stall-v14/stall-empty-grill-r13.webp':st.type===2?'assets/cooking-r25/soup-barrel-only.webp':cfg.stocks[0];
 if(cookingCandidate&&recipeMotion[g.id])return candidateArt(st,g,c,stock,empty,esc);
 if(st.type===3)return `<span class="stall-layered-cooking lane-3"><img class="stall-station-art" src="${empty}" alt="铁板器具" draggable="false"><img class="stall-noodle-action ${!c&&!stock?'is-empty-slot':''}" data-noodle-action src="${noodleFrame(c,stock,cfg)}" alt="${esc(g.name)}${c?'翻炒中':'成品'}" draggable="false"></span>`;
 return `<span class="stall-layered-cooking lane-${st.type}" style="--cook-progress:${info.ratio}"><img class="stall-station-art" src="${empty}" alt="${esc(st.name)}器具" draggable="false"><span class="stall-food-layer">${Array.from({length:5},(_,i)=>`<span class="stall-food-unit unit-${i} ${!c&&i>=stock?'is-empty-slot':''}" style="--unit:${i}">${food(g.id)}</span>`).join('')}</span></span>`;
}
function noodleFrame(c,stock,cfg){if(!c)return stock?cfg.stocks[3]:cfg.stocks[0];const elapsed=Math.max(0,(c.total||c.remaining)-c.remaining),ratio=1-c.remaining/(c.total||c.remaining||1);return cfg.frames[ratio<.18?0:ratio>.86?3:1+Math.floor(elapsed/.16)%2];}
function cookFx(type,gid,info){
 return `<span class="stall-cook-fx fx-type-${type}" data-cook-fx="${gid}" aria-hidden="true"><i class="fx-glow"></i><i class="fx-flame f1"></i><i class="fx-flame f2"></i><i class="fx-particle p1"></i><i class="fx-particle p2"></i><i class="fx-particle p3"></i><i class="fx-steam s1"></i><i class="fx-steam s2"></i></span>`;
}
const task=(s,M,esc)=>root.GameUI.task(s,M,esc);
function render({s,M,D,esc,business,showTask=true}){
 const t=M.row(s),p=Math.min(t.set,M.progress(s)),ready=M.ready(s),cost=D.costs[s.level-1],income=M.income(s),upgrade=M.modules.shopUpgradeQuote(s),ten=!!s.uiPreferences?.upgradeTen&&M.modules.shopTenEligible(s);
 let html=`<div class="stall-screen"><div class="stall-scene">${pic('background','stall-background','城南坊市街景')}<div class="stall-customers-layer">`;
 const CM=root.CustomerMotion;
 for(const o of s.orders){const pos=o.pos,info=CM?CM.pickInfo(o.customer):{id:['strongman','scholar','fan-lady'][o.customer%3],name:'顾客',review:'满意 · 好吃！'},attrs=CM?CM.inlineAttrs(o):{wrapStyle:'',imgStyle:'',bubbleStyle:'',bubbleClass:'',reviewClass:'',state:''};html+=`<div class="stall-customer slot-${pos} ${o.done?((o.feedbackRemaining||0)>0?'is-satisfied':(o.departureRemaining||0)>0?'is-leaving':'is-departed'):''} ${o.arrive>0?'is-arriving':''}" data-order="${o.id}" data-customer-id="${info.id}" style="${attrs.wrapStyle}"><div class="stall-customer-body"><img src="${A[info.id]||A.strongman}" alt="${esc(info.name)}" draggable="false" style="${attrs.imgStyle}"></div><div class="stall-order ${o.done?'is-complete':''} ${attrs.bubbleClass||''}" style="${attrs.bubbleStyle}">${pic(o.done?'stall-happy-bubble':'stall-order-bubble','stall-order-frame')}${o.done?`<span class="stall-customer-review ${attrs.reviewClass||''}">${esc(info.review)}</span>`:`<div class="stall-order-needs">${o.needs.map(n=>`<div class="stall-need ${n.finish>=n.count?'is-served':''}">${food(n.goods)}<b>${Math.max(0,n.count-n.finish)}</b></div>`).join('')}</div>`}</div></div>`;}
 html+=`</div><div class="stall-counter" aria-hidden="true"></div>${pic('stall-lacquer-food-box','stall-food-box','漆木食盒')}`;
 const stations=[{type:2,id:'stall-soup-station-composite',name:'酸梅汤',level:20},{type:3,id:'stall-noodle-station-composite',name:'铁板炒面',level:40},{type:1,id:'stall-grill-station-composite',name:'孜然烤肉串',level:1},{type:4,id:'stall-oven-station-composite',name:'点心烘炉',level:60}];
 for(const st of stations){
  const g=M.stationGood(s,st.type),c=g&&s.cooking[g.id],stock=g?s.inventory[g.id]||0:0;
  if(!g)continue;
  const info=cookInfo(st.type,c,stock);
  html+=`<button class="stall-workstation station-${st.type} ${!g?'is-locked':''} ${c?'is-cooking step-'+info.step:'stock-'+info.stock}" data-action="${g?'device':'shop-locked'}" data-value="${g?.id||''}" data-station-type="${st.type}" data-cook-step="${c?info.step:''}" data-stock="${info.stock}" data-clip="${info.clip}" aria-label="${esc(g?g.name+'工位，库存'+stock:st.name+'，'+st.level+'级解锁')}">${stationArt(st,g,c,stock,esc)}${cookFx(st.type,g.id,info)}<span class="stall-stock">${g?`<i>${stock}/5</i>${c?'<span class="stall-cook-track"><b data-cook-progress="'+g.id+'" style="width:'+(info.ratio*100).toFixed(1)+'%"></b></span>':''}`:st.level+'级解锁'}</span></button>`;
 }
 if(Array.isArray(s.sales)&&s.sales.length){
  for(const sale of s.sales){
   const ord=s.orders.find(o=>o.id===sale.order),stType=M.stationType(M.good(sale.goods));
   if(ord&&stType)html+=`<div class="stall-flying-dish from-station-${stType} to-slot-${ord.pos}" data-sale-id="${sale.id}" aria-hidden="true">${food(sale.goods)}</div>`;
  }
 }
 html+=`${pic('stall-fan-hand','stall-fan-hand'+(s.cooking[M.stationGood(s,1)?.id]?' is-fanning':''),'执扇手势')}${cookingCandidate?'<span class="r28-candidate-label">九食品动作候选 r28 · 未批准</span>':''}</div>`;
 if(M.modules.autoEligible(s))html+=`<button class="stall-art-button stall-auto stall-auto-toggle" data-action="module-auto-toggle" aria-pressed="${!!s.shopAutomation?.enabled}" aria-label="${s.shopAutomation?.enabled?'自动经营中':'自动经营'}">${pic('stall-auto-badge')}<span>${s.shopAutomation?.enabled?'自动中…':'自动经营'}</span></button>`;
 html+=root.GameUI.wallet(s);
 html+=artButton('stall-business-badge','业务','business','stall-business')+artButton('stall-employee-badge','员工','employee-info','stall-employee');
 if(showTask)html+=task(s,M,esc);
 html+=`<div class="stall-shopbar"><div class="stall-shop-title" role="img" aria-label="美食摊"><span class="stall-title-accessible">美食摊</span></div><b>${s.level}级</b><button class="stall-info" data-action="shop-resource-info" data-value="copper" aria-label="营业收入说明"><img src="assets/ui-unified-r37/common-info.webp" alt="" draggable="false"></button><div class="stall-shop-income">${pic('stall-copper-icon')}<span data-shop-income>${number(income)}铜币/秒</span></div></div>`;
 html+=`<section class="stall-management"><div class="stall-panel-frame" aria-hidden="true"></div><div class="stall-income-card"><p>每秒收入：<strong>${number(income)}铜币/秒</strong></p><p>伙伴加成：<strong>+${(M.modules.staffRatio(s)/100).toFixed(1)}%</strong></p></div>${artButton('stall-expand-button','拓展','expand-info','stall-expand')}${artButton('stall-upgrade-button',s.level>=M.maxLevel?'已满级':'升级','upgrade','stall-upgrade','',!s.upgradeVisible||s.level>=M.maxLevel||s.money<cost)}<div class="stall-expand-cost">${pic('stall-deed-icon')}<span>待开放</span></div><div class="stall-upgrade-cost">${pic('stall-copper-icon')}<span data-shop-cost>${s.level>=M.maxLevel?'—':number(upgrade.cost)}</span></div><div class="stall-shop-level">${s.level}级 <b>➜</b> ${s.level>=M.maxLevel?M.maxLevel+'级':(ten?upgrade.targetLevel:Math.min(M.maxLevel,s.level+1))+'级'}</div><button class="stall-ten ${ten?'is-checked':''}" data-action="module-shop-toggle-ten" role="checkbox" aria-checked="${ten}" ${s.guide||!s.upgradeVisible||s.level>=M.maxLevel||!M.modules.shopTenEligible(s)?'disabled':''}><i>${ten?'✓':''}</i>连升十级</button>${!M.modules.shopTenEligible(s)?'<span class="stall-ten-condition">身份3级开放</span>':''}</section>`;
 if(s.open)html+=root.GameUI.back('return-map','stall-back');
 html+='</div>';if(s.business)html+=business();return html;
}
function update(stage,s,M,D){
 for(const [sel,value]of [['[data-shop-income]',number(M.income(s))+'铜币/秒']]){const el=stage.querySelector(sel);if(el)el.textContent=value;}
 const costEl=stage.querySelector('[data-shop-cost]');if(costEl)costEl.textContent=s.level>=M.maxLevel?'—':number(M.modules.shopUpgradeQuote(s).cost);
 const btn=stage.querySelector('.stall-upgrade');if(btn)btn.disabled=!s.upgradeVisible||s.level>=M.maxLevel||s.money<D.costs[s.level-1];
 for(const el of stage.querySelectorAll('[data-cook-progress]')){const c=s.cooking[el.dataset.cookProgress];if(c)el.style.width=Math.min(100,Math.max(0,1-c.remaining/(c.total||c.remaining))*100)+'%';}
 for(const ws of stage.querySelectorAll('.stall-workstation[data-value]')){
  const gid=+ws.dataset.value,g=M.good(gid);if(!g)continue;
  const c=s.cooking[gid],stock=s.inventory[gid]||0,info=cookInfo(g.type,c,stock);
  ws.dataset.cookStep=c?String(info.step):'';
  ws.dataset.stock=String(info.stock);
  ws.dataset.clip=info.clip;
  ws.classList.remove('step-0','step-1','step-2','step-3','stock-0','stock-1','stock-2','stock-3','stock-4','stock-5');
  ws.classList.add(c?'step-'+info.step:'stock-'+info.stock);
  const layer=ws.querySelector('.stall-layered-cooking');
  if(layer){layer.style.setProperty('--cook-progress',info.ratio);layer.querySelectorAll('.stall-food-unit').forEach((el,i)=>el.classList.toggle('is-empty-slot',!c&&i>=stock));}
  const noodles=ws.querySelector('[data-noodle-action]');
  if(noodles){const src=noodleFrame(c,stock,root.STALL_COOKING_FRAMES[3]);if(noodles.getAttribute('src')!==src)noodles.src=src;noodles.classList.toggle('is-empty-slot',!c&&!stock);}
  if(layer?.classList.contains('r28-motion'))updateCandidate(layer,g,c,stock);
  const grillEl=ws.querySelector('[data-grill-good]');
  if(grillEl){
   grillEl.className=`stall-recipe-grill ${c?'is-cooking-grill step-'+info.step:'stock-'+info.stock}`;
   const items=grillEl.querySelectorAll('.stall-grill-food');
   items.forEach((item,idx)=>item.classList.toggle('is-empty-slot',!c&&idx>=info.stock));
  }
 }
 root.CustomerMotion?.sync(stage,s);
}
root.ShopUI={render,update,number,food,task,cookInfo};
})(globalThis);
