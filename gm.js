(function(root){'use strict';
// Reviewer tool only. Normal actions still use the original validation path.
const M=root.RecoveryModel,base={command:M.command,progress:M.progress},copy=x=>JSON.parse(JSON.stringify(x));
const log=(s,action,data={})=>s.events.push({sequence:++s.receipt,action,origin:'GM',...data});
function init(s){return s.gm||(s.gm={uses:[],taskProgress:{},finished:false});}
function fund(s,id,required){const amount=Math.max(0,Math.ceil(required-M.modules.item(s,id)));if(!amount)return;if(id===101000)s.money+=amount;else if(id===101002)s.exp+=amount;else if(id===101001)s.jade+=amount;else s.items[id]=(s.items[id]||0)+amount;s.ledger.push({seq:s.ledger.length+1,item:id,amount,origin:'GM.resource'});}
const act=(s,a,v)=>base.command(s,a,v),wait=(s,n)=>{for(let i=0;i<Math.ceil(n*10);i++)M.tick(s,.1);};
function opening(s){
 if(s.open)return;
 if(!s.signed){act(s,'story-skip');act(s,'sign',s.name||'验收东家');}
 if(!s.wardrobeConfirmed){s.phase='wardrobe';act(s,'outfit-confirm');}
 if(!s.gateOpened){s.phase='gate';act(s,'gate-open');wait(s,1);}
 if(s.guide===1003)wait(s,4);
 if(!s.renovated){s.phase='map';act(s,'map-store');fund(s,101000,50);act(s,'renovate');wait(s,4);}
 s.phase='map';act(s,'map-store');act(s,'open');wait(s,3.5);
}
function storeLevel(s,level){s.upgradeVisible=true;while(s.level<level){fund(s,101000,root.RECOVERY_DATA.costs[s.level-1]);act(s,'upgrade');}}
function unlock(s,id){if(s.unlocked.includes(id))return;storeLevel(s,M.good(id).unlock);act(s,'business');act(s,'unlock',id);}
function heroLevel(s,level){if(!M.modules.hero(s))throw Error('请先完成身份晋升与伙伴获取展示');while(M.modules.hero(s).level<level){M.modules.init(s).screens=[{name:'hero'}];for(const r of M.modules.heroQuote(s).spends)fund(s,r.id,r.count);act(s,'module-hero-up');}}
function complete(s){
 const gm=init(s),t=M.row(s),mod=M.modules.init(s);
 if(gm.finished)throw Error('本段33条任务已验收完毕');
 if(M.ready(s)&&(t.id<=1700||gm.taskProgress[t.id]!==undefined))return {kind:'gm-ready',message:'当前任务已完成，点击任务条领取奖励'};
 if(mod.identity.promotion)throw Error('请先看完晋升与伙伴获取展示，再继续GM');
 const previous=copy(mod.screens);mod.screens=[];opening(s);
 let presentation=false,simulation=false;
 if(t.id>1700){init(s).taskProgress[t.id]=t.set;simulation=true;}
 else switch(t.type){
  case 15:break;
  case 19:s.sold=Math.max(s.sold,t.set);s.upgradeVisible=s.sold>=3;break;
  case 12:storeLevel(s,t.set);break;
  case 16:unlock(s,t.param[0]);break;
  case 2:{storeLevel(s,40);unlock(s,100102);unlock(s,100103);fund(s,101002,M.modules.promotion(s).current.needExp);act(s,'module-open','identity');act(s,'module-promote');presentation=true;break;}
  case 17:storeLevel(s,40);act(s,'module-open','staff');act(s,'module-select',100101);act(s,'module-preview',21001);act(s,'module-assign');break;
  case 24:heroLevel(s,t.param[0]);break;
  case 29:{if(!M.modules.hero(s))throw Error('先获得伙伴');act(s,'module-open','workshop');let guard=0;while(M.modules.workshop(s).progress.now_progress<t.set&&guard++<31){let view=M.modules.workshop(s);if(!view.quote){heroLevel(s,3);M.modules.init(s).screens=[{name:'workshop'}];view=M.modules.workshop(s);}if(!view.quote)throw Error('缺少当前伙伴等级的已记录研发报价');fund(s,101000,view.quote.cost);act(s,'module-research',view.quote.key);}break;}
  default:throw Error('该任务尚无GM处理器');
 }
 if(!presentation)M.modules.init(s).screens=previous;
 // Clear tutorial highlighting after a GM jump, without skipping acquisition screens.
 s.guide=0;s.delay=0;init(s).uses.push({task:t.id,simulation,sequence:s.receipt+1});log(s,'GM.task.completed',{taskId:t.id,simulation});
 if(!M.ready(s))throw Error('GM完成后条件未达标，本次未保存');
 return {kind:'gm-completed',message:simulation?'GM模拟条件已达标；后续自然流程仍待接入，请点击任务条领奖':'GM：当前任务已完成，点击任务条领奖'};
}
M.progress=s=>Math.max(base.progress(s),s.gm?.taskProgress?.[s.task]||0);
M.ready=s=>M.progress(s)>=M.row(s).set&&!s.claimed.includes(s.task);
M.command=(s,a,v)=>{
 if(a!=='gm-complete-task'&&!(a==='task'&&s.task>1700&&s.gm?.taskProgress?.[s.task]))return base.command(s,a,v);
 const draft=copy(s);let result;
 if(a==='gm-complete-task')result=complete(draft);
 else{const t=M.row(draft);if(!M.ready(draft))throw Error('本任务奖励已领取');for(const r of t.rwd){if(r.id===101000)draft.money+=r.count;else if(r.id===101002)draft.exp+=r.count;else if(r.id===101001)draft.jade+=r.count;else draft.items[r.id]=(draft.items[r.id]||0)+r.count;draft.ledger.push({seq:draft.ledger.length+1,item:r.id,amount:r.count,origin:'GM.task.'+t.id});}draft.claimed.push(t.id);if(root.RECOVERY_DATA.tasks.some(x=>x.id===t.nextid))draft.task=t.nextid;else init(draft).finished=true;log(draft,'GM.task.claimed',{taskId:t.id,nextTaskId:t.nextid});result={kind:'claimed',next:draft.task,rewards:t.rwd};}
 Object.assign(s,draft);return result;
};
})(globalThis);
