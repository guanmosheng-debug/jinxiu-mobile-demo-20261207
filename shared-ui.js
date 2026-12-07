(function(root){'use strict';
// Shared presentation only. All progress, rewards and navigation still use RecoveryModel.
const escape=t=>String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const picture=(id,cls='')=>`<img class="${cls}" src="${root.STALL_ASSETS[id]}" alt="" draggable="false">`;
function number(n){n=Number(n)||0;for(const [v,u]of [[1e12,'兆'],[1e8,'亿'],[1e4,'万']])if(n>=v){const text=(n/v).toFixed(n/v>=100?0:2);return (text.includes('.')?text.replace(/\.?0+$/,''):text)+u;}return Math.floor(n).toLocaleString('zh-CN');}
function taskPlacement(s,M,dismissedTask,overlayOpen=false){
 if(!s.open)return 'none';
 if(!overlayOpen&&!M.modules.current(s)&&['shop','map'].includes(s.phase)&&!s.business)return 'inline';
 return M.ready(s)&&dismissedTask!==s.task?'overlay':'none';
}
function task(s,M,esc=escape,layout='inline'){const t={...M.row(s),text:M.modules.taskLabel?.(s)||M.row(s).text},p=Math.max(0,Math.min(t.set,M.progress(s))),ready=M.ready(s);
 return `<button class="game-task game-task--${layout} stall-main-task ${ready?'ready':''}" data-action="task" data-ui="task" aria-label="${esc((ready?'领取奖励：':'任务：')+t.text)}">${picture('stall-task-full-strip','stall-task-base')}${picture('stall-task-scroll','stall-task-scroll')}<span class="stall-task-title">${esc(t.text)}</span><span class="stall-task-progress" role="progressbar" aria-label="任务进度" aria-valuemin="0" aria-valuemax="${t.set}" aria-valuenow="${p}"><i style="width:${Math.min(100,p/Math.max(1,t.set)*100)}%"></i><b>${p}/${t.set}</b></span><span class="stall-task-verb">${ready?'领取':'前往'}</span></button>`;
}
function rewardTray(s,M,esc=escape){return `<aside class="task-reward-dock task-reward-dock--${s.phase==='map'?'map':'shop'}" aria-label="任务完成，可直接领奖">${task(s,M,esc)}<button class="task-dock-close" data-action="dismiss-task" aria-label="收起任务提醒"><img src="assets/ui-unified-r37/common-close.webp" alt="" draggable="false"></button></aside>`;}
function wallet(s){return `<div class="game-wallets" data-ui="resources">${[['jade','玉石'],['copper','铜币']].map(([type,label])=>`<div class="stall-wallet ${type}">${picture('stall-copper-currency-pill','stall-wallet-frame')}${type==='jade'?picture('stall-jade-icon','stall-wallet-icon'):''}<b data-resource="${type}" ${type==='jade'?'data-shop-jade':'data-shop-money'}>${number(type==='jade'?s.jade:s.money)}</b><button data-action="shop-resource-info" data-value="${type}" aria-label="${label}来源"></button></div>`).join('')}</div>`;}
function back(action,cls='module-back'){return `<button class="game-back ${cls}" data-ui="back" data-action="${escape(action)}" aria-label="返回">${picture('stall-back-button')}</button>`;}
function update(stage,s){for(const el of stage.querySelectorAll('[data-resource]'))el.textContent=number(el.dataset.resource==='jade'?s.jade:s.money);}
root.GameUI={number,taskPlacement,task,rewardTray,wallet,back,update};
})(globalThis);
