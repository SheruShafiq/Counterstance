'use strict';

// The opening arc uses Arcade's authority, encounter queue, death, revive, score and wave messages.
// Both seats render the station. A late join receives the current track sweep and its age.
const MeridianLine=(()=>{
  const stops=[
    {name:'The crossing',tag:'A single blade',roster:[['ronin',0,0,12,.78]]},
    {name:'Opposite platforms',tag:'Cover the firing line',roster:[['gunner',0,-7,14,.86],['ronin',1.6,5,11,1]]},
    {name:'The turnstile',tag:'Read the first blow',roster:[['dancer',0,1,13,1],['ronin',3,-9,10,.85],['dancer',6,6,14,.85]]},
    {name:'Live rail',tag:'Jump or parry the current',sweep:8,roster:[['brute',0,-3,14,.72],['gunner',2.8,9,13,.9]]},
    {name:'Signal loss',tag:'Crossfire',sweep:6.5,roster:[['dancer',0,-3,13,1],['caster',1.4,7,16,.85],['gunner',4,-9,15,.90],['ronin',6.5,2,12,1]]},
    {name:'The last conductor',tag:'Terminus',sweep:9,boss:true,roster:[['duelist',0,0,14,.80]]}
  ];
  const ui=document.createElement('div');ui.id='line-hud';ui.hidden=true;
  ui.innerHTML='<div class="line-dots" aria-hidden="true">'+stops.map(()=>'<i></i>').join('')+'</div><span class="line-name"></span><span class="line-hint"></span>';
  document.body.append(ui);
  const name=ui.querySelector('.line-name'),hint=ui.querySelector('.line-hint'),dots=[...ui.querySelectorAll('i')];
  const result=document.createElement('dialog');result.id='line-result';result.setAttribute('aria-labelledby','arrival-heading');
  result.innerHTML='<p>MERIDIAN LINE &nbsp; / &nbsp; TERMINUS</p><h2 id="arrival-heading">Last train home.</h2><div class="result-stats"></div><div class="result-actions"><button id="line-on">Continue to endless</button><button id="line-home">Depart station</button></div>';document.body.append(result);
  let wave=0,elapsed=0,next=0,serial=0,finished=false,pass=null,strip=null,streak=0,lastHint='',lastVisible=false,runAt=0;
  const load=World.load,simulate=Game.simulate,plan=Arcade.planWave,spawn=Arcade.spawnEnemy,announce=Arcade.announce,skip=Game.skipBreak,recv=Net.recv,sendMode=Net.sendMode;
  function teardown(){
    if(strip){strip.geometry.dispose();strip.material.dispose();strip.removeFromParent();strip=null;}
    if(MeridianStation.active){Lit.forget(MeridianStation.active.group);MeridianStation.dispose();}
    if(result.open)result.close();
    wave=0;pass=null;finished=false;ui.hidden=true;lastVisible=false;
  }
  World.load=function(layout){if(this.layout!==layout&&this.layout==='arena')teardown();return load.call(this,layout);};
  const begin=Game.begin;
  Game.begin=function(fullReset){const r=begin.call(this,fullReset);runAt=Time.real;streak=0;return r;};
  World.buildArenaNight=function(g){
    MeridianStation.build(g);
    strip=new THREE.Mesh(new THREE.PlaneGeometry(44,.27),new THREE.MeshBasicMaterial({color:'#ffc68b',transparent:true,depthWrite:false,side:THREE.DoubleSide}));
    strip.rotation.x=-Math.PI/2;strip.position.y=.042;strip.visible=false;g.add(strip);
  };
  Arcade.planWave=function(n){
    const stop=stops[n-1];if(!stop)return plan.call(this,n);
    const spawnList=stop.roster.map(([type,t,x,z,hp])=>[type,t,{berth:[x,z],hpMult:hp*(Net.connected?1.30:1),boss:!!stop.boss,elite:!!stop.boss}]);
    if(Net.connected&&!stop.boss)spawnList.push(['ronin',2.4,{berth:[-7,-4],hpMult:.75}]);
    if(stop.boss)this.bossName=['THE LAST CONDUCTOR','TERMINUS'];
    return {n,mod:null,modKey:'',boss:!!stop.boss,name:stop.name.toUpperCase(),over:'MERIDIAN '+String(n).padStart(2,'0')+' / 06 · '+stop.tag.toUpperCase(),spawns:spawnList,hazards:{}};
  };
  Arcade.spawnEnemy=function(q){
    const berth=q.opts?.berth;if(!berth)return spawn.call(this,q);
    const [x,z]=berth,e=Enemies.spawn(q.type,x,z,{...q.opts,spawn:q.type==='caster'?'fade':'drop'});
    FX.ring(x,World.groundAt(x,z)+.04,z,1.6,.18,{color:q.opts.boss?'#f6c793':'#c9dae1',life:.52,thick:.055,ground:true});
    if(q.opts.boss){this.boss=e;Cam.addTrauma(.35);FX.keyLight(x,e.y+2,z,3,'#f0bc88');}
  };
  Arcade.announce=function(w){
    const r=announce.call(this,w);
    if(w.n===1 && Game.waveT===0)Player.yaw=0;
    wave=w.n;elapsed=0;next=3.1;pass=null;finished=false;
    if(result.open)result.close();if(strip)strip.visible=false;
    const stop=stops[wave-1];name.textContent=stop?String(wave).padStart(2,'0')+'  /  '+stop.name:'ENDLESS  /  '+wave;
    dots.forEach((el,i)=>el.className=i<wave-1?'past':i===wave-1?'now':'');
    return r;
  };
  function openPass(id,direction,age=0,hit=false){
    serial=id;pass={id,direction,age,hit};
    if(age<.18)MeridianSound.play('railSignal',direction*.55);
  }
  function current(dt){
    if(!strip)return;
    const stop=stops[wave-1];
    if(!stop?.sweep||Game.interT||!Game.remaining()){pass=null;strip.visible=false;return;}
    if(!Net.guest_&&Settings.get('hazards')>0&&elapsed>=next){
      next=elapsed+stop.sweep;openPass(serial+1,serial%2?1:-1);
      if(Net.host_)Net.send('ev',{t:'meridianRail',wave,id:serial,dir:pass.direction,age:0});
    }
    if(!pass)return;
    const age0=pass.age;pass.age+=dt;
    const zAt=a=>pass.direction*(-21.6+Math.max(0,a-1.05)*13);
    const z=zAt(pass.age),before=zAt(age0),p=Player;
    strip.visible=true;strip.position.z=z;strip.material.opacity=pass.age<1.05?.46+.38*Math.sin(pass.age*20):.95;
    if(pass.age>=1.05&&!pass.hit&&Math.min(before,z)-.25<=p.z&&p.z<=Math.max(before,z)+.25){
      pass.hit=true;
      if(p.y<.82&&p.state!=='dead'&&p.state!=='release'){
        Combat.strike({kind:'wave',weight:'medium',hazard:true,dmg:13,x:p.x,y:p.y+.36,z:p.z,fx:p.x,fy:.16,fz:p.z-pass.direction*4,
          onParry:()=>FX.weld(p.x,p.y+.32,p.z,22,{dir:[0,1,0],speed:[2,5]}),onHit:()=>MeridianSound.play('railContact')});
      }
    }
    if(pass.age>4.42){pass=null;strip.visible=false;}
  }
  function showResult(){
    if(finished)return;finished=true;pass=null;if(strip)strip.visible=false;
    const score=Math.round(Arcade.score),record=Math.max(score,store.get('lineRecord',0));store.set('lineRecord',record);
    const time=Math.max(0,Math.floor(Time.real-runAt));
    result.querySelector('.result-stats').textContent='Score '+score.toLocaleString()+'   /   Best '+record.toLocaleString()+'   /   '+Math.floor(time/60)+'m '+time%60+'s   /   Longest streak '+streak;
    result.querySelector('#line-on').hidden=Net.guest_;result.querySelector('#line-home').textContent=Net.guest_?'Leave station':'Depart station';
    Game.pause();result.showModal();MeridianSound.play('arrivalBell');
  }
  Game.skipBreak=function(){
    if(!this.interT)return;
    if(this.mode==='arcade'&&this.wave===6){if(!finished){showResult();if(Net.host_)Net.send('ev',{t:'meridianEnd'});}return;}
    return skip.call(this);
  };
  result.addEventListener('cancel',e=>e.preventDefault());
  result.querySelector('#line-on').onclick=()=>{
    if(Net.guest_)return;result.close();Game.resume();skip.call(Game);
  };
  result.querySelector('#line-home').onclick=()=>{if(Net.connected)Net.leave();location.assign('./');};
  Net.recv=function(m){
    if(m.t==='meridianRail'){if(this.guest_&&Game.mode==='arcade'&&Game.wave===m.wave&&Number.isFinite(m.age)&&Math.abs(m.dir)===1)openPass(m.id,m.dir,m.age);return;}
    if(m.t==='meridianEnd'){if(this.guest_&&Game.mode==='arcade'&&Game.wave===6)showResult();return;}
    const closing=result.open&&m.t==='wave'&&m.n>6;
    const r=recv.call(this,m);if(closing){if(result.open)result.close();Game.resume();}return r;
  };
  Net.sendMode=function(fresh){
    const r=sendMode.call(this,fresh);
    if(this.host_&&Game.mode==='arcade'){
      if(pass)this.send('ev',{t:'meridianRail',wave,id:pass.id,dir:pass.direction,age:pass.age});
      if(finished)this.send('ev',{t:'meridianEnd'});
    }return r;
  };
  function updateHud(){
    const visible=Game.state==='play'&&Game.mode==='arcade'&&!result.open;
    if(lastVisible!==visible){ui.hidden=!visible;lastVisible=visible;}
    if(!visible)return;
    let line='';
    if(MeridianFight.ready)line=Input.label('attack')+'  /  RETURN';
    else if(pass&&pass.age<1.05)line='LIVE RAIL  /  JUMP OR PARRY';
    else if(wave===1&&elapsed<12&&MeridianFight.count===0)line=Input.label('parry')+'  /  CATCH     '+Input.label('attack')+'  /  RETURN';
    if(line!==lastHint){hint.textContent=line;lastHint=line;}
  }
  Game.simulate=function(dt){
    simulate.call(this,dt);
    if(this.mode!=='arcade')return;
    elapsed+=dt;MeridianStation.tick(dt);current(dt);
    streak=Math.max(streak,Combat.streak);
  };
  const draw=Game.draw;Game.draw=function(dt){updateHud();return draw.call(this,dt);};
  const ready=Menu.setReady;
  Menu.setReady=function(){
    const notice=$('flash-notice');
    if(notice){
      Loading.hide();
      const observer=new MutationObserver(()=>{if(!notice.isConnected){observer.disconnect();this.setReady();}});
      observer.observe(notice.parentNode,{childList:true});return;
    }
    ready.call(this);
    const q=new URLSearchParams(location.search);
    if(q.get('panel')==='coop'&&!Net.invited){Menu.unsplash('route');if(HEROES[q.get('hero')])Player.setHero(q.get('hero'),true);setTimeout(()=>CoopUI.open(),320);}
  };
  const entry=document.createElement('button');entry.type='button';entry.textContent='Afterlight departures';entry.id='line-back';
  entry.onclick=()=>location.assign('./');document.querySelector('#title').append(entry);
  const fromDepartures=!!location.hash||new URLSearchParams(location.search).has('panel'),toTitle=Game.toTitle;
  Game.toTitle=function(){if(fromDepartures&&!Net.connected&&!Net.local){location.assign('./');return;}return toTitle.call(this);};
  return {stops,get pass(){return pass;},get finished(){return finished;}};
})();

