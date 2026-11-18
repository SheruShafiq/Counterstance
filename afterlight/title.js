'use strict';
const modes={
  line:['Rail district · Combat run','The Meridian Line','Six encounters above Tombaugh. Catch the first blow, carry the barrage, then cut back through the opening.','Enter the line','arcade/1'],
  story:['Campaign · Seven chapters','The night on Pluto','Follow Vee and Clyde through Tombaugh. Their campaign can be played alone or with a partner.','Begin campaign','story'],
  practice:['Training · Ten stations','The Playground','Take either hero to the movement stations. Summon an opponent, practise a parry, or try a fully charged Counter.','Enter playground','playground/1']
};
let mode='line',hero='vee',save=false;
try{hero=localStorage.getItem('afterlight:selection')==='clyde'?'clyde':'vee';save=!!JSON.parse(localStorage.getItem('afterlight:cs3_tombaugh_campaign_v1')||'null');}catch{}
function refresh(){
  const [type,name,desc,action,route]=modes[mode], continuation=mode==='story'&&save;
  document.querySelector('#mode-type').textContent=type;document.querySelector('#mode-name').textContent=name;document.querySelector('#description').textContent=desc;
  const play=document.querySelector('#play');play.firstElementChild.textContent=continuation?'Continue campaign':action;play.href='play.html#'+(continuation?'continue':route)+'/'+hero;
  document.querySelector('#coop').href='play.html?panel=coop&hero='+hero;
  document.querySelectorAll('[data-hero]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.hero===hero)));
  document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));
}
document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{mode=b.dataset.mode;refresh();});
document.querySelectorAll('[data-hero]').forEach(b=>b.onclick=()=>{hero=b.dataset.hero;try{localStorage.setItem('afterlight:selection',hero);}catch{}refresh();});
refresh();
let padFrame=0,oldButtons=[];
function pollPad(){
  const pad=Array.from(navigator.getGamepads?.()||[]).find(Boolean);
  if(!pad){padFrame=0;oldButtons=[];return;}
  const pressed=i=>pad.buttons[i]?.pressed&&!oldButtons[i];
  if(pressed(14)||pressed(15)){
    const keys=Object.keys(modes),direction=pressed(15)?1:-1;mode=keys[(keys.indexOf(mode)+direction+keys.length)%keys.length];refresh();
  }
  if(pressed(4)||pressed(5))document.querySelector('[data-hero="'+(hero==='vee'?'clyde':'vee')+'"]').click();
  if(pressed(0))document.querySelector('#play').click();
  oldButtons=pad.buttons.map(b=>b.pressed);padFrame=requestAnimationFrame(pollPad);
}
addEventListener('gamepadconnected',()=>{if(!padFrame)padFrame=requestAnimationFrame(pollPad);});

