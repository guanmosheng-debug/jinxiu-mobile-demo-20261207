(function(root){'use strict';
// Developer acceptance fixtures only. No normal-save reads or writes.
const cases=[
 {id:'customers',title:'新版顾客与进退场动作',note:'直接查看沈多金、陆狸奴、顾霓裳；制作并交付餐品后查看满意反馈与离场。'},
 {id:'task-upgrade-30',title:'30级任务 · 前往升级',note:'客人仍要酸梅汤；点击“美食摊达到30级”的任务条后，小手应指向升级按钮。'},
 {id:'order-soup',title:'订单优先 · 酸梅汤引导',note:'主线已可领奖，但客人仍需要酸梅汤；检查制作、等待、交付后才回到主线。'},
 {id:'mainline-upgrade',title:'升级引导蓝框与XSLG小手',note:'直达首次升级；检查蓝色引导轮廓、金色手指和点击扩散。'},
 {id:'mainline',title:'主线任务与点击小手',note:'从进入坊市开始，检查阶段目标、小手指向、制作等待，以及主线前往和领奖衔接。'},
 {id:'opening',number:1,title:'开场视频',note:'直接播放当前采用的 v10 原片；可播放、暂停、拖动和跳过。'},
 {id:'wardrobe',number:2,title:'古风高定换装（6槽位）',note:'直接进入r38/r40六槽位分部位古风换装，验收3★—6★华服与风雅值加成。'},
 {id:'gate',number:3,title:'推开大门',note:'从关门状态开始，点击开门查看完整演出。'},
 {id:'portrait',number:4,title:'角色状态（静态）',note:'直接查看女主对白立绘；本轮异常 idle 已撤下。'},
 {id:'cooking',number:5,title:'美食制作 · 四工位',note:'烤串、汤、炒面、点心均可直接制作，无须先升级。'},
 {id:'cooking-wing',number:5,title:'美食制作 · 鸡翅包饭',note:'直接查看鸡翅包饭的制作与生熟变化。'},
 {id:'cooking-lamb',number:5,title:'美食制作 · 羊排',note:'直接查看羊排的制作与生熟变化。'},
 {id:'highlight',number:6,title:'点击高亮框',note:'直接查看首店引导的青蓝高亮框，可点击实际目标。'},
 {id:'officer',number:7,title:'官差立绘与对白',note:'从官差第一次开口开始，跳过前面的家仆与来访对白。'},
 {id:'gazette',number:8,title:'月旦评报道',note:'直接查看报道，可放大、返回和查看晋升奖励。'},
 {id:'reward',number:9,title:'领取大哥',note:'直接进入晋升奖励页，点击“领取大哥”验证后续衔接。'},
 {id:'brother-story',number:10,title:'大哥嘴硬心软剧情',note:'从获得大哥的第一句剧情开始。'},
 {id:'workshop-intro',number:11,title:'工坊引入剧情',note:'从首次进入工坊前的引入对白开始。'},
 {id:'build',number:12,title:'建造按钮与进度条',note:'直接到 5/30，验证第二工位建造、费用和进度位置。'},
 {id:'build-poor',number:12,title:'建造 · 铜币不足',note:'预置 128 铜币，建造需要 129；查看禁用与不足提示。'},
 {id:'negotiation',number:13,title:'收购谈判与试玩通关',note:'直达第2关谈判准备页：验证真实实力、鼓舞、实时换装对峙、动态交锋与大功告成结算。'},
 {id:'return',title:'返回误触发剧情回归',note:'从工坊开始，返回地图、进店再返回，确认不补播过期开业剧情。'}
];
const params=new URLSearchParams(location.search),requested=params.has('accept'),selected=cases.find(c=>c.id===params.get('accept')&&!c.disabled);
const id=selected?.id||'unknown',storageKey=requested?'jinxiu.recovery.v04.acceptance.'+id:null;
const cache=new Map(),clone=x=>JSON.parse(JSON.stringify(x));
if(requested)document.body.classList.add('acceptance-active','acceptance-loading');
async function fixture(name){if(!cache.has(name)){const r=await fetch('qa/'+name+'.json',{cache:'no-store'});if(!r.ok)throw Error('验收状态加载失败，请确认本地服务已启动');cache.set(name,await r.json());}return clone(cache.get(name));}
function storyState(s,unread=[]){s.storyFlow={version:1,pagingVersion:2,read:root.StoryFlow.units.map(u=>u.id).filter(x=>!unread.includes(x)),active:null,history:[],served:{},unlockDelay:{}};}
function clean(s,point){const M=root.RecoveryModel,mod=M.modules.init(s);delete mod.onboarding;s.guide=0;s.delay=0;s.business=false;mod.screens=[];const now=Math.floor(Date.now()/1000),delta=now-(mod.clock||now);mod.clock=now;if(mod.target?.info)for(const key of ['show_time','end_time'])if(Number.isFinite(mod.target.info[key]))mod.target.info[key]+=delta;s.acceptance={id:point,simulation:true,preparedAt:new Date().toISOString()};storyState(s);return s;}
async function build(point){
 const M=root.RecoveryModel;
 if(point==='customers'){
  const s=await build('order-soup');s.acceptance.id=point;
  Object.assign(s,{level:60,unlocked:[100101,100102,100103,100104],money:100000,batch:2,seq:990010});
  s.orders=[4,5,8].map((customer,pos)=>({id:s.seq++,pos,type:1,customer,dir:pos===1?2:1,arrive:1.5+pos*.22,arriveTotal:1.5+pos*.22,needs:[{goods:100102+pos,count:1,finish:0,reserved:0}],done:false}));return s;
 }
 if(point==='task-upgrade-30'){
  const s=await build('order-soup');s.acceptance.id=point;
  Object.assign(s,{level:29,task:800,claimed:[1,200,300,400,500,600,700],money:100000,sold:12});return s;
 }
 if(point==='order-soup'){
  const s=clean(M.fresh(),point),goods=100102;
  Object.assign(s,{name:'验收东家',signed:true,wardrobeConfirmed:true,gateOpened:true,renovated:true,open:true,phase:'shop',level:20,unlocked:[100101,100102],upgradeVisible:true,task:500,claimed:[1,200,300,400],sold:6,money:1000,inventory:{},cooking:{},sales:[],orders:[{id:900607,pos:0,type:1,customer:0,arrive:0,needs:[{goods,count:1,finish:0,reserved:0}],done:false}],seq:900608,uiPreferences:{mainlineGuide:{version:1,started:true,done:true}}});
  return s;
 }
 if(point==='mainline-upgrade')return fixture('mainline-upgrade-r58');
 if(point==='mainline'){const s=clean(M.fresh(),point);Object.assign(s,{name:'验收东家',signed:true,wardrobeConfirmed:true,gateOpened:true,phase:'map',guide:1001});storyState(s,root.StoryFlow.units.filter(u=>u.id==='B01.renovate'||u.id==='B01.open'||u.id.startsWith('B02.')).map(u=>u.id));return s;}
 if(point==='opening'){const s=clean(M.fresh(),point);s.name='验收东家';return s;}
 if(point==='wardrobe'){const s=clean(M.fresh(),point);s.name='沈见月';s.signed=true;s.phase='wardrobe';return s;}
 if(point==='negotiation'){const s=clean(root.GMPanel.build(3200,'沈见月'),point);s.money=Math.max(s.money,25000);M.modules.init(s).screens=[{name:'negotiation'}];return s;}
 const base=['gate','highlight'].includes(point)?'profile-legal-preopen':['workshop-intro','build','build-poor','return'].includes(point)?'workshop-five-level-one':'identity-legal-ready';
 const s=clean(await fixture(base),point),mod=M.modules.init(s);
 if(point==='gate'){Object.assign(s,{phase:'gate',gateOpened:false,guide:0,delay:0});return s;}
 if(point==='highlight'){s.phase='map';s.guide=1001;return s;}
 if(point==='portrait'){Object.assign(s,{phase:'shop',level:20,unlocked:[100101,100102]});mod.returned=false;storyState(s,['B03.drink']);return s;}
 if(point.startsWith('cooking')){const level=point==='cooking-wing'?80:point==='cooking-lamb'?180:60,count=point==='cooking-wing'?5:point==='cooking-lamb'?9:4;Object.assign(s,{phase:'shop',level,unlocked:Array.from({length:count},(_,i)=>100101+i),cooking:{},inventory:{},orders:[],sales:[],money:100000});return s;}
 if(point==='officer'){
  mod.returned=false;mod.meeting=null;mod.target=M.modules.init(M.fresh()).target;
  storyState(s,['B05.meeting','B06.meeting','B07.meeting','B08.meeting']);
  M.command(s,'module-target-entry');let guard=0;
  while(!['官差','官差主簿'].includes(root.StoryFlow.current(s)?.beat.speaker)){if(!root.StoryFlow.current(s)||guard++>=30)throw Error('未找到官差对白检查点');M.command(s,'narrative-next');}
  return s;
 }
 if(['gazette','reward','brother-story'].includes(point)){
  storyState(s,['B10.partner']);mod.screens=[{name:'identity'}];M.command(s,'module-profile-promote');M.modules.init(s).promotionWait=0;
  if(point!=='gazette')M.command(s,'module-promotion-next');
  if(point==='brother-story')M.command(s,'module-promotion-next');
  return s;
 }
 if(point==='workshop-intro'){s.workshop=null;mod.chapterIncome=0;mod.onboarding='research';mod.screens=[{name:'skills'}];storyState(s,['B13.introduction']);return s;}
 if(['build','build-poor','return'].includes(point)){
  s.phase='map';mod.screens=[{name:'workshop'}];s.money=point==='build-poor'?128:10000;
  if(point==='return'){const old=root.StoryFlow.units.filter(u=>/^(B02\.|B03\.)/.test(u.id)).map(u=>u.id);storyState(s,old);s.storyFlow.active={id:'B02.arrival',cursor:0,elapsed:0};}
  return s;
 }
 throw Error('未找到这个验收点');
}
function urlFor(point){const url=new URL(location.href);for(const key of ['qa','gm','intro','cookingPreview','accept'])url.searchParams.delete(key);if(point)url.searchParams.set('accept',point);return url;}
function mount({replace}){
 const dialog=document.createElement('dialog');dialog.id='acceptanceMenu';dialog.setAttribute('aria-labelledby','acceptanceTitle');
 dialog.innerHTML='<header><h2 id="acceptanceTitle">单点验收</h2><button type="button" data-accept-close aria-label="关闭单点验收目录">×</button></header><p>选一个环节，直接到对应场景。每次打开或刷新都回到验收起点；只使用独立验收档。</p><div class="acceptance-cases"></div><p data-accept-error role="alert"></p><p class="acceptance-foot">正常试玩进度保留 · 双击 Tab 可随时呼出/隐藏调试工具。</p>';
 const list=dialog.querySelector('.acceptance-cases');
 for(const c of cases){const link=document.createElement(c.disabled?'span':'a');link.className='acceptance-case';if(!c.disabled)link.href=urlFor(c.id).href;else link.setAttribute('aria-disabled','true');const title=document.createElement('b');title.textContent=(c.number?c.number+'. ':'')+c.title;const note=document.createElement('small');note.textContent=c.note;link.append(title,note);list.append(link);}
 document.body.append(dialog);dialog.querySelector('[data-accept-close]').onclick=()=>dialog.close();
 const open=()=>dialog.showModal();
 if(!requested){const panel=document.querySelector('#gmPanel');const button=document.createElement('button');button.type='button';button.id='acceptanceOpen';button.textContent='单点验收';button.onclick=()=>{panel.close();open();};panel.querySelector('[data-gm-opening]').after(button);return;}
 const bar=document.createElement('nav');bar.id='acceptanceBar';bar.setAttribute('aria-label','单点验收工具');bar.innerHTML='<span><output id="acceptanceNotice" aria-live="polite">独立验收档</output><b></b></span><button type="button" data-accept-opening aria-label="从开头短剧开始" title="从开头短剧开始，使用独立GM档">从头开始</button><button type="button" data-accept-menu aria-label="选择验收项目">项目</button><button type="button" data-accept-reset aria-label="重置当前验收点">重置</button><button type="button" data-accept-copy aria-label="复制此项直达链接">链接</button><a data-accept-exit>试玩</a>';
 bar.querySelector('b').textContent=selected?.title||'请选择验收项目';bar.querySelector('[data-accept-exit]').href=urlFor(null).href;bar.querySelector('[data-accept-exit]').setAttribute('aria-label','返回正常试玩');document.body.append(bar);
 bar.title='双击 Tab 显示 / 隐藏';
 root.GMPanel.bindShortcut(()=>{const visible=document.body.classList.toggle('gm-tools-visible');if(!visible&&dialog.open)dialog.close();window.dispatchEvent(new Event('resize'));});
 const notice=bar.querySelector('#acceptanceNotice');
 bar.querySelector('[data-accept-menu]').onclick=open;
 bar.querySelector('[data-accept-opening]').onclick=()=>{try{root.GMPanel.startOpening();}catch(e){message(e.message);}};
 const reset=bar.querySelector('[data-accept-reset]'),copy=bar.querySelector('[data-accept-copy]');let busy=false,timer;
 function message(text){notice.textContent=text;notice.title=text;clearTimeout(timer);timer=setTimeout(()=>notice.textContent='独立验收档',3500);}
 async function resetPoint(){if(busy)return;busy=true;reset.disabled=true;document.body.classList.add('acceptance-loading');notice.textContent='正在准备…';dialog.querySelector('[data-accept-error]').textContent='';try{const next=Migrate(await build(id));replace(next);message('已重置 · 正常档保留');}catch(e){dialog.querySelector('[data-accept-error]').textContent=e.message;message('准备失败，请重试');open();}finally{busy=false;reset.disabled=false;document.body.classList.remove('acceptance-loading');}}
 function Migrate(s){return root.RecoveryModel.load(JSON.stringify(s));}
 reset.onclick=resetPoint;copy.onclick=async()=>{try{await navigator.clipboard.writeText(urlFor(id).href);message('直达链接已复制');}catch{message('可直接复制浏览器地址栏的链接');}};
 if(selected)resetPoint();else{reset.disabled=true;copy.disabled=true;document.body.classList.remove('acceptance-loading');open();}
}
root.Acceptance=Object.freeze({active:requested,storageKey,cases,build,mount});
})(globalThis);
