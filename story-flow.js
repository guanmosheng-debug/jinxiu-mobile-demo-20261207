(function(root){'use strict';
const M=root.RecoveryModel,D=root.STORY_FLOW_DATA,old={fresh:M.fresh,load:M.load,command:M.command,tick:M.tick};
const clone=x=>JSON.parse(JSON.stringify(x)),top=s=>M.modules.current(s)?.name,hero=s=>M.modules.hero(s),research=s=>s.workshop?.progress?.now_progress||0;
const lines=(scene,from,to)=>D.scenes.find(x=>x.id===scene).beats.filter((_,i)=>from===undefined||(i+1>=from&&i+1<=(to??from)));
const revised=id=>D.revisions.find(x=>x.id===id).beats.map((b,i)=>({...b,id:id+'.revision.'+(i+1),kind:'dialogue'}));
const feedback=(key,id)=>root.DEMO_FEEDBACK_NARRATIVE?.[key]?.map((b,i)=>({...b,id:id+'.r35.'+(i+1),speaker:b.speaker==='养家大哥'?'大哥':b.speaker}));
const log=(s,action,data={})=>s.events.push({sequence:++s.receipt,action,...data});
const has=(s,action)=>s.events.some(e=>e.action===action),unlocked=(s,id)=>s.unlocked.includes(id),assigned=s=>Object.values(M.modules.init(s).identity.assignments).includes(21001);
function init(s){return s.storyFlow||(s.storyFlow={version:1,read:[],active:null,history:[],served:{}});}
const read=(s,id)=>init(s).read.includes(id),served=(s,id)=>(init(s).served[id]||0)>0;
const goodsId=name=>root.RECOVERY_DATA.goods.find(g=>g.name.includes(name))?.id;
// The split points below bind authored lines to real outcomes. They never grant
// resources, complete a task, upgrade a building or substitute for player input.
const units=[
 {id:'A03.departure',beats:lines('A03',2),when:s=>s.wardrobeConfirmed&&!s.gateOpened},
 {id:'B01.welcome',beats:lines('B01',1,7),when:s=>s.gateOpened&&!s.renovated&&!top(s)},
 {id:'B01.renovate',beats:lines('B01',8),guideId:1001,expect:s=>['map-store'],when:s=>read(s,'B01.welcome')&&s.guide===1001&&!top(s)},
 {id:'B01.open',beats:lines('B01',9),guideId:1003,expect:s=>['map-store'],when:s=>s.renovated&&!s.open&&s.guide===1003&&!s.delay&&!top(s)},
 {id:'B02.arrival',beats:lines('B02',1,2),when:s=>s.open&&!s.delay&&s.orders.some(o=>o.arrive<=0)&&!top(s)},
 {id:'B02.aroma',beats:lines('B02',3),bubble:true,when:s=>has(s,'food.make')},
 {id:'B02.cooked',beats:lines('B02',4),guideId:1007,expect:s=>['device',M.active(s,1)?.id],when:s=>s.guide===1007&&!s.delay&&(s.inventory[100101]||0)>0},
 {id:'B02.hand',beats:lines('B02',6),guideId:1008,expect:s=>['device',M.active(s,1)?.id],when:s=>s.guide===1008&&!s.delay},
 {id:'B02.goodbye',beats:lines('B02',7),guideId:1009,expect:s=>['device',M.active(s,1)?.id],when:s=>s.guide===1009&&!s.delay},
 {id:'B02.served',beats:lines('B02',5),bubble:true,when:s=>s.sold>=1},
 {id:'B02.upgrade',beats:lines('B02',8),guideId:1010,expect:s=>['upgrade'],when:s=>s.guide===1010&&!s.delay&&s.upgradeVisible},
 {id:'B02.level',beats:lines('B02',9),guideId:1012,expect:s=>['upgrade'],when:s=>s.guide===1012},
 {id:'B02.business',beats:lines('B02',10),guideId:1013,expect:s=>['business'],when:s=>s.guide===1013},
 {id:'B02.business-info',beats:lines('B02',11),guideId:1014,when:s=>s.business&&s.guide===1014&&!s.delay,finish:'business-info'},
 {id:'UI.shop-ten',beats:[{id:'UI.shop-ten.1',speaker:'引导',kind:'guide',text:'可开启升十级'}],expect:s=>['module-shop-toggle-ten'],when:s=>s.phase==='shop'&&!top(s)&&!s.business&&!s.guide&&s.upgradeVisible&&M.modules.shopTenEligible(s)&&!s.uiPreferences?.upgradeTen},
 {id:'B03.drink',beats:lines('B03',1,2),when:s=>unlocked(s,100102)&&!(init(s).unlockDelay?.[100102]>0)},
 {id:'B03.tasted',beats:lines('B03',3),bubble:true,when:s=>served(s,100102)},
 {id:'B03.noodles',beats:lines('B03',4,6),when:s=>unlocked(s,100103)&&!(init(s).unlockDelay?.[100103]>0)},
 {id:'B04.visit',beats:lines('B04',1),guideId:1100,when:s=>s.claimed.includes(1200)&&!M.modules.init(s).returned&&!top(s)},
 {id:'B04.return',beats:lines('B04',2),guideId:1101,expect:s=>['return-map'],when:s=>read(s,'B04.visit')&&!M.modules.init(s).returned&&s.phase==='shop'&&!top(s)},
 ...['B05','B06','B07','B08'].map((id,i)=>({id:id+'.meeting',beats:lines(id,1,id==='B08'?7:999),when:s=>top(s)==='meeting'&&(i===0||read(s,['B05','B06','B07'][i-1]+'.meeting')),finish:id==='B08'?'meeting':null})),
 {id:'B08.plan',beats:lines('B08',8),guideId:3800,expect:s=>['task'],when:s=>M.modules.init(s).target.introduced&&s.task===1300&&s.phase==='map'&&!top(s)},
 {id:'B08.promote',beats:lines('B08',9),guideId:1103,expect:s=>['module-promote'],when:s=>top(s)==='identity'&&M.modules.init(s).target.introduced&&M.modules.init(s).identityLevel===1&&M.modules.promotion(s)?.canPromote},
 {id:'B09.gazette',beats:lines('B09'),when:s=>top(s)==='promotion-show'&&M.modules.init(s).promotionWait<=3},
 {id:'B10.partner',beats:feedback('brother','B10')||lines('B10'),when:s=>top(s)==='promotion-plot',finish:'partner'},
 {id:'B11.assign',beats:lines('B11',1),when:s=>!!hero(s)&&!M.modules.init(s).identity.promotion&&!assigned(s)},
 {id:'B11.slot',beats:lines('B11',2),guideId:1210,expect:s=>['module-select',100101],when:s=>top(s)==='staff'&&!assigned(s)&&!!hero(s)},
 {id:'B11.assigned',beats:lines('B11',3),guideId:1211,expect:s=>['module-preview',21001],when:s=>top(s)==='select'&&!assigned(s)&&!!hero(s)},
 {id:'B12.skill',beats:lines('B12',1),guideId:1214,expect:s=>['return-map'],when:s=>assigned(s)&&s.phase==='shop'&&!top(s)},
 {id:'B12.upgrade',beats:lines('B12',2),guideId:1218,expect:s=>['module-skill-up',100001],when:s=>top(s)==='skills'&&hero(s)?.skills[100001]?.level===1},
 ...(feedback('workshop','B13.introduction')?[{id:'B13.introduction',beats:feedback('workshop','B13.introduction'),when:s=>research(s)===0&&M.modules.init(s).onboarding==='research'&&!!hero(s)&&assigned(s)&&top(s)!=='workshop'}]:[]),
 {id:'B13.workshop',beats:revised('B13'),guideId:1223,expect:s=>['module-research'],when:s=>research(s)>=1&&top(s)==='workshop'},
 {id:'B14.experience',beats:lines('B14',1),guideId:3940,bright:true,when:s=>research(s)>=5},
 {id:'B14.partner',beats:lines('B14',2),guideId:1225,expect:s=>['module-tab','heroes'],when:s=>read(s,'B14.experience')&&top(s)==='workshop'&&hero(s)?.level===1},
 {id:'B14.return',beats:lines('B14',3),guideId:1228,expect:s=>['module-hero-up'],when:s=>research(s)>=5&&top(s)==='hero'&&hero(s)?.level===2},
 {id:'B15.chicken',beats:lines('B15',1),bubble:true,when:s=>served(s,goodsId('鸡翅包饭'))},
 {id:'B15.lamb',beats:revised('B15'),when:s=>unlocked(s,goodsId('烤羊排'))&&!(init(s).unlockDelay?.[goodsId('烤羊排')]>0)},
 {id:'B16.reached',beats:lines('B16',1,2),when:s=>M.modules.init(s).target.info?.stage_id===1&&M.modules.target(s)?.canRequestClaim},
 {id:'B16.receipt',beats:revised('TARGET').slice(0,1),when:s=>s.events.some(e=>e.action==='target.claimed'&&e.stage===1)&&s.ledger.some(e=>e.origin==='target.1'&&e.amount>0)},
 {id:'B16.next',beats:revised('TARGET').slice(1),when:s=>read(s,'B16.receipt')&&M.modules.init(s).target.info?.stage_id===2&&M.modules.init(s).target.pendingSuccess===null},
 {id:'NEGOTIATION.prepare',beats:revised('NEGOTIATION'),when:s=>top(s)==='negotiation'&&research(s)===30&&s.task===3200}
];
// Narrative cues belong to the screen and milestone that produced them.
function safe(s,u){const n=top(s);if(u.id.includes('.meeting'))return n==='meeting';if(u.id==='B09.gazette')return n==='promotion-show';if(u.id==='B10.partner')return n==='promotion-plot';if(n==='meeting'||n?.startsWith('promotion-')||s.phase==='story'||s.phase==='contract'||s.phase==='wardrobe')return false;
 if(u.id.startsWith('B02.')||u.id.startsWith('B03.')||u.id.startsWith('B15.')||['B04.visit','B11.assign','B12.skill','UI.shop-ten'].includes(u.id))return s.phase==='shop'&&!n;
 if(u.id==='B14.experience')return n==='workshop';
 return true;}
function obsolete(s,u){const mod=M.modules.init(s),p=research(s),h=hero(s);
 if(u.id.startsWith('B02.')&&(s.claimed.includes(1200)||mod.returned||(!s.guide&&(s.upgradeVisible||s.level>3))))return 'first-shop-tutorial-passed';
 if(u.id==='B02.arrival'&&(s.sold>0||has(s,'food.make')))return 'first-customer-already-served-or-cooking';
 if(u.id.startsWith('B03.')&&mod.returned)return 'first-business-introduction-passed';
 if(u.id==='B12.skill'&&(p>0||(h?.skills[100001]?.level||0)>1))return 'first-skill-upgrade-passed';
 if(u.id==='B13.introduction'&&p>0)return 'workshop-already-started';
 if(u.id==='B13.workshop'&&p>=5)return 'first-workshop-operation-passed';
 if(u.id==='B14.experience'&&(p>=10||(h?.level||0)>=3))return 'first-partner-growth-passed';
 return null;}
function retireObsolete(s){const f=init(s);for(const u of units){if(read(s,u.id)&&f.active?.id!==u.id)continue;const reason=obsolete(s,u);if(!reason)continue;if(!read(s,u.id))f.read.push(u.id);(f.retired||={})[u.id]=reason;if(f.active?.id===u.id)f.active=null;log(s,'story.retired',{unit:u.id,reason});}}
function sync(s){const f=init(s);retireObsolete(s);if(f.active){const active=units.find(u=>u.id===f.active.id);if(active&&safe(s,active))return;f.active=null;}const u=units.find(u=>!read(s,u.id)&&safe(s,u)&&u.when(s));if(u){f.active={id:u.id,cursor:0,elapsed:0};log(s,'story.started',{unit:u.id});}}
// One source beat becomes one complete, concise utterance. Never split by character count.
function legacySplitBeat(b,sourceIndex){
 if(b.kind==='stage')return [{...b,sourceIndex,sourceId:b.id}];
 const tokens=b.text.match(/（[^（）]*）|\([^()]*\)|【[^】]*】|\d+(?:铜币\/秒|分\d+秒|秒)?|[\s\S]/gu)||[];
 const parts=[];let text='',length=0;
 for(const token of tokens){const n=/^(?:（|\()/.test(token)?0:[...token].length;if(n>10)throw Error('Unpageable source token '+b.id);if(length+n>10){parts.push(text);text='';length=0;}text+=token;length+=n;if(/[，。！？；]$/.test(token)&&length){parts.push(text);text='';length=0;}}
 if(text)parts.push(text);
 return parts.map((text,i)=>({...b,id:b.id+'.page.'+(i+1),text,sourceIndex,sourceId:b.id}));
}

for(const u of units){u.sourceBeats=u.beats;u.legacyPageSources=u.sourceBeats.flatMap(legacySplitBeat).map(b=>b.sourceIndex);
 u.beats=u.sourceBeats.map((b,sourceIndex)=>{const patch=D.conciseDialogue?.entries[b.id];if(patch&&patch.originalText!==b.text)throw Error('Concise dialogue source changed: '+b.id);return {...b,text:patch?patch.text:b.text,sourceIndex,sourceId:b.id};});}
function current(s){const a=init(s).active,u=a&&units.find(u=>u.id===a.id);return u?{unit:u,beat:u.beats[a.cursor],cursor:a.cursor}:null;}
function migrateCursor(f){if(f.pagingVersion===2)return;const a=f.active,u=a&&units.find(u=>u.id===a.id);if(u&&f.pagingVersion===1){const i=u.legacyPageSources[a.cursor];if(Number.isInteger(i))a.cursor=i;else f.active=null;}if(f.active)f.active.elapsed=0;f.pagingVersion=2;}
function advance(s,skip,operation=false){const f=init(s),a=f.active,u=a&&units.find(u=>u.id===a.id);if(!u)throw Error('当前没有剧情');
 if(u.expect&&!operation&&!skip)throw Error('请点击引导指向的实际按钮');if(u.expect&&skip)throw Error('请点击引导指向的实际按钮');
 if(!skip&&!operation&&++a.cursor<u.beats.length){a.elapsed=0;return;}
 f.read.push(u.id);f.history.push({unit:u.id,skipped:!!skip});f.active=null;log(s,'story.completed',{unit:u.id,skipped:!!skip});
 if(u.finish==='business-info'){s.guide=1015;s.delay=0.5;}
 if(u.finish==='meeting'){const mod=M.modules.init(s);mod.meeting.cursor=mod.meeting.beats.length-1;old.command(s,'module-meeting-next');}
 if(u.finish==='partner')old.command(s,'module-promotion-next');
 sync(s);
}
function load(raw){const s=old.load(raw);if(!s.storyFlow){const f=init(s);f.migrated=true;
 // Old progress remains authoritative. Do not replay already-passed stories or
 // recreate rewards. Resume the existing encounter/promotion at its current page.
 for(const u of units)if(u.when(s)&&!u.id.includes('.meeting')&&!['B09.gazette','B10.partner','B16.receipt','B16.next','NEGOTIATION.prepare'].includes(u.id))f.read.push(u.id);
 if(M.modules.init(s).returned&&top(s)!=='meeting')for(const id of ['B04.visit','B05.meeting','B06.meeting','B07.meeting','B08.meeting'])if(!f.read.includes(id))f.read.push(id);
 if(hero(s)&&!M.modules.init(s).identity.promotion)for(const id of ['B08.promote','B09.gazette','B10.partner','B11.assign'])if(!f.read.includes(id))f.read.push(id);
 if(s.modules.target.info?.stage_id===2&&s.modules.target.pendingSuccess===null)f.read.push('B16.reached','B16.receipt','B16.next');
 if(top(s)==='meeting'){
  const mod=M.modules.init(s),beat=mod.meeting?.beats[mod.meeting.cursor],encounters=units.filter(u=>u.id.includes('.meeting')),index=encounters.findIndex(u=>u.sourceBeats.some(b=>b.id===beat?.id));
  if(index>=0){for(const u of encounters.slice(0,index))f.read.push(u.id);f.active={id:encounters[index].id,cursor:encounters[index].sourceBeats.findIndex(b=>b.id===beat.id)};}
 }
 if(top(s)==='promotion-plot')f.active={id:'B10.partner',cursor:Math.min(4,Math.max(0,s.modules.promotionBeat||0))};
 }const f=init(s);migrateCursor(f);const u=f.active&&units.find(u=>u.id===f.active.id);if(f.active&&(!u||!Number.isInteger(f.active.cursor)||!u.beats[f.active.cursor]||(u.expect&&!u.when(s))))f.active=null;sync(s);return s;}
M.fresh=()=>{const s=old.fresh();init(s).pagingVersion=2;return s;};M.load=load;
function expected(s){const c=current(s);if(c&&!c.unit.bubble)return c.unit.expect?.(s);const target=M.guideTarget(s);return target?.startsWith('device-')?['device',M.active(s,+target.split('-')[1])?.id]:target?[target]:undefined;}
function allowAction(s,a,v){const c=current(s);if(c&&!c.unit.bubble&&!c.unit.expect)return false;const e=expected(s);if(!e)return true;return e[0]===a&&(e[1]===undefined||String(e[1])===String(v));}
M.command=(s,a,v)=>{const draft=clone(s);let result;const c=current(draft);
 if(a==='narrative-next'||a==='narrative-skip'){advance(draft,a==='narrative-skip');result={kind:a};}
 else{if(!allowAction(draft,a,v))throw Error('请点击引导指向的实际按钮');result=old.command(draft,a,v);if(c?.unit.expect)advance(draft,false,true);if(a==='unlock'){const f=init(draft);(f.unlockDelay||={})[+v]=2.4;}sync(draft);}
 Object.assign(s,draft);return result;};
M.tick=(s,dt,options={})=>{const c=current(s);if(options.pauseGameplay||(c&&!c.unit.expect&&!c.unit.bubble)){old.tick(s,dt,{...options,pauseGameplay:true});return;}const pending=s.sales.map(x=>({...x})),settled=new Set(s.settled);old.tick(s,dt,options);const f=init(s);for(const id in f.unlockDelay)f.unlockDelay[id]=Math.max(0,f.unlockDelay[id]-Math.min(1,dt));for(const sale of pending)if(!settled.has(sale.id)&&s.settled.includes(sale.id))f.served[sale.goods]=(f.served[sale.goods]||0)+1;if(c?.unit.bubble){f.active.elapsed=(f.active.elapsed||0)+Math.min(1,dt);if(f.active.elapsed>=1.5)advance(s,false);}sync(s);};
function render(ctx){const c=current(ctx.s);if(!c)return '';const {esc,action}=ctx,b=c.beat,g=D.originalGuides?.find(g=>g.id===c.unit.guideId),isHero=['我','女主','女主OS'].includes(b.speaker)||(b.speaker==='引导'&&g?.nvzhu===1),brother=b.speaker==='大哥',guide=c.unit.expect,system=!isHero&&(b.speaker==='小金宝'||b.speaker==='引导');
 const NPC_PORTRAITS={'侯府夫人':'marquis-madam-r43','侯府兄长':'brother','假千金':'waner','婉儿':'waner','家仆':'houfu-servant-wc-r40','官差':'official-clerk-r43','官差主簿':'official-clerk-r43'};
 const npcKey=NPC_PORTRAITS[b.speaker];
 const figure=system?ctx.img('guide','narrative-jinbao','小金宝'):isHero?ctx.appearance('narrative-portrait'):brother&&root.PartnerArt&&top(ctx.s)!=='promotion-plot'?PartnerArt.figure('narrative-partner'):npcKey?`<img class="narrative-npc-portrait" src="assets/user/${npcKey}.webp" alt="${esc(b.speaker)}" draggable="false">`:'';
 const mode=guide?' narrative-guide':c.unit.bubble?' narrative-bubble':'';
 return '<section class="narrative-overlay'+mode+'" data-story-unit="'+c.unit.id+'" data-story-beat="'+b.id+'" '+(c.unit.guideId?'data-source-guide="'+c.unit.guideId+'" ':'')+'role="'+(guide||c.unit.bubble?'status':'dialog')+'" aria-label="'+esc(b.speaker)+'的剧情">'+(!guide&&!c.unit.bubble&&!c.unit.bright?'<div class="meeting-shade"></div>':'')+figure+'<div class="module-dialogue narrative-dialogue"><b>'+esc(b.speaker==='引导'?(isHero?(ctx.s.name||'女主'):'小金宝'):b.speaker.replace('气泡',''))+'</b><p aria-live="polite">'+esc(b.text)+'</p>'+(!guide&&!c.unit.bubble?'<div class="narrative-actions">'+action('跳过本段','narrative-skip','','module-button narrative-skip')+action('继续','narrative-next','','module-button confirm-button')+'</div>':'')+'</div></section>';
}
function placeGuide(stage,s){const c=current(s);if(!c?.unit.expect)return;const e=expected(s),target=stage.querySelector('[data-action="'+e[0]+'"]'+(e[1]===undefined?'':'[data-value="'+e[1]+'"]')),panel=stage.querySelector('.narrative-guide .module-dialogue'),actor=stage.querySelector('.narrative-guide .narrative-jinbao,.narrative-guide .narrative-portrait');if(!target||!panel)return;const r=target.getBoundingClientRect(),base=stage.getBoundingClientRect(),scale=base.width/750,y=(r.y-base.y)/scale,h=panel.getBoundingClientRect().height/scale;const pos=Math.max(80,Math.min(y>350?y-h-40:y+r.height/scale+40,stage.offsetHeight-h-30));panel.style.top=pos+'px';if(actor){const rise=Math.min(320,Math.max(60,pos-20));actor.style.top=(pos-rise)+'px';actor.style.setProperty('--guide-portrait-rise',rise+'px');}}
function renderExtra(ctx){const {s,esc,action}=ctx,n=top(s),btn=(label,a,v='',disabled=false)=>action(label,a,v,'module-button',disabled),back=root.GameUI.back('module-close');
 const acquisitionSkin=root.NegotiateUI?.render(ctx);if(acquisitionSkin!=null)return acquisitionSkin;
 if(n==='workshop-map'){const p=research(s),eligible=p===30&&s.task===3200;return `<h1 class="module-title">工坊关卡地图</h1><div class="screen-card"><div class="map-stage">第1条流水线<br>${p}/30</div><div class="map-path">↓</div><div class="map-stage">第2关 · 待收购</div><p>${eligible?'流水线已建成，可以洽谈隔壁摊位。':'完成首关研发与当前主线后，开启下一处谈判。'}</p>${btn('前往洽谈','module-open','negotiation',!eligible)}</div>${back}`;}
 if(n==='negotiation')return `<h1 class="module-title">隔壁摊位 · 收购洽谈</h1><div class="screen-card"><h2>第2关经营权</h2><p>我方伙伴能力 ${Math.floor(hero(s).baseAbility).toLocaleString()}</p><p>对方：隔壁摊位掌柜</p><p>尚未成交，尚未建造。</p>${btn('开始谈判','module-negotiate')}</div>${back}`;
 if(n==='negotiation-running')return `<h1 class="module-title">谈判进行中</h1><div class="screen-card"><h2>第2关 · 隔壁摊位</h2>${root.PartnerArt?.figure('negotiation-partner')||''}<p>双方正在商榷经营权转让。</p><p>本段演示至此，尚未成交。</p>${btn('返回关卡地图','module-negotiation-map')}</div>`;
 return null;
}
root.StoryFlow={init,sync,current,render,renderExtra,units,allowAction,expected,placeGuide};
})(globalThis);
