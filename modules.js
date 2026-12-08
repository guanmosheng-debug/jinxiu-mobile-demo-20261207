(function(root){'use strict';
const D=root.MODULE_DATA,T=D.tables,M=root.RecoveryModel,I=root.GameDomains.IdentityPartner,W=root.GameDomains.WorkshopCandidate,P=root.GameDomains.WorkshopResearchProfile,A=root.GameDomains.IncomeTarget;
const original={...M},clone=x=>JSON.parse(JSON.stringify(x)),need=(c,t)=>{if(!c)throw Error(t);},provider=P.createV06ResearchProvider(D.recorded,D.policy);
const policy={firstStage:1,claimNext:{1:2}},partnerId=21001;
function init(s){if(!s.modules)s.modules={version:1,identityLevel:1,identity:I.emptyIdentityState(),target:A.emptyTargetState(),screens:[],returned:false,meeting:null,promotionWait:0,clock:Math.floor(Date.now()/1000),chapterIncome:0};if(!s.items)s.items={};return s.modules;}
const hero=s=>init(s).identity.heroes[partnerId],current=s=>init(s).screens.at(-1),record=(s,action,data={})=>s.events.push({sequence:++s.receipt,action,...data});
function item(s,id){return id===101000?s.money:id===101002?s.exp:id===101001?s.jade:s.items?.[id]||0;}
function change(s,id,delta,origin){need(Number.isSafeInteger(delta)&&item(s,id)+delta>=0,'资源不足');if(id===101000)s.money+=delta;else if(id===101002)s.exp+=delta;else if(id===101001)s.jade+=delta;else s.items[id]=(s.items[id]||0)+delta;s.ledger.push({seq:s.ledger.length+1,item:id,amount:delta,origin});}
// Explicit local income projection; source tables and skill values are preserved,
// but the unavailable original server aggregate is not claimed as recovered.
function staffRatio(s){const h=hero(s);return h&&Object.values(init(s).identity.assignments).includes(h.id)?I.previewStaffRatio(T,h,1001):0;}
function income(s){const base=original.income(s),h=hero(s),assigned=h&&Object.values(init(s).identity.assignments).includes(h.id);return Math.floor((base+(assigned?Math.floor(h.baseAbility/1000):0))*(1+staffRatio(s)/10000))+init(s).chapterIncome;}
function inputs(s){const mod=init(s),p=T.param.find(r=>r.id===19).paramObj;return {level:mod.identityLevel,experience:s.exp,rate:income(s),stores:[{id:1001,status:s.open?10:0,level:s.level}],slotStatus:Object.fromEntries(T.storeStaff.filter(r=>r.storeId===1001).map(r=>[r.id,r.unlockType===1&&s.level>=r.unlockValue?10:0])),itemCount:id=>item(s,id),ability:{constant:p.a,quadratic:p.b,linear:p.c,linearPower:p.d},createPartner:template=>({id:template.id,level:1,aptitude:template.initialAptitude,maxLevel:100,breakLevel:0,breakMaxLevel:T.heroBreak.find(r=>r.id===0).maxLv,trainingExp:0,skills:Object.fromEntries(template.storeSkill.filter(id=>T.heroStoreSkill.find(r=>r.id===id).unlock===0).map(id=>{const row=T.heroStoreSkill.find(r=>r.id===id);return [id,{level:1,initAdd:row.initialValue,levelAdd:row.addValue}];}))})};}
function identity(s,action){const mod=init(s),plan=I.planIdentity(T,mod.identity,inputs(s),action);for(const r of plan.spends)change(s,r.id,-r.count,'identity.'+action.type);for(const r of plan.grants)if(r.kind!==7)change(s,r.id,r.count,'identity.'+action.type);mod.identity=plan.state;mod.identityLevel=plan.level;for(const e of plan.events)record(s,e.type,e);}
function targetInputs(s){const mod=init(s);return {now:Math.floor(mod.clock),activityOpen:mod.returned,encounterAvailable:mod.returned,rate:income(s)};}
function targetAction(s,action){const mod=init(s),plan=A.planTarget(T.littleTask,policy,mod.target,targetInputs(s),action);for(const r of plan.grants)change(s,r.id,r.count,'target.'+plan.claimedStage);mod.target=plan.state;if(plan.claimedStage)record(s,'target.claimed',{stage:plan.claimedStage});}
function push(s,name,data={}){init(s).screens.push({name,...data});record(s,'screen.open',{screen:name});}
function pop(s){const top=init(s).screens.pop();record(s,'screen.close',{screen:top?.name});}
// HTML demo adapter: a recorded context range describes evidence, not an unlock gate.
// Preserve exact supported quotes. For unrecorded levels, use the nearest observed
// displayed copper price and the existing verified step result. This is an explicit
// demo pricing policy, not a recovered server formula. Actual partner state stays in
// the transaction key, so stale/duplicate submissions are still rejected atomically.
function researchQuote(progress,partner){
 const exact=provider.quote(progress,partner);if(exact)return exact;
 if(partner.id!==partnerId)return null;
 const rows=D.recorded.records.filter(r=>r.fromTotalProgress===progress.now_progress&&r.hasConsumeMoney&&r.hasHeroExpReward&&r.hasBarrierIncome),distance=r=>Math.max(r.heroLevelMin-partner.level,partner.level-r.heroLevelMax,0);
 const priced=[...rows].sort((a,b)=>distance(a)-distance(b)||a.heroLevelMin-b.heroLevelMin)[0];
 const verified=rows.filter(r=>r.commitSupported).sort((a,b)=>distance(a)-distance(b)||a.heroLevelMin-b.heroLevelMin)[0];
 if(!priced||!verified)return null;
 const base=provider.quote(progress,{...partner,level:Math.max(verified.heroLevelMin,Math.min(partner.level,verified.heroLevelMax))});
 return base?{...base,id:'html-demo-recorded-price-r04:'+priced.id,cost:priced.consumeMoney}:null;
}
function researchHost(s){const h=hero(s);return {entryAllowed:!!h,partner:h?{id:h.id,level:h.level,ability:h.baseAbility,version:h.level+':'+staffRatio(s)}:{id:0,level:0,ability:0,version:'none'},quote:researchQuote,debitCopper:cost=>change(s,101000,-cost,'workshop.'+(s.workshop?.revision||0)),addPartnerExp:n=>change(s,101003,n,'workshop.'+(s.workshop?.revision||0)),addUserExp:n=>change(s,101002,n,'workshop.'+(s.workshop?.revision||0)),setChapterIncome:(_,value)=>init(s).chapterIncome=value};}
function workshop(s){return W.workshopView(s,provider.config,researchHost(s));}
function progress(s){const t=M.row(s),mod=init(s),p=I.identityTaskProgress(mod.identity,mod.identityLevel,t.type,t.param);if(p!==undefined)return p;if(t.type===29)return W.researchTaskProgress(s,t.param[0]);if(t.type===30)return s.negotiation?.state==='acquired'?2:1;return original.progress(s);}
function ready(s){return progress(s)>=M.row(s).set&&!s.claimed.includes(s.task);}
function taskTarget(s){const t=M.row(s),mod=init(s);if(t.id===1300&&!mod.target.introduced&&!ready(s))return mod.target.info?'target':'return-map';return t.type===2?'identity':t.type===17?'staff':t.type===24?'hero':t.type===29?'workshop':t.type===30?'workshop-map':t.type===16?'business':t.type===12?'upgrade':'device-1';}
function taskLabel(s){return M.row(s).id===1300&&!init(s).target.introduced&&!ready(s)?'返回坊市，接下收入考核':M.row(s).text;}
function canStartMeeting(s){const mod=init(s);return s.claimed.includes(1200)&&!mod.returned&&!mod.target.info&&!hero(s)&&!s.events.some(e=>e.action==='encounter.complete');}
function meeting(s){const beats=D.narrative.filter(s=>['B05','B06','B07','B08'].includes(s.id)).flatMap(s=>s.beats.filter(b=>b.kind==='dialogue'));init(s).meeting={cursor:0,beats};push(s,'meeting');}
function open(s,name){if(['identity','identity-levels'].includes(name))need(s.signed&&s.gateOpened,'请先进入坊市');else need(s.open,'先开业');need(['identity','identity-levels','target','hero','skills','staff','sources','workshop','workshop-map','negotiation','negotiation-result','negotiation-epilogue'].includes(name),'入口未注册');need(!['meeting','select','promotion-show','promotion-result','promotion-plot','promotion-obtain'].includes(current(s)?.name),'请先完成当前操作');const mod=init(s);if(name==='target')need(mod.target.info,'请先返回坊市完成来访');if(['hero','skills','sources'].includes(name))need(hero(s),'先完成身份晋升，获得伙伴');if(['staff','select'].includes(name))need(s.open,'先开业');if(name==='negotiation'&&s.negotiation?.state==='in_progress'){push(s,'negotiation-running');return;}if(name==='negotiation'&&s.negotiation?.state==='acquired'){push(s,'negotiation-epilogue');return;}if(name==='negotiation')need(s.task===3200&&s.workshop?.progress?.now_progress===30,'先完成首关研发与当前主线');if(name==='workshop'){need(researchHost(s).entryAllowed,'先晋升身份，获得伙伴');W.openWorkshop(s,provider.config,researchHost(s));}push(s,name);}
const isModule=a=>a.startsWith('module-');
function autoEligible(s){const m=init(s),slots=T.storeStaff.filter(r=>r.storeId===1001),count=slots.filter(r=>m.identity.assignments[r.id]>0).length;if(count>=4){s.shopAutomation||={};s.shopAutomation.unlocked=true;}return !!s.shopAutomation?.unlocked;}
function shopUpgradeQuote(s){const requested=s.uiPreferences?.upgradeTen&&shopTenEligible(s)?10:1,count=Math.max(0,Math.min(requested,M.maxLevel-s.level)),costs=root.RECOVERY_DATA.costs.slice(s.level-1,s.level-1+count);let spend=0,affordable=0;for(const cost of costs){if(spend+cost>s.money)break;spend+=cost;affordable++;}return {requested,count,cost:costs.reduce((a,b)=>a+b,0),affordable,spend,targetLevel:s.level+affordable};}
function shopTenEligible(s){return init(s).identityLevel>=3;}
function heroTenEligible(s){const count=T.param.find(r=>r.id===129)?.paramInt,level=T.param.find(r=>r.id===130)?.paramInt;return Object.values(init(s).identity.heroes).filter(h=>h.level>=level).length>=count;}
function wardrobeCharm(s){
 const r38=s.appearance?.saved?.r38;
 const starOf=c=>c==='6001'?6:c==='5001'?5:c==='4001'?4:3;
 const pts=st=>st===6?1700:st===5?1050:st===4?600:300;
 if(!r38)return {charm:1200,stars:3,incomeBonusPct:5,title:'素竹晴荷'};
 const slots=r38.dressMode==='dress'?[r38.hair,r38.makeup,r38.dress,r38.dress,r38.shoes]:[r38.hair,r38.makeup,r38.top,r38.bottom,r38.shoes];
 const vals=slots.map(starOf);
 const avg=vals.reduce((a,b)=>a+b,0)/vals.length;
 const charm=Math.round(vals.reduce((sum,st)=>sum+pts(st),0)*0.8);
 const stars=Math.max(3,Math.min(6,Math.round(avg)));
 const bonus={3:5,4:12,5:25,6:50}[stars]||5;
 return {charm,stars,incomeBonusPct:bonus,title:stars===6?'典藏绝代':stars===5?'华彩流光':stars===4?'雅韵明媚':'清雅初绽'};
}
function negotiationPower(s){
 const h=hero(s),partnerPower=h?Math.floor(h.baseAbility):0,incomePower=Math.floor(income(s)*10),charm=wardrobeCharm(s);
 const cheerCount=Math.min(10,Math.max(0,s.negotiationPrep?.cheerCount||0));
 const cheerBonusPct=cheerCount*12;
 const basePower=Math.max(1500,partnerPower+incomePower+charm.charm);
 const totalPower=Math.floor(basePower*(1+cheerBonusPct/100));
 const opponentPower=12800;
 return {partnerPower,incomePower,charmPower:charm.charm,charmStars:charm.stars,basePower,cheerCount,cheerBonusPct,totalPower,opponentPower,cheerCost:500,maxCheer:10};
}
function finishNegotiation(s){
 const mod=init(s);
 if(!s.negotiation||s.negotiation.state==='acquired')return;
 const p=negotiationPower(s);
 s.negotiation={...s.negotiation,state:'acquired',elapsed:4,round:4,playerHp:Math.max(Math.round(p.totalPower*0.28),1800),oppHp:0,completedAt:mod.clock};
 if(!s.negotiation.rewarded){
  s.negotiation.rewarded=true;
  change(s,101000,30000,'acquisition.2.win');
  change(s,101002,15,'acquisition.2.win');
  change(s,101003,1200,'acquisition.2.win');
  record(s,'acquisition.completed',{barrier:2,playerPower:p.totalPower,opponentPower:p.opponentPower});
 }
 mod.screens=[{name:'negotiation-result'}];
}
function apply(s,action,value){const mod=init(s),top=current(s);
 if(action==='module-shop-toggle-ten'){need(shopTenEligible(s)&&!s.guide&&s.upgradeVisible,'身份3级开放连升十级');s.uiPreferences={...(s.uiPreferences||{}),upgradeTen:!s.uiPreferences?.upgradeTen};return;}
 if(action==='module-auto-toggle'){need(autoEligible(s),'首次委派4名员工后开放自动经营');s.shopAutomation.enabled=!s.shopAutomation.enabled;record(s,'store.auto.changed',{enabled:s.shopAutomation.enabled});return;}
 if(action==='module-hero-toggle-ten'){need(top?.name==='hero'&&heroTenEligible(s),'拥有2名30级伙伴后开放连升十级');s.uiPreferences={...(s.uiPreferences||{}),heroUpgradeTen:!s.uiPreferences?.heroUpgradeTen};return;}

 if(action==='module-negotiate-cheer-ten'){need(top?.name==='negotiation','请打开收购准备');s.negotiationPrep={...(s.negotiationPrep||{}),ten:!s.negotiationPrep?.ten};return;}
 if(action==='module-negotiate-cheer'){need(top?.name==='negotiation','请打开收购准备');const prep=s.negotiationPrep||(s.negotiationPrep={cheerCount:0,ten:false});const maxAdd=10-(prep.cheerCount||0);need(maxAdd>0,'鼓舞已达上限（+120%）');const want=prep.ten?maxAdd:1;let done=0;for(;done<want;done++){if(s.money<500)break;change(s,101000,-500,'negotiation.cheer');prep.cheerCount=(prep.cheerCount||0)+1;}need(done>0,'铜币不足，每次鼓舞需500铜币');record(s,'acquisition.cheered',{count:done,total:prep.cheerCount});return;}
 if(action==='module-negotiate'){need(top?.name==='negotiation'&&s.task===3200&&s.workshop?.progress?.now_progress===30,'请先完成首关并打开谈判准备');need(!s.negotiation||s.negotiation.state!=='in_progress','谈判已开始');const p=negotiationPower(s);s.negotiation={state:'in_progress',barrier:2,startedAt:mod.clock,elapsed:0,round:0,playerMax:p.totalPower,playerHp:p.totalPower,oppMax:p.opponentPower,oppHp:p.opponentPower,cheerCount:p.cheerCount};mod.screens=[{name:'negotiation-running'}];record(s,'acquisition.started',{barrier:2,playerPower:p.totalPower,opponentPower:p.opponentPower});return;}
 if(action==='module-negotiate-finish'){need(top?.name==='negotiation-running','当前没有进行中的谈判');finishNegotiation(s);return;}
 if(action==='module-negotiate-epilogue'){need(top?.name==='negotiation-result','请先完成谈判结算');mod.screens=[{name:'negotiation-epilogue'}];return;}
 if(action==='module-negotiate-done'){mod.screens=[];s.phase='map';return;}
 if(action==='module-negotiation-map'){need(top?.name==='negotiation-running','当前没有进行中的谈判');mod.screens=[{name:'workshop-map'}];return;}
 if(action==='module-target-entry'){need(s.open,'先开业');need(!top,'请先关闭当前页面');if(mod.target.info)open(s,'target');else{need(canStartMeeting(s),'完成累计卖出30份餐品任务后开启收入考核');mod.returned=true;s.phase='map';meeting(s);}return;}
 if(action==='module-target-go'){need(top?.name==='target','请打开收入考核');mod.target.introduced=true;pop(s);if(s.task===1300&&!ready(s)){mod.screens=[];s.phase='map';}else{s.phase='shop';mod.screens=[];}return;}
 if(action==='module-open'){open(s,String(value));return;}
 if(action==='module-profile-promote'){need(top?.name==='identity','请打开个人主页');const q=I.promotionQuote(T,inputs(s));need(q,'当前已是最高身份');if(!q.experienceMet){push(s,'identity-exp');return;}if(!q.incomeMet){push(s,'identity-income');return;}apply(s,'module-promote');return;}
 if(action==='module-profile-shop'){need(['identity-exp','identity-income','identity-levels'].includes(top?.name),'请打开身份说明');mod.screens=[];s.phase=s.open?'shop':'map';return;}

 if(action==='module-close'){need(top&&!['meeting','promotion-show','promotion-result','promotion-plot','promotion-obtain'].includes(top.name),'请先完成当前演出');pop(s);return;}
 if(action==='module-meeting-next'){need(top?.name==='meeting'&&mod.meeting,'当前没有来访事件');if(++mod.meeting.cursor>=mod.meeting.beats.length){mod.meeting=null;pop(s);targetAction(s,{type:'encounter'});targetAction(s,{type:'guide',stageId:1,guideType:2});targetAction(s,{type:'init',stageId:1});record(s,'encounter.complete');open(s,'target');}return;}
 if(action==='module-promote'){need(top?.name==='identity'&&mod.identityLevel===1,'当前不能重复晋升');identity(s,{type:'promote',fromLevel:mod.identityLevel});mod.promotionWait=4;push(s,'promotion-show');return;}
 if(action==='module-promotion-next'){const pending=mod.identity.promotion;need(pending&&top?.name==='promotion-'+pending.step,'演出状态已变化');need(mod.promotionWait<=0,'请等待成果展示完成');if(pending.step==='plot'&&!root.StoryFlow){const lines=D.narrative.find(p=>p.id==='B10').beats.filter(b=>b.kind==='dialogue');mod.promotionBeat=(mod.promotionBeat||0)+1;if(mod.promotionBeat<lines.length)return;}identity(s,{type:'advancePromotion',level:pending.level,step:pending.step});pop(s);const next=mod.identity.promotion;if(next)push(s,'promotion-'+next.step);else if(pending.step==='obtain'){mod.screens=[];s.phase='shop';mod.onboarding='assign';}return;}
 // Chapter / partner tabs replace the current page rather than nesting return loops.
 if(action==='module-tab'){need(['heroes','workshop'].includes(value)&&hero(s),'先获得伙伴');need(!top?.name.startsWith('promotion-'),'请先完成当前演出');mod.screens=[];if(value==='workshop')open(s,value);else push(s,value);return;}
 if(action==='module-select'){need(top?.name==='staff','请打开岗位');const slot=+value;need(inputs(s).slotStatus[slot]===10,'岗位尚未开放');push(s,'select',{slot,selected:mod.identity.assignments[slot]||0});return;}
 if(action==='module-preview'){need(top?.name==='select'&&hero(s),'先获得伙伴');top.selected=+value===partnerId?partnerId:0;return;}
 if(action==='module-assign'){need(top?.name==='select','请打开伙伴选择');identity(s,{type:'assign',storeId:1001,slots:[{id:top.slot,fromHeroId:mod.identity.assignments[top.slot]||0,heroId:top.selected||0}]});autoEligible(s);if(top.selected===partnerId&&mod.onboarding==='assign')mod.onboarding='skill';pop(s);return;}
 if(action==='module-hero-up'){need(top?.name==='hero'&&hero(s),'请打开伙伴详情');const h=hero(s),count=s.uiPreferences?.heroUpgradeTen&&heroTenEligible(s)?10:1;identity(s,{type:'upgradePartner',heroId:h.id,fromLevel:h.level,count});return;}
 if(action==='module-skill-up'){need(top?.name==='skills'&&hero(s),'请打开经营技能');const h=hero(s),id=+value;identity(s,{type:'upgradeSkill',heroId:h.id,skillId:id,fromLevel:h.skills[id]?.level||0,count:1,selectType:''});if(mod.onboarding==='skill')mod.onboarding='research';return;}
 if(action==='module-research'){need(top?.name==='workshop','请打开工坊');const view=workshop(s);need(view?.quote,'当前伙伴等级缺少匹配的已记录研发报价');const e=W.applyResearch(s,provider.config,researchHost(s),{quoteKey:String(value),onekey:false});record(s,e.type,e);if(mod.workshopReturn&&s.workshop.progress.now_progress>mod.workshopReturn.progress)delete mod.workshopReturn;return;}
 if(action==='module-target-done'){need(top?.name==='target','请打开收入考核');const info=mod.target.info;need(info,'活动未开始');targetAction(s,{type:'done',stageId:info.stage_id,endTime:info.end_time});return;}
 if(action==='module-target-claim'){need(top?.name==='target','请打开收入考核');targetAction(s,{type:'claim',stageId:mod.target.info.stage_id});return;}
 if(action==='module-target-ack'){targetAction(s,{type:'ackSuccess',stageId:mod.target.pendingSuccess});return;}
 throw Error('未注册模块动作 '+action);
}
function execute(s,a,v){init(s);if(isModule(a)){apply(s,a,v);return {kind:a};}if(a!=='task')need(!current(s),'请先完成或关闭当前页面');
 if(a==='task'&&s.task>=1300){need(s.open,'先开业');const t=M.row(s);if(!ready(s)){record(s,'task.locate',{id:t.id,jumpto:t.jumpto});return {kind:'locate',target:taskTarget(s)};}need(t.id<=3200,'已到本段主线终点');for(const r of t.rwd)change(s,r.id,r.count,'task.'+t.id);s.claimed.push(t.id);s.task=t.nextid;record(s,'MAIN_TASK_OVER',{completedTaskId:t.id,nextTaskId:t.nextid});return {kind:'claimed',completedTaskId:t.id,next:t.nextid,rewards:t.rwd};}
 if(a==='task'&&!ready(s)&&current(s))return {kind:'locate',target:taskTarget(s)};
 const result=original.command(s,a,v);if(a==='return-map'&&canStartMeeting(s)){init(s).returned=true;meeting(s);}return result;
}
function command(s,a,v){const draft=clone(s),result=execute(draft,a,v);for(const k of Object.keys(s))if(!(k in draft))delete s[k];Object.assign(s,draft);return result;}
function tick(s,dt,options={}){original.tick(s,dt,{...options,incomeRate:income(s)});if(options.pauseGameplay)return;const mod=init(s),n=Number.isFinite(dt)?Math.max(0,Math.min(1,dt)):0;if(s.shopAutomation?.enabled&&autoEligible(s)&&s.phase==='shop'&&!current(s)&&!s.business&&!s.guide){for(const g of s.unlocked.map(M.good).filter(g=>M.active(s,g.type)?.id===g.id)){if(s.cooking[g.id])continue;try{original.command(s,'device',g.id);}catch{}}}mod.clock+=n;mod.promotionWait=Math.max(0,mod.promotionWait-n);if(current(s)?.name==='negotiation-running'&&s.negotiation?.state==='in_progress'&&Number.isFinite(s.negotiation.playerMax)){const neg=s.negotiation;neg.elapsed=(neg.elapsed||0)+n;const ratio=Math.min(1,neg.elapsed/3.8);neg.round=Math.min(4,Math.floor(ratio*4)+1);neg.oppHp=Math.max(0,Math.round(neg.oppMax*(1-Math.pow(ratio,1.15))));const dmgFrac=Math.min(0.62,neg.oppMax/(neg.playerMax*1.65));neg.playerHp=Math.max(1200,Math.round(neg.playerMax*(1-dmgFrac*ratio)));if(neg.elapsed>=3.95)finishNegotiation(s);}if(A.targetView(T.littleTask,mod.target,targetInputs(s))?.canRequestDone)targetAction(s,{type:'done',stageId:mod.target.info.stage_id,endTime:mod.target.info.end_time});}
M.fresh=()=>{const s=original.fresh();init(s);return s;};M.load=raw=>{const s=original.load(raw);delete init(s).workshopReturn;return s;};M.command=command;M.tick=tick;M.income=income;M.progress=progress;M.ready=ready;
// Presentation guidance is independent of task claims and never spends or blocks inputs.
function onboardingSelector(s){const mod=init(s),step=mod.onboarding,top=current(s)?.name,h=hero(s),sel=(a,v)=>`[data-action="${a}"]${v===undefined?'':`[data-value="${v}"]`}`;
 if(!step||!h)return null;
 if(step==='assign'){if(top==='select')return current(s).selected?sel('module-assign'):sel('module-preview',partnerId);if(top==='staff')return sel('module-select',100101);return !top&&s.phase==='shop'?sel('employee-info'):null;}
 if(step==='skill'){if(top==='staff')return sel('module-close');if(top==='heroes')return sel('module-open','hero');if(top==='hero')return sel('module-open','skills');if(top==='skills')return sel('module-skill-up',100001);if(!top)return s.phase==='shop'?sel('return-map'):sel('screen-open','heroes');return null;}
 if(step==='research'){const p=s.workshop?.progress?.now_progress||0;if(p>=10)return null;if(top==='workshop')return sel('module-research');if(p===0){if(top==='skills'||top==='hero')return sel('module-close');if(top==='heroes')return sel('screen-back');if(!top)return s.phase==='shop'?sel('return-map'):sel('module-open','workshop');return null;}if(p>=5&&h.level<3){if(top==='heroes')return sel('module-open','hero');if(top==='hero')return sel('module-hero-up');}return sel('module-tab','workshop');}
 return null;
}
M.modules={autoEligible,heroTenEligible,shopTenEligible,shopUpgradeQuote,wardrobeCharm,negotiationPower,init,current,hero,inputs,item,staffRatio,workshop,taskTarget,taskLabel,onboardingSelector,canResearch:s=>researchHost(s).entryAllowed,promotion: s=>I.promotionQuote(T,inputs(s)),skill:(s,id)=>I.skillQuote(T,hero(s),id),heroQuote:s=>I.partnerLevelQuote(T,hero(s),s.uiPreferences?.heroUpgradeTen&&heroTenEligible(s)?10:1),target:s=>A.targetView(T.littleTask,init(s).target,targetInputs(s)),policy:provider.config};
})(globalThis);
