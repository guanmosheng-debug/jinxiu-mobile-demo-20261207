(function(root){
'use strict';
// Observe the same total rate as the wallet; never derive income from currency receipts.
const rollMs=500,holdMs=1000,closeMs=180;
let owner,last,burst=null,frame=0;
const number=n=>GameUI.number(Math.floor(n));
function value(now){
 if(!burst)return 0;
 const p=Math.min(1,Math.max(0,(now-burst.started)/rollMs));
 return burst.from+(burst.gain-burst.from)*p;
}
function html(){
 if(!burst)return '';
 return `<div class="income-rate-banner" data-feedback="income" role="status" aria-label="总收入 ${number(burst.total)}铜币每秒，增加 ${number(burst.gain)}铜币每秒"><img src="assets/ui-unified-r37/income-boost-banner.webp" alt="" draggable="false"><div class="income-rate-values"><b data-income-total>${number(burst.total)}铜币／秒</b><span data-income-gain>收入增加 +${number(value(performance.now()))}</span></div></div>`;
}
function paint(now){
 frame=0;
 let el=document.querySelector('.income-rate-banner');
 if(!burst){el?.remove();return;}
 const end=burst.started+rollMs+holdMs;
 if(now>=end+closeMs){burst=null;el?.remove();return;}
 if(!el){document.querySelector('#stage')?.insertAdjacentHTML('beforeend',html());el=document.querySelector('.income-rate-banner');}
 if(el){
  el.querySelector('[data-income-total]').textContent=number(burst.total)+'铜币／秒';
  el.querySelector('[data-income-gain]').textContent='收入增加 +'+number(value(now));
  el.setAttribute('aria-label',`总收入 ${number(burst.total)}铜币每秒，增加 ${number(burst.gain)}铜币每秒`);
  el.style.opacity=String(now>end?Math.max(0,1-(now-end)/closeMs):1);
 }
 frame=requestAnimationFrame(paint);
}
function sync(s,M){
 const total=Math.floor(Number(M.income(s))),now=performance.now();
 if(!Number.isFinite(total))return;
 if(owner!==s){owner=s;last=total;burst=null;document.querySelector('.income-rate-banner')?.remove();return;}
 const previous=last;last=total;
 if(previous===0||total<=previous)return;
 const active=burst&&now<burst.started+rollMs+holdMs+closeMs;
 const from=active?value(now):0,gain=(active?burst.gain:0)+total-previous;
 burst={total,gain,from,started:now};
 if(!frame)frame=requestAnimationFrame(paint);
}
root.IncomeBanner={sync,render:html};
})(globalThis);
