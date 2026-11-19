const TAU=Math.PI*2,SR=32000;
const BANK={
 step:[.13,76,43,.16,.5],jump:[.26,158,70,.35,.25],dash:[.32,280,51,.52,.2],
 guard:[.22,545,250,.24,.3],swing:[.34,320,60,.62,.22],hammer:[.41,143,35,.62,.43],
 tell:[.21,435,580,.08,.24],bolt:[.42,980,180,.38,.26],hurt:[.24,106,34,.59,.40],
 fall:[.56,89,27,.47,.49],vent:[.70,156,31,.83,.34],revive:[1,375,720,.04,.37]
};
function sample(kind,seed){
 const [dur,hi,lo,air,level]=BANK[kind],a=new Float32Array(Math.ceil(SR*dur));let ph=0,noise=0,last=0;
 for(let i=0;i<a.length;i++){const t=i/SR,u=t/dur;seed=(Math.imul(1664525,seed)+1013904223)>>>0;
  const raw=seed/2147483648-1;noise+=((kind==='step'?.15:.32)+.27*(1-u))*(raw-noise);const high=raw-last;last=raw;
  const f=lo+(hi-lo)*Math.exp(-u*3.2);ph+=TAU*f/SR;
  const env=Math.min(1,t/(kind==='dash'||kind==='swing'?.037:.003))*Math.exp(-u*(kind==='swing'?4.9:5.7));
  a[i]=(Math.sin(ph)*.52+Math.sin(ph*1.91)*.09+noise*air+high*.11*air)*env*level;
 }return a;
}
function bronze(low,dur){
 const data=new Float32Array(Math.ceil(SR*dur)),modes=[[1,1,2.2],[2.38,.58,4.1],[2.99,.35,6.8],[4.25,.25,6.9],[5.47,.18,9.4],[7.32,.09,16]];
 for(let i=0;i<data.length;i++){const t=i/SR;let v=0;for(const [k,w,d] of modes)v+=w*Math.sin(t*TAU*low*k+Math.sin(t*low*.7)*.036)*Math.exp(-t*d/dur);data[i]=v*.26*Math.min(1,t/.0018)*Math.min(1,(dur-t)/.03);}
 return data;
}
function glassSound(breaking){
 const duration=breaking?.63:.28,data=new Float32Array(Math.ceil(duration*SR)),chips=breaking?11:3;
 for(let j=0;j<chips;j++){
  const start=Math.floor((breaking?.0048*j*j:.012*j)*SR),base=breaking?790+(j*811)%2300:958+j*630;
  for(let i=start;i<data.length;i++){const t=(i-start)/SR,env=Math.min(1,t/.0016)*Math.exp(-t*(breaking?22+j:19))/(1+j*.31);
   const ph=TAU*t*base*(breaking?1:1-.21*t);
   data[i]+=(Math.sin(ph)+.32*Math.sin(ph*2.71)+.12*Math.sin(ph*4.41))*env*(breaking?.17:.24);
  }
 }
 return data;
}
export class Orchestra{
 constructor(opts){this.opts=opts;this.ctx=null;this.samples=new Map();this.next=0;this.beat=0;this.lastEvent=0;this.lastStage=-1;}
 async wake(){
  if(!this.ctx){const ctx=this.ctx=new AudioContext();const main=this.main=ctx.createGain(),lim=ctx.createDynamicsCompressor();main.connect(lim);lim.connect(ctx.destination);lim.threshold.value=-12;lim.ratio.value=3;
   this.music=ctx.createGain();this.music.connect(main);this.effects=ctx.createGain();this.effects.connect(main);this.delay=ctx.createDelay(.65);this.delay.delayTime.value=.227;
   const ret=ctx.createGain();ret.gain.value=.17;this.delay.connect(ret);ret.connect(main);this.delayGain=ctx.createGain();this.delayGain.gain.value=.33;ret.connect(this.delayGain);this.delayGain.connect(this.delay);
   this.mix();let seed=728;for(const name of Object.keys(BANK))this.cache(name,sample(name,++seed));
   this.cache('glassBreak',glassSound(true));this.cache('sendGlass',glassSound(false));this.cache('parry',bronze(771,.85));this.cache('heavyParry',bronze(492,1.02));this.cache('ring',bronze(131,2.1));this.cache('altar',bronze(278,1.5));this.cache('bell',bronze(86,3.4));this.cache('drum',sample('hammer',1851));
  }
  if(this.ctx.state==='suspended')await this.ctx.resume().catch(()=>{});
 }
 cache(k,data){const b=this.ctx.createBuffer(1,data.length,SR);b.copyToChannel(data,0);this.samples.set(k,b);}
 mix(){if(!this.ctx)return;const t=this.ctx.currentTime;this.main.gain.setTargetAtTime(this.opts.volume*.75,t,.035);this.music.gain.setTargetAtTime(this.opts.music*.36,t,.04);}
 play(k,v=1,pan=0,rate=1,at=null,music=false){
  const c=this.ctx,buffer=this.samples.get(k);if(!c||!buffer||c.state!=='running'||this.opts.volume===0)return;
  const time=at??c.currentTime,src=c.createBufferSource(),g=c.createGain(),p=c.createStereoPanner();src.buffer=buffer;src.playbackRate.value=rate;g.gain.value=v;p.pan.value=Math.max(-.85,Math.min(.85,pan));
  src.connect(g);g.connect(p);p.connect(music?this.music:this.effects);if(!music&&['bell','parry','heavyParry','ring','altar'].includes(k))p.connect(this.delay);src.start(time);src.onended=()=>{src.disconnect();g.disconnect();p.disconnect();};
 }
 note(hz,at,dur,v,pipe=false){
  const c=this.ctx,o=c.createOscillator(),env=c.createGain(),flt=c.createBiquadFilter(),harm=c.createOscillator(),hGain=c.createGain();
  o.type=pipe?'sine':'triangle';o.frequency.setValueAtTime(hz*1.008,at);o.frequency.exponentialRampToValueAtTime(hz,at+.08);harm.type='sine';harm.frequency.value=hz*(pipe?2.01:2.994);hGain.gain.value=pipe?.21:.16;
  flt.type='lowpass';flt.frequency.setValueAtTime(pipe?1700:3000,at);flt.frequency.exponentialRampToValueAtTime(pipe?1000:500,at+dur);
  env.gain.setValueAtTime(.001,at);env.gain.exponentialRampToValueAtTime(v,at+(pipe?.13:.007));env.gain.exponentialRampToValueAtTime(.001,at+dur);
  o.connect(flt);harm.connect(hGain);hGain.connect(flt);flt.connect(env);env.connect(this.music);o.start(at);harm.start(at);o.stop(at+dur+.02);harm.stop(at+dur+.02);
  o.onended=()=>{o.disconnect();harm.disconnect();hGain.disconnect();flt.disconnect();env.disconnect();};
 }
 cue(e,hero){
  const n=e.n,pan=hero?(e.x-hero.x)*.082:0,rate=1+((n*13)%11-5)*.012;
  const play=(k,v=1,pitch=1)=>this.play(k,v,pan,rate*pitch);
  switch(e.type){
   case 'swing':play(e.kind==='flint'?'hammer':'swing',.9,e.style===3?1.13:1);break;
   case 'sendShard':play('sendGlass',.90);play('swing',.55,1.55);break;
   case 'shardHit':play('guard',.54,1.57);break;
   case 'glassBreak':play('glassBreak',1.03);play('hurt',.33,.88);break;
   case 'parry':play(e.heavy?'heavyParry':'parry',.83);play('hurt',.5,.81);break;
   case 'hit':play('hurt',e.hero?.91:.70,e.hero?.88:1.12);break;
   case 'release':play('ring',1);play('dash',1,.65);break;
   case 'brace':play('guard',.77,.78);play('tell',.24,.65);break;
   case 'pin':play('altar',.54,1.65);play('step',1,.7);break;
   case 'unpin':play('guard',.6,1.4);break;
   case 'slam':play('hammer',1,.65);play('fall',.65,.89);break;
   case 'gift':play('bell',.72,1.54);break;
   case 'drop':play('dash',.80,.68);break;
   case 'return':play('step',.90,.68);break;
   case 'tell':if(!e.short)play('tell',.60,e.style===2?.72:1);break;
   case 'enemySwing':play(e.style===2?'hammer':'swing',.68);break;
   case 'bell':case 'roar':play('bell',1,e.type==='roar'?.65:1);break;
   case 'kiln':play('vent',.85,.63);break;
   case 'coda':if(this.ctx){const at=this.ctx.currentTime;[1,1.5,2,2.5].forEach((q,i)=>this.play('bell',.42,-.48+i*.31,q,at+i*.27));}break;
   case 'arrive':play('dash',.38,.68);break;
   case 'altar':case 'clear':play('altar',e.type==='clear'?.35:.8);break;
   case 'fall':play('fall',.72,e.boss?.6:1);break;
   case 'hazard':play('tell',.77,.47);break;
   case 'guard':case 'dash':case 'jump':case 'vent':case 'revive':case 'bolt':case 'step':play(e.type,e.type==='step'?.48:.82);break;
  }
 }
 tick(s,playing){
  const c=this.ctx;if(!c||c.state!=='running'||!playing||!this.opts.music||!this.opts.volume){this.next=0;return;}
  const now=c.currentTime,stage=s.stage,heated=s.enemies.some(e=>e.kind==='abbot'&&e.phase===2);
  if(this.next<now-.18||stage!==this.lastStage){this.next=now+.035;this.beat=0;this.lastStage=stage;}
  const tones=[[0,7,10,14,12,7,5,3],[0,3,7,6,10,7,3,-2],[0,5,8,12,15,12,8,7]][stage],root=[123.47,110,130.81][stage],step=60/(heated?130:stage===1?112:96)/2;
  while(this.next<now+.14){const b=this.beat++,at=this.next;this.next+=step;
   if(b%2===0||heated)this.note(root*2**(tones[(b>>1)%8]/12)*(b%8===6?2:1),at,.51,.37);
   if(b%8===0)this.note(root*.5,at,step*6,.45,true);
   if(s.status==='fight'&&(b%4===0||stage>0&&b%8===5))this.play('drum',b%4===0?.95:.48,0,b%4===0?.72:1.45,at,true);
   if(b%16===10)this.note(root*2**(tones[((b>>1)+2)%8]/12)*2,at,step*3,.21,true);
  }
 }
}

