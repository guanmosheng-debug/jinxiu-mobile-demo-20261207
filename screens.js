(function(root){'use strict';
const M=root.RecoveryModel,old={fresh:M.fresh,load:M.load,command:M.command},clone=x=>JSON.parse(JSON.stringify(x)),check=(c,m)=>{if(!c)throw Error(m);};
const defaults=()=>({mode:'approved',outfit:1,hair:0,upper:0,lower:0});
function init(s){if(!s.appearance)s.appearance={saved:defaults(),draft:defaults()};for(const key of ['saved','draft']){if(!s.appearance[key])s.appearance[key]=defaults();const a=s.appearance[key];if(![1,2,3].includes(a.outfit))a.outfit=1;if(!['approved','temporary'].includes(a.mode))a.mode='approved';for(const slot of ['hair','upper','lower'])if(![0,1,2].includes(a[slot]))a[slot]=0;}return s.appearance;}
function wardrobe(s){return s.phase==='wardrobe'||M.modules.current(s)?.name==='wardrobe';}
function push(s,name,data={}){M.modules.init(s).screens.push({name,...data});s.events.push({sequence:++s.receipt,action:'screen.open',screen:name,...data});}
function apply(s,a,v){const mod=M.modules.init(s),appearance=init(s),top=M.modules.current(s);
 if(a==='screen-zoom'){check(top?.name==='promotion-show','请打开成果报道');push(s,'promotion-zoom');return {kind:a};}
 if(a==='screen-open'){
  check(ScreenInventory.some(row=>row.id===v),'未知界面');
  if(v==='wardrobe'){check(s.signed,'请先签名');appearance.draft=clone(appearance.saved);}
  if(['heroes','obtain-history','workshop-map','chest'].includes(v))check(M.modules.hero(s),'请先获得伙伴');
  push(s,v);return {kind:a};
 }
 if(a==='screen-preview'){check(ScreenInventory.some(row=>row.id===v),'未知界面');push(s,'screen-preview',{view:v});return {kind:a};}
 if(a==='screen-back'){check(top,'当前没有页面');if(top.name==='wardrobe')appearance.draft=clone(appearance.saved);mod.screens.pop();return {kind:a};}
 if(a==='screen-next'){check(top?.name==='screen-preview','请先打开预览');const sequence=['workshop-map','negotiation-prepare','negotiation-running'],index=sequence.indexOf(top.view);check(index>=0&&index<2,'当前预览没有下一页');push(s,'screen-preview',{view:sequence[index+1]});return {kind:a};}
 if(a==='outfit-select'){check(wardrobe(s),'请打开衣橱');check(/^[1-3]$/.test(String(v)),'无效衣装');appearance.draft.mode='approved';appearance.draft.outfit=+v;return {kind:a};}
 if(a==='outfit-mode'||a==='outfit-slot'){
  check(wardrobe(s),'请打开衣橱');
  if(a==='outfit-mode'){check(['approved','temporary'].includes(v),'无效形象');appearance.draft.mode=v;}
  else{const [slot,variant]=String(v).split(':');check(['hair','upper','lower'].includes(slot)&&/^[0-2]$/.test(variant),'无效衣装');appearance.draft[slot]=+variant;appearance.draft.mode='temporary';}
  return {kind:a};
 }
 if(a==='outfit-confirm'){
  check(wardrobe(s),'请打开衣橱');appearance.saved=clone(appearance.draft);
  if(top?.name==='wardrobe'){mod.screens.pop();return {kind:a};}
  return old.command(s,a,v);
 }
 return old.command(s,a,v);
}
M.fresh=()=>{const s=old.fresh();init(s);return s;};M.load=raw=>{const s=old.load(raw);init(s);s.appearance.draft=clone(s.appearance.saved);return s;};
M.command=(s,a,v)=>{const draft=clone(s),result=apply(draft,a,v);Object.assign(s,draft);return result;};
root.ScreenInventory=[
 {id:'contract',name:'签名／起名',rings:'T06',status:'已接',route:'开场→地契'},
 {id:'wardrobe',name:'女主衣橱',rings:'T08–09',status:'临时资源已接',route:'签名后／身份页→衣橱'},
 {id:'gate',name:'坊市大门',rings:'T10',status:'已接',route:'确认形象→开门'},
 {id:'market',name:'坊市地图',rings:'T11–13',status:'已接',route:'开门／经营页返回'},
 {id:'build',name:'翻新与开业',rings:'T14–15',status:'已接',route:'地图→美食摊'},
 {id:'shop',name:'经营与订单',rings:'T16–19/21–25',status:'已接',route:'首店开业；按当前业务类型制作与交付'},
 {id:'business',name:'业务列表',rings:'T20/22/24/40/47',status:'已接',route:'经营页→业务；沿当前业务配置解锁与换代'},
 {id:'meeting',name:'来访／考核剧情',rings:'T26–28',status:'台本已接',route:'返回坊市→B05—B08分场对白→真实初始化考核'},
 {id:'target',name:'收入考核',rings:'T29/41',status:'已接',route:'来访后→收入考核；200达标可领奖'},
 {id:'target-success',name:'考核领奖／追加目标',rings:'T41–42',status:'部分已接',route:'考核页内完成领奖与追加；独立演出占位预览'},
 {id:'identity',name:'身份晋升条件',rings:'T30',status:'已接',route:'任务定位／地图→身份'},
 {id:'promotion-show',name:'月旦评成果／放大镜',rings:'T31',status:'部分已接',route:'晋升→成果；放大查看为临时交互'},
 {id:'promotion-result',name:'晋升奖励',rings:'T30–32',status:'占位已接',route:'成果→奖励→应聘对白'},
 {id:'obtain-history',name:'伙伴获取展示',rings:'T32',status:'占位已接',route:'应聘对白→独立展示→经营页员工；名册可回看'},
 {id:'heroes',name:'伙伴名册',rings:'T34',status:'占位已接',route:'地图／岗位页→名册→详情'},
 {id:'hero',name:'伙伴详情／成长',rings:'T34/36/45',status:'占位已接',route:'名册／工坊→详情'},
 {id:'staff',name:'员工岗位',rings:'T33',status:'已接',route:'经营页→员工'},
 {id:'select',name:'选择伙伴／委派确认',rings:'T33',status:'已接',route:'岗位加号→选择→确认'},
 {id:'skills',name:'经营技能',rings:'T34',status:'占位已接',route:'伙伴详情→经营技能'},
 {id:'sources',name:'经验获取途径',rings:'T45',status:'占位已接',route:'伙伴详情→经验来源'},
 {id:'workshop',name:'工坊建造／研发',rings:'T35–37/43–46',status:'已接',route:'主线回流→建造与研发30/30；逐步真实扣款与经验回报'},
 {id:'chest',name:'工坊经验箱详情',rings:'工坊附属',status:'只读占位已接',route:'工坊→经验箱；领取规则未核，不发经验'},
 {id:'workshop-complete',name:'首关研发完成',rings:'T46',status:'实际进度已接',route:'研发30/30后，实际关卡地图开放下一处洽谈'},
 {id:'workshop-map',name:'工坊关卡地图',rings:'T48',status:'已接',route:'工坊→关卡地图；研发30/30且任务3200可洽谈'},
 {id:'negotiation-prepare',name:'收购谈判准备／能力对比',rings:'T49',status:'实际入口已接',route:'关卡地图→洽谈准备→审定对白→开始谈判'},
 {id:'inspire',name:'鼓舞条件',rings:'T49可选',status:'仅预览占位',route:'谈判准备预览→鼓舞；消耗倍率未核'},
 {id:'negotiation-running',name:'谈判进行',rings:'T50',status:'进行态已接',route:'实际准备页→开始谈判；保存进行态，未成交未建造'},
 {id:'expansion',name:'店铺拓展',rings:'经营附属',status:'只读占位已接',route:'经营页→拓展；图纸条件尚未恢复'},
 {id:'screen-audit',name:'界面接入核对',rings:'验收工具',status:'核对入口',route:'底部审阅栏→界面核对'}
];
function portrait(ctx,cls='',draft=false){const a=init(ctx.s)[draft?'draft':'saved'];if(a.mode==='approved')return root.GeminiUI?.heroine?root.GeminiUI.heroine(ctx,cls,draft):ctx.img('heroine',cls,'女主当前形象');const layers=WARDROBE_DATA.layers.filter(l=>l.slot==='fixed'||a[l.slot]===l.variant);return `<div class="layered-appearance ${cls}" aria-label="女主临时衣装预览">${layers.map(l=>`<img src="${l.src}" data-outfit-layer="${l.id}" alt="" draggable="false">`).join('')}</div>`;}
function dress(ctx){const {s,action,esc}=ctx,a=init(s).draft,later=M.modules.current(s)?.name==='wardrobe';return `<div class="wardrobe-bg"></div><h1 class="screen-heading">女主衣橱</h1><div class="wardrobe-model">${portrait(ctx,'',true)}</div><p class="wardrobe-note">${a.mode==='temporary'?'临时衣装素材 · 发型／上装／下装独立试穿':'当前古风形象 · 可切换临时衣装试穿'}</p><div class="wardrobe-controls"><div class="wardrobe-mode">${action('当前古风形象','outfit-mode','approved',a.mode==='approved'?'chosen':'')}${action('试穿临时衣装','outfit-mode','temporary',a.mode==='temporary'?'chosen':'')}</div>${['hair','upper','lower'].map((slot,i)=>`<div class="wardrobe-row"><b>${['发型','上装','下装'][i]}</b>${[0,1,2].map(n=>action('款式'+(n+1),'outfit-slot',slot+':'+n,a[slot]===n?'chosen':'')).join('')}</div>`).join('')}</div><div class="wardrobe-bottom">${later?action('取消','screen-back','','module-button'):''}${action('确认形象','outfit-confirm','','gold-button')}</div>`;}
function render(ctx){const {s,action,esc,named,sourceNodes}=ctx,top=M.modules.current(s),name=top?.name,h=M.modules.hero(s),mod=M.modules.init(s),back=()=>GameUI.back('screen-back'),btn=(text,a,v)=>action(text,a,v,'module-button');
 if(s.phase==='wardrobe'&&!top||name==='wardrobe')return GeminiUI.dress(ctx,dress(ctx));
 if(name==='promotion-obtain'||name==='obtain-history'){
  const page=MODULE_DATA.pages.find(p=>p.name==='HeroGetView');
  const art=sourceNodes(page.nodes,n=>n.activeInHierarchy&&['bj','hechengcailiao_di','c_msz_gxhdxing3','c_msz_qianyuehuoban','huobanmingzi_bg','lblName'].includes(n.name),Object.fromEntries(page.nodes.filter(n=>n.name==='lblName').map(n=>[n.path,'养家大哥'])));
  return `${art}${PartnerArt.figure('obtain-portrait')}<div class="obtain-stats"><h2>${name==='obtain-history'?'伙伴签约回看':'获得新伙伴'}</h2><p>等级 ${h.level}　资质 ${h.aptitude}</p><p>擅长经营美食摊 · 已加入伙伴名册</p></div><div class="obtain-actions">${name==='promotion-obtain'?btn('确认获得','module-promotion-next'):btn('查看伙伴','module-open','hero')}${name==='obtain-history'?back():''}</div>`;
 }
 if(name==='heroes')return `<h1 class="module-title">伙伴名册</h1><div class="hero-roster"><article>${PartnerArt.face('roster-icon')}<h2>养家大哥</h2><p>等级 ${h.level}　资质 ${h.aptitude}</p><p>${Object.values(mod.identity.assignments).includes(h.id)?'已委派美食摊':'尚未委派'}</p>${btn('查看详情','module-open','hero')}${btn('签约展示','screen-open','obtain-history')}</article></div>${back()}`;
 if(name==='screen-audit')return `<h1 class="module-title">界面接入核对</h1><div class="screen-audit-list">${ScreenInventory.filter(r=>r.id!=='screen-audit').map(r=>`<article><b>${esc(r.name)}</b><small>${r.rings} · ${r.status}</small><p>${esc(r.route)}</p>${btn('预览','screen-preview',r.id)}</article>`).join('')}</div>${back()}`;
 if(name==='promotion-zoom')return `<h1 class="module-title">月旦评 · 我的报道</h1><div class="screen-card"><h2>${esc(s.name)}</h2>${portrait(ctx,'zoom-heroine')}<p>身份 ${mod.identityLevel}级　美食摊 ${s.level}级</p><p>累计售卖 ${s.sold}份　收入 ${M.income(s)}铜币／秒</p></div>${back()}`;
 if(name==='chest')return `<h1 class="module-title">工坊经验箱</h1><div class="screen-card"><div class="placeholder-symbol">箱</div><h2>伙伴经验</h2><p>当前持有 ${M.modules.item(s,101003)}</p><p>经验箱产出与领取规则待核</p><p class="placeholder-note">当前只读查看，不发放或清零经验</p></div>${back()}`;
 if(name==='expansion')return `<h1 class="module-title">店铺拓展</h1><div class="screen-card"><h2>美食摊 ${s.level}级</h2><p>拓展图纸与条件尚未恢复</p><div class="placeholder-symbol">铺</div><p>此页为只读占位</p></div>${back()}`;
 if(name==='workshop-map')return `<h1 class="module-title">工坊关卡地图</h1><div class="screen-card"><div class="map-stage">第1关<br>${s.workshop?.progress?.now_progress||0}/30</div><div class="map-path">↓</div><div class="map-stage">第2关 · 待收购</div><p class="placeholder-note">后段流程尚未串联，可查看谈判界面占位</p>${btn('谈判界面预览','screen-preview','negotiation-prepare')}</div>${back()}`;
 if(name==='screen-preview'){
  const row=ScreenInventory.find(r=>r.id===top.view),desc=top.view;
  let content=`<p>${esc(row.route)}</p><p>${row.status}</p>`;
  if(desc==='wardrobe'){content='<p>签名后自动进入；也可在身份页打开衣橱。</p>'+btn('打开衣橱','screen-open','wardrobe');}
  else if(desc==='negotiation-prepare')content=`<div class="negotiation-pair"><div>我方伙伴<br>${h?Math.floor(h.baseAbility):'—'}</div><b>对比</b><div>工坊主<br>待核</div></div><p>收购下一关经营权</p>${btn('鼓舞条件','screen-preview','inspire')}${btn('开始谈判预览','screen-next')}`;
  else if(desc==='negotiation-running')content=`<div class="negotiation-pair"><div>我方<div class="negotiation-bar"></div></div><div>工坊主<div class="negotiation-bar opponent"></div></div></div><p>谈判进行中</p><p>仅展示界面结构；未恢复原结算，不判胜负。</p>`;
  else if(desc==='inspire')content='<div class="placeholder-symbol">励</div><p>鼓舞消耗、倍率与叠层规则待核</p><p>此占位不扣款、不增加能力</p>';
  else if(desc==='workshop-complete')content='<div class="placeholder-symbol">成</div><h2>首关研发完成</h2><p>30/30为完成态结构预览，不改变实际进度</p>'+btn('查看关卡地图','screen-preview','workshop-map');
  else if(desc==='workshop-map')content='<div class="map-stage">第1关 → 收购节点 → 第2关</div>'+btn('谈判准备预览','screen-next');
  else if(desc==='target-success')content='<h2>考核达标 · 奖励展示</h2><p>原首档奖励：200000铜币、50玉石</p><p>领取后追加1000／秒目标</p><p>此预览不发奖、不启动计时</p>';
  else if(desc==='obtain-history'&&h)content=btn('打开签约展示','screen-open','obtain-history');
  else if(['heroes','hero','staff','skills','sources','workshop','identity','target'].includes(desc)&&s.open){const isScreen=desc==='heroes';content+=btn('打开实际界面',isScreen?'screen-open':'module-open',desc);}
  return `<h1 class="module-title">${esc(row.name)}</h1><div class="preview-badge">界面预览 · 不推进主线或结算奖励</div><div class="screen-card preview-card">${content}</div>${back()}`;
 }
 return null;
}
function controls(ctx){const top=M.modules.current(ctx.s)?.name,btn=(t,a,v)=>ctx.action(t,a,v,'module-button');
 const tabs=['heroes','hero','skills','sources','workshop'].includes(top)?`<nav class="chapter-partner-tabs">${btn('章节','module-tab','workshop')}${btn('伙伴','module-tab','heroes')}</nav>`:'';
 if(top==='identity')return '';
 if(top==='promotion-show')return `<div class="extra-controls gazette-extras">${btn('放大查看报道','screen-zoom')}</div>`;
 if(top==='hero')return tabs+`<div class="extra-controls hero-extras">${btn('伙伴名册','screen-open','heroes')}</div>`;
 if(top==='workshop')return tabs+`<div class="extra-controls workshop-extras">${btn('关卡地图','screen-open','workshop-map')}${btn('经验箱','screen-open','chest')}</div>`;
 return tabs;
}
root.ExtraScreens={init,portrait,dress,render,controls};
})(globalThis);
