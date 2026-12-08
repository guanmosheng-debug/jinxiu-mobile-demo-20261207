(function(root){'use strict';
if(typeof require==='function'&&!root.BUSINESS_DATA)require('./business-data.js');
const P=root.DEMO_PACING||(typeof require==='function'?require('./demo-pacing.js'):null);
const D=root.RECOVERY_DATA,good=id=>D.goods.find(x=>x.id===+id),row=s=>D.tasks.find(t=>t.id===s.task);
function fresh(){return {schema:2,phase:'story',story:0,name:'',signed:false,wardrobeConfirmed:false,gateOpened:false,renovated:false,open:false,money:50,jade:0,exp:0,level:1,unlocked:[],task:1,claimed:[],sold:0,orders:[],batch:0,seq:900607,inventory:{},cooking:{},sales:[],settled:[],ledger:[],events:[],guide:0,delay:0,business:false,upgradeVisible:false,receipt:0,online:0};}
function check(c,m){if(!c)throw Error(m);}
function income(s){return s.open?Math.floor(s.level*(1+s.unlocked.reduce((sum,id)=>sum+good(id).incomeAdd,0)/10000)):0;}
function progress(s){const t=row(s);return t.type===15?+s.open:t.type===19?s.sold:t.type===12?s.level:t.type===16?+s.unlocked.includes(t.param[0]):0;}
function ready(s){return progress(s)>=row(s).set&&!s.claimed.includes(s.task);}
function record(s,action,ring,payload={}){s.events.push({sequence:++s.receipt,action,ring,...payload});}
function credit(s,id,amount,origin){if(id===101000)s.money+=amount;else if(id===101002)s.exp+=amount;else if(id===101001)s.jade+=amount;else{if(!s.items)s.items={};s.items[id]=(s.items[id]||0)+amount;}s.ledger.push({seq:s.ledger.length+1,item:id,amount,origin});}
// Four station lanes follow the confirmed menu order and original type/lv fields.
function stationType(g){return g?.type;}
function active(s,type){return s.unlocked.map(good).filter(g=>stationType(g)===type).sort((a,b)=>b.unlock-a.unlock)[0];}
function replaceRecipes(s){
 for(const id of s.unlocked){const old=good(id),next=active(s,stationType(old));if(!next||next.id===id)continue;
  for(const o of s.orders){if(o.done)continue;const migrated=[];for(const n of o.needs){if(n.goods!==id){migrated.push(n);continue;}const committed=n.finish+n.reserved,remaining=n.count-committed;if(committed)migrated.push({...n,count:committed});if(remaining>0)migrated.push({goods:next.id,count:remaining,finish:0,reserved:0});}o.needs=migrated;}
  if(s.inventory[id])s.inventory[next.id]=Math.min(5,(s.inventory[next.id]||0)+s.inventory[id]);delete s.inventory[id];
  if(s.cooking[id]&&!s.cooking[next.id])s.cooking[next.id]=s.cooking[id];delete s.cooking[id];
 }
}
function issueBatch(s){if(!s.open||s.orders.some(o=>!o.done||(o.feedbackRemaining||0)>0||(o.departureRemaining||0)>0))return;const pool=s.unlocked.map(good).filter(g=>active(s,stationType(g)).id===g.id);s.batch++;const CM=root.CustomerMotion;const picked=CM?CM.pickBatchCustomers(s.lastCustomers,3):[0,1,2];s.lastCustomers=picked.slice();const arriveBase=P?.arriveBase??0.65,arriveStagger=P?.arriveStagger??0.15;const dirs=[1,2,Math.random()<0.5?1:2];for(let i=dirs.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));const tmp=dirs[i];dirs[i]=dirs[j];dirs[j]=tmp;}s.orders=Array.from({length:3},(_,pos)=>{const arriveTotal=arriveBase+pos*arriveStagger;return {id:s.seq++,pos,type:1,customer:picked[pos],dir:dirs[pos],arrive:arriveTotal,arriveTotal,needs:[{goods:pool[(s.batch-1+pos)%pool.length].id,count:1,finish:0,reserved:0}],done:false};});record(s,'orders.batch','T16',{batch:s.batch,ids:s.orders.map(x=>x.id),customers:picked});}
function guideTarget(s){if(s.delay>0)return null;if(s.guide===1003&&!s.delay)return 'map-store';if(s.guide===1004)return s.phase==='map'?'map-store':'open';return ({1001:'map-store',1002:'renovate',1006:'device-1',1007:'device-1',1008:'device-1',1009:'device-1',1010:'upgrade',1011:'upgrade',1012:'upgrade',1013:'business',1014:'business-close',1015:'business-close',1016:'task'})[s.guide]||null;}
// Once trading starts, guidance highlights the next step without blocking play.
function available(s,action){const expected=guideTarget(s);if(s.open||!s.guide)return true;return expected===action;}
function stationGood(s,type){return active(s,type);}
const maxLevel=Math.min(D.costs.length,Math.max(...D.goods.map(g=>g.unlock)));
function command(s,action,payload){
 if(s.open&&['device','upgrade','business','task','unlock'].includes(action)){const target=action==='device'?'device-'+stationType(good(payload)):action;check(available(s,target),'请先完成当前引导指向的操作');}
 switch(action){
 case 'story-next':if(s.story<D.opening.length-1)s.story++;else s.phase='contract';break;
 case 'story-skip':s.phase='contract';break;
 case 'sign':check(s.phase==='contract'&&!s.signed,'当前不可重复签名');check(/^[\u4e00-\u9fffA-Za-z0-9]{2,8}$/.test(String(payload)),'请输入2—8字姓名，使用汉字、字母或数字');s.name=String(payload);s.signed=true;s.phase='wardrobe';record(s,'contract.signed','T06',{name:s.name});break;
 case 'outfit-confirm':check(s.signed&&s.phase==='wardrobe','先签署地契');s.wardrobeConfirmed=true;s.phase='gate';record(s,'appearance.confirmed','T09');break;
 case 'gate-open':check(s.wardrobeConfirmed&&s.phase==='gate','先确认形象');s.phase='gate-opening';s.delay=root.DemoFeedback?.gateDuration||1.8;break;
 case 'map-store':check(s.phase==='map','当前不在地图');check(s.open||!s.delay,'请等待改造完成');if(!s.renovated){s.phase='build';s.guide=1002;}else if(!s.open){s.phase='open-card';s.guide=1004;}else s.phase='shop';break;
 case 'build-close':check(s.guide!==1002,'请先完成首店改造引导');s.phase='map';break;
 case 'renovate':check(s.phase==='build'&&!s.renovated,'商铺已改造');check(s.money>=50,'改造需要50铜币');credit(s,101000,-50,'store.1001.build');s.renovated=true;s.phase='map';s.guide=1003;s.delay=P.renovate;record(s,'store.renovated','T14',{storeId:1001});break;
 case 'open':check(s.renovated&&!s.open&&s.guide===1004&&!s.delay,'请先在地图改造美食摊');s.open=true;s.unlocked=[100101];s.phase='shop';s.guide=1005;s.delay=P.opening;issueBatch(s);record(s,'store.opened','T15',{storeId:1001});break;
 case 'device':{const g=good(payload);check(s.phase==='shop'&&g&&stationGood(s,stationType(g))?.id===g.id,'工位未开放');check(!s.cooking[g.id],'正在制作中');const stock=s.inventory[g.id]||0;let order=s.orders.filter(o=>!o.done&&o.arrive<=0).sort((a,b)=>b.type-a.type).find(o=>o.needs.some(n=>n.goods===g.id&&n.finish+n.reserved<n.count));
  if(stock>0&&order){const need=order.needs.find(n=>n.goods===g.id&&n.finish+n.reserved<n.count);need.reserved++;s.inventory[g.id]--;s.sales.push({id:'sale-'+(++s.receipt),order:order.id,goods:g.id,price:g.price,remaining:P.dispatch});record(s,'food.dispatched','T18',{goods:g.id,order:order.id});if(s.guide>=1007&&s.guide<=1009){s.guide++;s.delay=s.guide<=1009?P.deliveryGuide:0;}}
  else{check(stock<5,'成品已备足，等待对应订单');const missing=5-stock,duration=(g.type<=2?2.5:3.2333)*P.cookScale*(.45+.55*missing/5);s.cooking[g.id]={remaining:duration,total:duration,clip:'zhizuo_'+missing,capacity:5};record(s,'food.make','T17',{goods:g.id,stock,clip:'zhizuo_'+missing});if(s.guide===1006){s.guide=1007;s.delay=P.firstCookGuide;}}
  break;}
 case 'upgrade':{check(s.upgradeVisible,'完成首轮三份交付后开放升级');const cost=D.costs[s.level-1];check(s.money>=cost,'铜币不足，请继续经营');check(s.level<maxLevel,'已达到当前经营段等级上限');credit(s,101000,-cost,'store.upgrade.'+s.level);s.level++;record(s,'store.upgraded','T19',{level:s.level});if(s.guide>=1010&&s.guide<=1012)s.guide++;break;}
 case 'business':check(s.open,'先开业');s.business=true;if(s.guide===1013){s.guide=1014;s.delay=P.businessGuide;}break;
 case 'business-close':s.business=false;if(s.guide===1014||s.guide===1015){s.guide=1016;s.delay=P.closeGuide;}break;
 case 'unlock':{const g=good(payload);check(s.business&&g,'请打开业务页');check(s.level>=g.unlock&&!s.unlocked.includes(g.id),'等级不足或业务已开放');s.unlocked.push(g.id);replaceRecipes(s);s.business=false;if(s.guide>=1013)s.guide=0;s.delay=0;record(s,'business.unlocked',g.id===100102?'T22':'T24',{goods:g.id});break;}
 case 'task':{check(s.open,'先开业');if(!ready(s)){record(s,'task.locate','T19',{id:s.task,jumpto:row(s).jumpto});return {kind:'locate',target:row(s).type===12?'upgrade':row(s).type===16?'business':'device-1'};}const t=row(s);check(t.id<=1200,'后续段尚未接入');for(const r of t.rwd)credit(s,r.id,r.count,'task.'+t.id);s.claimed.push(t.id);s.task=t.nextid;record(s,'MAIN_TASK_OVER',t.id===1200?'T25':'T19',{completedTaskId:t.id,nextTaskId:t.nextid});if(s.guide===1016)s.guide=0;return {kind:'claimed',completedTaskId:t.id,next:t.nextid,rewards:t.rwd};}
 case 'return-map':check(s.open&&s.phase==='shop','请先开业');s.phase='map';record(s,'store.returned','T26');break;
 default:throw Error('未接入的动作：'+action);
 }
 return {kind:action};
}
// Online earnings are independent of the visible page and cooking/guide pauses.
// Accumulate the actual rate over time, keeping partial coins across saves/upgrades.
function accrueIncome(s,dt,rate){
 if(!s.open||!Number.isFinite(dt)||dt<=0)return;
 const earned=(Number.isFinite(s.onlineIncome)?s.onlineIncome:Math.max(0,s.online||0)*rate)+dt*rate;
 const coins=Math.floor(earned+1e-9);
 s.onlineIncome=Math.max(0,earned-coins);s.online=0;
 if(coins>0)credit(s,101000,coins,'online.income');
}
function tick(s,dt,options={}){accrueIncome(s,dt,options.incomeRate??income(s));if(options.pauseGameplay)return;const n=Number.isFinite(dt)?Math.max(0,Math.min(1,dt)):0;
 if(s.delay>0){s.delay=Math.max(0,s.delay-n);if(!s.delay){if(s.phase==='gate-opening'){s.gateOpened=true;s.phase='map';s.guide=1001;record(s,'gate.opened','T10');}else if(s.guide===1003)s.guide=1003;else if(s.guide===1005)s.guide=1006;}}
 if(!s.open||s.phase!=='shop')return;
 for(const o of s.orders){o.arrive=Math.max(0,o.arrive-n);if(o.done){if((o.feedbackRemaining||0)>0)o.feedbackRemaining=Math.max(0,o.feedbackRemaining-n);else o.departureRemaining=Math.max(0,(o.departureRemaining||0)-n);}}
 for(const [id,c]of Object.entries(s.cooking)){c.remaining-=n;if(c.remaining<=0){s.inventory[id]=5;delete s.cooking[id];record(s,'food.ready','T17',{goods:+id,stock:5});}}
 for(const sale of s.sales){sale.remaining-=n;if(sale.remaining<=0&&!s.settled.includes(sale.id)){const order=s.orders.find(o=>o.id===sale.order);check(order,'交付订单丢失');const need=order.needs.find(x=>x.goods===sale.goods);need.reserved--;need.finish++;s.sold++;credit(s,101000,sale.price,sale.id);s.settled.push(sale.id);order.done=order.needs.every(x=>x.finish>=x.count);if(order.done){order.feedbackRemaining=P.satisfaction;order.feedbackTotal=P.satisfaction;order.departureRemaining=P.departure;order.departureTotal=P.departure;}record(s,'food.settled','T18',{sale:sale.id,sold:s.sold});}}
 s.sales=s.sales.filter(x=>!s.settled.includes(x.id));if(s.sold>=3)s.upgradeVisible=true;issueBatch(s);
}
function load(raw){try{const s=JSON.parse(raw);check(s?.schema===2&&Array.isArray(s.events)&&Array.isArray(s.ledger)&&Array.isArray(s.orders)&&Array.isArray(s.claimed),'坏存档');for(const k of ['money','level','sold','guide','task','receipt'])check(Number.isFinite(s[k])&&s[k]>=0,'坏存档');check(!!row(s)&&s.inventory&&s.cooking&&Array.isArray(s.sales)&&Array.isArray(s.settled),'坏存档');replaceRecipes(s);return s;}catch{return fresh();}}
root.RecoveryModel={fresh,command,tick,load,income,good,active,row,progress,ready,guideTarget,available,stationGood,stationType,maxLevel};
if(typeof module!=='undefined')module.exports=root.RecoveryModel;
})(globalThis);
