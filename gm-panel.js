(function(root){'use strict';
// Explicit GM fixtures, using existing transactions for prerequisites.
function build(taskId,name){
 const M=root.RecoveryModel,D=root.RECOVERY_DATA,target=D.tasks.find(t=>t.id===Number(taskId));
 if(!target)throw Error('请选择有效任务');
 const s=M.fresh();s.name=name||'验收东家';
 s.storyFlow={version:1,pagingVersion:2,read:StoryFlow.units.map(u=>u.id),active:null,history:[],served:{},unlockDelay:{}};
 const mod=()=>M.modules.init(s),clear=()=>{mod().screens=[];s.business=false;s.guide=0;s.delay=0;};
 const run=(a,v)=>{if(a!=='open')s.guide=0;s.delay=0;return M.command(s,a,v);};
 const fund=(id,n)=>{const amount=Math.max(0,Math.ceil(n-M.modules.item(s,id)));if(!amount)return;const key={101000:'money',101001:'jade',101002:'exp'}[id];if(key)s[key]+=amount;else s.items[id]=(s.items[id]||0)+amount;s.ledger.push({seq:s.ledger.length+1,item:id,amount,origin:'GM.jump.resource'});};
 const level=n=>{s.upgradeVisible=true;while(s.level<n){fund(101000,D.costs[s.level-1]);run('upgrade');}};
 const unlock=id=>{if(!s.unlocked.includes(id)){level(M.good(id).unlock);run('business');run('unlock',id);}};
 run('story-skip');run('sign',s.name);run('outfit-confirm');run('gate-open');M.tick(s,1);M.tick(s,1);clear();s.phase='map';run('map-store');run('renovate');M.tick(s,2);clear();s.phase='map';run('map-store');run('open');M.tick(s,2);clear();
 for(const t of D.tasks){
  if(t.id===target.id)break;
  clear();s.phase='shop';
  switch(t.type){
   case 15:break;
   case 19:s.sold=Math.max(s.sold,t.set);s.upgradeVisible=true;break;
   case 12:level(t.set);break;
   case 16:unlock(t.param[0]);break;
   case 2:{level(40);unlock(100102);unlock(100103);fund(101002,M.modules.promotion(s).current.needExp);run('module-open','identity');run('module-promote');let guard=0;while(mod().identity.promotion&&guard++<30){mod().promotionWait=0;run('module-promotion-next');}break;}
   case 17:run('module-open','staff');run('module-select',100101);run('module-preview',21001);run('module-assign');break;
   case 24:while(M.modules.hero(s).level<t.param[0]){mod().screens=[{name:'hero'}];for(const r of M.modules.heroQuote(s).spends)fund(r.id,r.count);run('module-hero-up');}break;
   case 29:run('module-open','workshop');while(M.modules.workshop(s).progress.now_progress<t.set){const w=M.modules.workshop(s);if(!w.quote)throw Error('当前研发报价缺失');fund(101000,w.quote.cost);run('module-research',w.quote.key);}break;
   default:throw Error('尚不支持该环节的前置条件');
  }
  clear();if(!M.ready(s))throw Error('前置任务未达标：'+t.id);run('task');
  if(t.id===1200){run('return-map');let guard=0;while(M.modules.current(s)?.name==='meeting'&&guard++<100)run('module-meeting-next');run('module-target-go');}
 }
 clear();mod().onboarding=null;s.phase='shop';
 const page={2:'identity',17:'staff',24:'hero',29:'workshop',30:'workshop-map'}[target.type];
 if(page)run('module-open',page);if(target.type===16)run('business');
 s.gm={uses:[{task:target.id,action:'jump',simulation:true}],taskProgress:{},finished:false};
 s.events.push({sequence:++s.receipt,action:'GM.task.jump',origin:'GM',taskId:target.id});
 if(s.task!==target.id||s.claimed.includes(target.id))throw Error('跳转状态校验失败');
 return s;
}
function mount({state,key,complete,replace}){
 const dialog=document.createElement('dialog');dialog.id='gmPanel';dialog.setAttribute('aria-labelledby','gmPanelTitle');
 dialog.innerHTML='<header><h2 id="gmPanelTitle">GM 面板</h2><button type="button" data-gm-close aria-label="关闭 GM 面板">×</button></header><p data-gm-current></p><button type="button" data-gm-opening>从开头短剧开始</button><label for="gmTaskSelect">跳转到任务环节</label><select id="gmTaskSelect"></select><p class="gm-note">跳转将补齐前置条件，使用独立 GM 测试档；所选任务保留待领奖状态，正常试玩进度保留。</p><button type="button" data-gm-jump>跳转到所选环节</button><button type="button" data-gm-complete>完成当前任务条件</button><button type="button" data-gm-return>返回正常试玩进度</button><p data-gm-error role="alert"></p><small>连续按两次 Tab 打开 / 关闭 · Esc 关闭</small>';
 document.body.append(dialog);const select=dialog.querySelector('select'),error=dialog.querySelector('[data-gm-error]');
 for(const [i,t] of RECOVERY_DATA.tasks.entries()){const o=document.createElement('option');o.value=t.id;o.textContent=`${i+1}. [${t.id}] ${t.text}`;select.append(o);}
 const toggle=()=>{const acceptance=document.querySelector('#acceptanceMenu');if(acceptance?.open){acceptance.close();return;}if(dialog.open){dialog.close();return;}const s=state();select.value=s.task;dialog.querySelector('[data-gm-current]').textContent=`当前任务：${s.task} · ${RecoveryModel.row(s).text}${key.endsWith('.gm')?'（GM 测试档）':''}`;error.textContent='';dialog.showModal();select.focus();};
 bindShortcut(toggle);
 dialog.querySelector('[data-gm-opening]').onclick=()=>{try{startOpening({key,replace});dialog.close();}catch(e){error.textContent=e.message;}};
 dialog.querySelector('[data-gm-close]').onclick=()=>dialog.close();
 dialog.querySelector('[data-gm-complete]').onclick=()=>{complete();dialog.close();};
 dialog.querySelector('[data-gm-jump]').onclick=()=>{try{const next=build(select.value,state().name),gmKey=key.replace(/\.gm$/,'')+'.gm';if(key.endsWith('.gm')){replace(next);dialog.close();return;}localStorage.setItem(gmKey,JSON.stringify(next));const url=new URL(location.href);url.searchParams.set('gm','1');location.assign(url.href);}catch(e){error.textContent=e.message;}};
 dialog.querySelector('[data-gm-return]').onclick=()=>{const url=new URL(location.href);url.searchParams.delete('gm');location.assign(url.href);};
}
// A fresh GM run starts before the prologue and never overwrites the normal save.
function startOpening({key,replace}={}){
 const next=root.RecoveryModel.fresh(),gmKey=(location.search.includes('qa=1')?'jinxiu.recovery.v04.qa':'jinxiu.recovery.v04')+'.gm';
 if(key===gmKey){replace(next);return;}
 localStorage.setItem(gmKey,JSON.stringify(next));
 const url=new URL(location.href);url.searchParams.delete('accept');url.searchParams.delete('intro');url.searchParams.set('gm','1');location.assign(url.href);
}
// Share one shortcut between normal GM and the isolated acceptance toolbar.
function bindShortcut(toggle){
 let lastTab=null;
 document.addEventListener('keydown',e=>{
  if(e.key!=='Tab'||e.isComposing||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey){lastTab=null;return;}
  if(e.repeat)return;
  const now=performance.now();
  if(lastTab!==null&&now-lastTab<=400){e.preventDefault();e.stopImmediatePropagation();lastTab=null;toggle();}
  else lastTab=now;
 },true);
 window.addEventListener('blur',()=>lastTab=null);
}
root.GMPanel={mount,build,bindShortcut,startOpening};
})(globalThis);
