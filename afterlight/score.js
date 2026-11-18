'use strict';

// A rail bell's falling fourth becomes the bass line. The melody leaves alternate bars open for contact sounds.
const MeridianScore=(()=>{
  const noteNames=[38,45,48,43,41,38], tune=[12,null,null,7,null,10,null,null,5,null,7,null,null,null,null,null];
  const bar=4*60/86,step=bar/8;
  let next=0,index=0,bus=null,lastWave=0;
  let level=Number(store.get('railScore',.65));
  function voice(ctx,at,midi,dur,amplitude,bowed){
    const hz=440*Math.pow(2,(midi-69)/12),env=ctx.createGain();
    env.gain.setValueAtTime(.00001,at);env.gain.exponentialRampToValueAtTime(amplitude,at+(bowed?.16:.012));env.gain.exponentialRampToValueAtTime(.00001,at+dur);
    const filter=ctx.createBiquadFilter();filter.type='lowpass';filter.frequency.setValueAtTime(bowed?540:1900,at);filter.frequency.exponentialRampToValueAtTime(bowed?180:480,at+dur);filter.Q.value=.55;
    const osc=ctx.createOscillator();osc.type=bowed?'sawtooth':'triangle';osc.frequency.setValueAtTime(hz,at);
    osc.connect(filter);filter.connect(env);env.connect(bus);osc.start(at);osc.stop(at+dur+.02);osc.onended=()=>{osc.disconnect();env.disconnect();filter.disconnect();};
  }
  function tick(){
    const c=Sound.ctx;
    if(!c||c.state!=='running'||Sound.muted||Game.state!=='play'||Game.mode!=='arcade'||Game.wave>6||level<=0){
      if(bus&&lastWave){bus.gain.setTargetAtTime(0,c.currentTime,.035);lastWave=0;}return;
    }
    if(!bus){bus=c.createGain();bus.gain.value=0;bus.connect(Sound.musicIn());}
    const now=c.currentTime,wave=Game.wave;
    if(wave!==lastWave){lastWave=wave;index=0;next=now+.07;bus.gain.setTargetAtTime(level,now,.09);}
    if(next<now-.05)next=now+.02;
    if(next>now+.13)return;
    const root=noteNames[wave-1],cell=index%16;
    if(cell===0||cell===8)voice(c,next,root+(cell===8?-5:0),1.72,.049,true);
    if(tune[cell]!=null)voice(c,next,root+12+tune[cell],.87,.042,false);
    if((wave>=4||Combat.streak>=3)&&index%4===2)voice(c,next,root+7,.135,.049,true);
    index++;next+=step;
  }
  const draw=Game.draw;Game.draw=function(dt){tick();return draw.call(this,dt);};
  const row=document.createElement('div');row.className='set';row.innerHTML='<label for="rail-score">Meridian score</label><div class="ctl"><input id="rail-score" type="range" min="0" max="1" step="0.05"><output></output></div>';
  const range=row.querySelector('input'),out=row.querySelector('output');
  range.value=level;out.value=Math.round(level*100)+'%';range.oninput=()=>{level=Number(range.value);store.set('railScore',level);out.value=Math.round(level*100)+'%';if(bus)bus.gain.setTargetAtTime(level,Sound.now(),.05);};
  document.querySelector('#s-ambience').closest('.set').after(row);
  return {tick};
})();

