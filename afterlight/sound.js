'use strict';

// Damped bar modes, a short band of sliding metal, and two separate attacks on the station bell.
// A cache holds mono PCM. Each cue still uses the game's pan, world mix, duck and mute.
const MeridianSound = (() => {
  const voices={
    returnBlade:{length:.49,bar:1380,body:245,air:.20,ring:.13,thud:.14,decay:10,glide:-3.6},
    returnPalm:{length:.38,bar:540,body:112,air:.14,ring:.06,thud:.38,decay:16,glide:-6.2},
    railSignal:{length:.81,bar:716,body:203,air:.015,ring:.15,thud:.035,decay:6.5,glide:0,double:.23},
    arrivalBell:{length:1.9,bar:432,body:153,air:.013,ring:.19,thud:.047,decay:3.8,glide:0,double:.39},
    railContact:{length:.23,bar:905,body:105,air:.14,ring:.085,thud:.16,decay:19,glide:-2.2}
  };
  const rate=24000, cache=new Map(), prepared=new Map();
  function render(name){
    const v=voices[name], pcm=new Float32Array(Math.ceil(v.length*rate));
    let seed=773,low=0,previous=0;
    const ratios=[1,2.68,4.03,5.41],levels=[1,.41,.19,.085];
    for(let i=0;i<pcm.length;i++){
      const t=i/rate;
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      const white=seed/2147483648-1;low+=.23*(white-low);
      const air=(low-previous)*3.3;previous+=.055*(low-previous);
      let sample=0;
      for(let strike=0;strike<(v.double?2:1);strike++){
        const age=t-(strike?v.double:0);if(age<0)continue;
        const hz=v.bar*(strike?1.498:1), env=(1-Math.exp(-age*1250))*Math.exp(-v.decay*age);
        let modes=0;
        for(let j=0;j<4;j++)modes+=levels[j]*Math.sin(2*Math.PI*hz*ratios[j]*age)*Math.exp(-age*j*3);
        const body=Math.sin(2*Math.PI*v.body*(age+.029*(1-Math.exp(-age*30))));
        sample+=env*(v.ring*modes+v.thud*body*Math.exp(-age*17));
        sample+=v.air*air*Math.exp(-age*29)*(1-Math.exp(-age*900))*(.65+.35*Math.cos(age*(140+v.glide*age)));
      }
      pcm[i]=sample*Math.min(1,(pcm.length-i)/110);
    }
    return pcm;
  }
  // Prepare the resonators before the first strike without occupying a simulation frame.
  try{
    const code='const rate='+rate+', voices='+JSON.stringify(voices)+';\n'+render.toString()+'\nfor(const name of Object.keys(voices)){const pcm=render(name);postMessage({name,pcm},[pcm.buffer]);}close();';
    const url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));
    const worker=new Worker(url);URL.revokeObjectURL(url);
    worker.onmessage=e=>{if(!cache.has(e.data.name))prepared.set(e.data.name,e.data.pcm);};
  }catch{}
  function buffer(name){
    if(!cache.has(name)){
      const samples=prepared.get(name)||render(name),b=Sound.ctx.createBuffer(1,samples.length,rate);
      b.copyToChannel(samples,0);cache.set(name,b);prepared.delete(name);
    }return cache.get(name);
  }
  function play(name,pan=0){
    if(!Sound.ctx||Sound.muted||!voices[name])return;
    const source=Sound.ctx.createBufferSource();source.buffer=buffer(name);
    source.connect(Sound._kit.out('sfx',pan));source.start();
    source.onended=()=>source.disconnect();
  }
  const say=Sound.say;
  Sound.say=function(name,o={}){
    if(voices[name]){play(name,o.pan||0);return;}
    return say.call(this,name,o);
  };
  return {play,render};
})();

