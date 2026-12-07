// Presentation adapter: retain StoryFlow's text, commands and state transitions.
// Older/newer story renderers use different card markup; normalize only modal dialogue.
(function(root){
 const story=root.StoryFlow;if(!story?.render)return;const render=story.render;
 story.render=function(ctx){
  const html=render.call(this,ctx);if(!html)return html;
  const fragment=document.createElement('template');fragment.innerHTML=html;
  const scene=fragment.content.querySelector('.narrative-overlay');
  if(!scene||scene.matches('.narrative-guide,.narrative-bubble'))return html;
  const card=scene.querySelector('.narrative-card,.narrative-dialogue');if(!card)return html;
  scene.classList.add('dialogue-positioned');
  scene.querySelectorAll(':scope > .narrative-jinbao,:scope > .narrative-npc-portrait').forEach(el=>el.classList.add('narrative-portrait'));
  card.classList.remove('module-dialogue','narrative-dialogue');card.classList.add('narrative-card');
  // Use the existing action dispatcher so a tap advances exactly one beat.
  card.querySelector('[data-action="narrative-next"]')?.remove();
  const skip=card.querySelector('[data-action="narrative-skip"]');if(skip)scene.append(skip);
  card.querySelector('.narrative-actions')?.remove();
  card.dataset.action='narrative-next';card.dataset.value='';
  card.tabIndex=0;card.setAttribute('role','button');card.setAttribute('aria-label','点击对话框继续');
  if(!card.querySelector('.narrative-heading')){const name=card.querySelector(':scope > b');if(name){const heading=document.createElement('div');heading.className='narrative-heading';card.prepend(heading);heading.append(name);}}
  const current=story.current(ctx.s);
  if(current?.beat.speaker==='大哥'&&!scene.querySelector('.narrative-partner')&&root.PartnerArt)card.insertAdjacentHTML('beforebegin',root.PartnerArt.figure('narrative-partner'));
  return fragment.innerHTML;
 };
 root.DialogueLayout=Object.freeze({version:'20261115-r17'});
})(globalThis);
