// Tombaugh's physical kit. A visible panel and its collision are one object.
// The user, 2026-10-02: "DESTRUCTIBLE, REACTIVE, FUN ENVOIRNMENT!"
'use strict';

const TownStructure = {
  nodes: [], grid: new Map(), pending: [], dirty: new Set(), stamp: 0, fxAt: -1, fxLeft: 0, soundAt: {}, fallBudget: 0,
  get active() { return World.layout && World.layout.kind === 'campaign'; },
  clear() { this.nodes = []; this.grid.clear(); this.pending = []; this.dirty.clear(); this.stamp = 0; this.fxAt=-1; this.soundAt={}; },
  add(row, mat, shape, solid, opts = {}) {
    // Visual panel joints are not cracks a body's centre can fall through.
    const [x,y,z,w,h,d] = row, pad=solid?.025:0, b = { x0:x-w/2-pad,x1:x+w/2+pad,y0:y-h/2,y1:y+h/2,z0:z-d/2-pad,z1:z+d/2+pad };
    const n = { id:this.nodes.length, x,y,z,w,h,d, row, mat, shape, b, solid, alive:true, hp:opts.hp ?? (mat === 'glass' || mat === 'ice' ? 1 : mat === 'stone' ? 3 : 2), children:[], ...opts };
    n.maxHp = n.hp; b.town = n; if (solid) World.box(b);
    for (const p of n.supports || []) p.children.push(n);
    this.nodes.push(n);
    for (let ix=Math.floor(b.x0/8);ix<=Math.floor(b.x1/8);ix++) for(let iz=Math.floor(b.z0/8);iz<=Math.floor(b.z1/8);iz++) { const k=ix+','+iz; if(!this.grid.has(k)) this.grid.set(k,[]); this.grid.get(k).push(n); }
    return n;
  },
  reset() {
    if (!this.active) return;
    this.pending=[]; Destruct.marks.clear(); this.fxAt=-1; this.soundAt={}; Player.townImpactAt=0;
    for (const n of this.nodes) { n.alive=!n.latent; n.hp=n.maxHp; n.b.off=!!n.latent; if(n.solid && !World.boxes.includes(n.b)) World.boxes.push(n.b); if(n.ramp&&!World.ramps.includes(n.ramp))World.ramps.push(n.ramp); this.draw(n); }
    this.flush(); World.index();
  },
  draw(n) {
    if (!n.mesh) return;
    if(n.alive) { _bkP.set(n.x,n.y,n.z); _bkS.set(n.w,n.h,n.d); _bkQ.setFromEuler(_bkE.set(n.rx||0,n.ry||0,n.rz||0)); _bkM.compose(_bkP,_bkQ,_bkS); }
    else _bkM.makeScale(0,0,0);
    n.mesh.setMatrixAt(n.slot,_bkM); this.dirty.add(n.mesh);
  },
  flush() { for(const m of this.dirty) m.instanceMatrix.needsUpdate=true; this.dirty.clear(); },
  near(x,z,r,fn) {
    const stamp=++this.stamp;
    for(let ix=Math.floor((x-r)/8);ix<=Math.floor((x+r)/8);ix++) for(let iz=Math.floor((z-r)/8);iz<=Math.floor((z+r)/8);iz++) for(const n of this.grid.get(ix+','+iz)||NO_BOXES) {
      if(!n.alive || n.stamp===stamp) continue; n.stamp=stamp; fn(n);
    }
  },
  // Both players submit damage; only the host changes health and support. The reply is the exact resulting node set.
  apply(ids, power, x,y,z, send=true, mark=0) {
    if (!this.active || !Settings.get('breakables') || !ids.length) return false;
    if(Net.guest_ && send) { Net.send('ev',{t:'townHit',place:Campaign.place,ids,power,x,y,z,mark}); return true; }
    const gone=[], hurt=[]; this.fallBudget=10;
    for(const id of ids) { const n=this.nodes[id]; if(!n || !n.alive) continue; n.hp-=power; if(n.ground) n.hp=Math.max(.5,n.hp); if(n.hold) n.hp=Math.max(.5,n.hp); if(n.hp<=0) this.remove(n,x,y,z,gone); else hurt.push([id,n.hp]); } // (the ground holds: hurt, marked, never gone; so does a node a scene breaks itself, n.hold: the roof's weak panel)
    if(gone.length) {
      this.flush(); World.index();
    }
    this.present(gone,hurt,x,y,z,mark,power);
    if(send && Net.host_) Net.send('ev',{t:'townBreak',place:Campaign.place,gone,hurt,x,y,z,mark,power});
    return !!(gone.length||hurt.length);
  },
  landSlab(p) {
    const scale=Settings.get('townDestructionFx')*Settings.get('motionFx');
    this.sound('town_collapse',p.x,p.z,.28);
    if(scale>0){FX.dust(p.x,p.y,p.z,Math.round(5*scale),{speed:4,size:[.25,.6],life:[.3,.7],color:'#aaa59a'});FX.chips(p.x,p.y,p.z,{n:Math.round(4*scale),speed:[3,7],size:[.07,.16]});}
    Cam.addTrauma(.07/(1+Math.hypot(p.x-Player.x,p.z-Player.z)*.05));
  },
  material(n) { return n.mat==='glass'||n.mat==='ice'?'glass':['metal','copper','amber','blue','rose','white','dim'].includes(n.mat)?'metal':'stone'; },
  sound(name,x,z,gap=.075) {
    if(Time.real<(this.soundAt[name]??-1))return;
    this.soundAt[name]=Time.real+gap; Sound.say(name,{pan:panOf(x,z)});
  },
  present(gone,hurt,x,y,z,mark=0,power=1) {
    // Reliable structural events carry the presentation too. Keep these local: no duplicate FX/SFX packets.
    netMute(1);try {
      for(const [id] of hurt.slice(0,16)){const n=this.nodes[id];if(n)Destruct.marks.surface(n,x,y,z,mark,power);}
      const scale=Settings.get('townDestructionFx')*Settings.get('motionFx');
      if(this.fxAt!==Time.real){this.fxAt=Time.real;this.fxLeft=48;}
      const ids=gone.length?gone:hurt.map(v=>v[0]), step=Math.max(1,Math.ceil(ids.length/12)), heard=new Set();
      for(let i=0;i<ids.length;i+=step) {
        const n=this.nodes[ids[i]];if(!n||n.mat==='pool')continue;
        const m=this.material(n),px=clamp(x,n.b.x0,n.b.x1),py=clamp(y,n.b.y0,n.b.y1),pz=clamp(z,n.b.z0,n.b.z1);
        const dx=n.x-x,dz=n.z-z,L=Math.hypot(dx,dz)||1;
        if(!heard.has(m)){heard.add(m);this.sound(gone.length?'town_'+m:'chip_'+(m==='glass'?'tile':m),px,pz);}
        const count=Math.min(this.fxLeft,Math.round((gone.length?8:3)*scale));this.fxLeft-=count;
        if(count<=0)continue;
        if(m==='stone')FX.dust(px,py,pz,Math.ceil(count*.45),{dir:[dx/L,dz/L],speed:4,size:[.18,.48],life:[.25,.65],color:'#a9a99e',up:1.2});
        for(let j=0;j<count;j++) {
          const vx=dx/L*rand(2,7)+rand(-3,3),vy=rand(2,7),vz=dz/L*rand(2,7)+rand(-3,3);
          if(m==='glass')FX.shard(px,py,pz,vx,vy,vz,{size:rand(.045,.14),color:pick(['#d7f9ff','#82c5d1','#edfaff']),life:rand(.4,1),grav:22});
          else if(m==='metal')FX.spark(px,py,pz,vx*1.5,vy,vz*1.5,{color:pick(['#ffbc75','#ffedcb']),life:rand(.16,.5),grav:20,len:.09,width:.018});
          else FX.shard(px,py,pz,vx,vy,vz,{size:rand(.06,.19),color:TownArt.colors[n.mat]||'#999b94',life:rand(.45,1),grav:24});
        }
        if(m==='metal'&&Settings.get('flashes')>0)FX.glow(px,py,pz,.5*Settings.get('flashes')*scale,'#ffc87f',.075);
      }
      if(gone.length>12){this.sound('town_collapse',x,z,.28);Cam.addTrauma(Math.min(.32,gone.length*.006)/(1+Math.hypot(x-Player.x,z-Player.z)*.035));}
    }finally{netMute(-1);}
  },
  // A facade consists of many destructible panels. Its continuous height, not one sill, supports a wall-run.
  wallFace(P,normal) {
    const nx=normal[0],nz=normal[1];if(Math.max(Math.abs(nx),Math.abs(nz))<.98)return null;
    const xFace=Math.abs(nx)>.9, plane=(xFace?P.x:P.z)-(xFace?nx:nz)*P.r, tang=xFace?P.z:P.x;
    const spans=[];this.near(P.x,P.z,2,n=>{if(!n.solid)return;const b=n.b,face=xFace?(nx>0?b.x1:b.x0):(nz>0?b.z1:b.z0),lo=xFace?b.z0:b.x0,hi=xFace?b.z1:b.x1;
      if(Math.abs(face-plane)<.16&&tang>lo-P.r*.7&&tang<hi+P.r*.7&&hi-lo>.7&&b.y1>P.y-.5&&b.y0<P.y+3)spans.push(b);
    });
    spans.sort((a,b)=>a.y0-b.y0);let lo=Infinity,hi=-Infinity,seed=null;
    for(const b of spans){if(!seed){if(b.y0>P.y+.45)continue;lo=b.y0;hi=b.y1;seed=b;}else if(b.y0<=hi+.22)hi=Math.max(hi,b.y1);}
    return seed?{...seed,y0:lo,y1:hi}:null;
  },
  remove(n,x,y,z,gone,remote=false,falling=false) {
    if(!n.alive) return; n.alive=false; n.hp=0; n.b.off=true; this.draw(n); gone.push(n.id);
    if(n.ramp){const i=World.ramps.indexOf(n.ramp);if(i>=0)World.ramps.splice(i,1);}
    // Cosmetic debris has a strict budget. Collision holes and missing structures never expire with the rubble.
    if(n.mat!=='pool' && gone.length<85) {
      const col=TownArt.colors[n.mat] || '#71808c', dx=n.x-x,dz=n.z-z,L=Math.hypot(dx,dz)||1;
      const count=n.solid?(this.material(n)==='glass'?5:4):1;
      for(let i=0;i<count;i++) Breakables.spawnChunk(n.x+rand(-.3,.3)*n.w,n.y+rand(-.3,.3)*n.h,n.z+rand(-.3,.3)*n.d,dx/L*rand(2,7),falling?rand(-2,0):rand(2,6),dz/L*rand(2,7),Math.min(1.4,n.w*.4),Math.min(.65,n.h*.45),Math.min(1.4,n.d*.4),col);
    }
    if(n.reveal) for(const k of n.reveal) this.show(k); // (what a break uncovers, on every peer: the roof's rim round the panel's hole)
    if(n.reseam) this.near(n.x,n.z,Math.max(n.w,n.d)/2+1,m=>{const a=m.mesh&&m.mesh.geometry.getAttribute('townHide');if(!a||!m.alive)return;a.setX(m.slot,TownLook.hide(m));a.needsUpdate=true;}); // (its neighbours' sides onto the hole turn from seams to edges, lit: the edge Clyde grips)
    if(n.reaction && !remote) this.pending.push({id:n.id,x:n.x,y:n.y,z:n.z,t:.38});
    if(remote) return;
    // Real, parryable slabs carry the collapse into the floor below. Never one physics body per panel.
    if(falling && n.solid && n.y>3 && n.w*n.d>.5 && this.fallBudget>0 && Threats.projs.filter(p=>!p.dead&&p.kind==='slab').length<32) {
      this.fallBudget--;
      const previous=Threats.aiming;Threats.aiming=Partner.here&&Math.hypot(Partner.x-n.x,Partner.z-n.z)<Math.hypot(Player.x-n.x,Player.z-n.z)?Partner:Player;
      Threats.proj({townSlab:true,x:n.x,y:n.y,z:n.z,vx:rand(-.4,.4),vy:-1,vz:rand(-.4,.4),r:.5,kind:'slab',dmg:18,weight:'heavy',grav:26,life:6,color:'#bcada0',marker:true,size:[Math.min(2.6,n.w),.28,Math.min(2.6,n.d)]});Threats.aiming=previous;
    }
    for(const child of n.children) if(child.alive && !child.hold && (child.supports.filter(p=>p.alive).length < (child.minSupport||1))) this.remove(child,x,y,z,gone,false,true);
  },
  // a latent node (built hidden, n.latent: the roof's rim) put in place: drawn and solid; reset() hides it again
  show(n) { if(n.alive) return; n.alive=true; n.hp=n.maxHp; n.b.off=false; if(n.solid&&!World.boxes.includes(n.b))World.boxes.push(n.b); this.draw(n); this.flush(); World.index(); },
  hit(x,y,z,r,power,send=true) {
    const ids=[];
    this.near(x,z,r,n=>{ const b=n.b; if(Math.hypot(Math.max(b.x0-x,0,x-b.x1),Math.max(b.y0-y,0,y-b.y1),Math.max(b.z0-z,0,z-b.z1))<=r) ids.push(n.id); });
    return this.apply(ids,Math.max(.3,power),x,y,z,send);
  },
  line(x1,z1,x2,z2,y,r,power,send=true) {
    const ids=[], dx=x2-x1,dz=z2-z1,L=dx*dx+dz*dz;
    this.near((x1+x2)/2,(z1+z2)/2,Math.sqrt(L)/2+r+4,n=>{
      const u=L?clamp01(((n.x-x1)*dx+(n.z-z1)*dz)/L):0, x=x1+dx*u,z=z1+dz*u,b=n.b;
      if(Math.hypot(Math.max(b.x0-x,0,x-b.x1),Math.max(b.y0-y,0,y-b.y1),Math.max(b.z0-z,0,z-b.z1))<=r) ids.push(n.id);
    });
    return this.apply(ids,power,(x1+x2)/2,y,(z1+z2)/2,send);
  },
  lance(x,y,z,ex,ey,ez,r,power) {
    const dx=ex-x,dy=ey-y,dz=ez-z,L=dx*dx+dy*dy+dz*dz,ids=[];
    this.near((x+ex)/2,(z+ez)/2,Math.hypot(dx,dz)/2+r+4,n=>{const u=L?clamp01(((n.x-x)*dx+(n.y-y)*dy+(n.z-z)*dz)/L):0,b=n.b,px=x+dx*u,py=y+dy*u,pz=z+dz*u;
      if(Math.hypot(Math.max(b.x0-px,0,px-b.x1),Math.max(b.y0-py,0,py-b.y1),Math.max(b.z0-pz,0,pz-b.z1))<=r)ids.push(n.id);
    });return this.apply(ids,power,x,y,z);
  },
  cut(P,range,half,power,at) {
    if(!this.active) return; const ids=[];
    this.near(P.x,P.z,range+1,n=>{
      if(n.mat==='pool' || (at && at.town && at.town.has(n.id))) return;
      // The closest point on the panel, not its centre: a sword can cut the end of a long wall.
      const x=clamp(P.x,n.b.x0,n.b.x1),z=clamp(P.z,n.b.z0,n.b.z1);
      if(n.b.y1<P.y+.15 || n.b.y0>P.y+2.2 || !P.inSector({x,y:clamp(P.y,n.b.y0,n.b.y1),z,r:.1,h:1.5},range+.15,half)) return;
      if(at) (at.town ||=new Set()).add(n.id); ids.push(n.id);
    });
    this.apply(ids,Math.max(.7,power),P.x,P.y+1,P.z,true,1);
  },
  body(P,dt) {
    if(!this.active || Time.game<(P.townImpactAt||0))return;
    const sp=Math.hypot(P.vx,P.vz);if(sp<17 || P.state==='wallrun')return;
    const x=P.x+P.vx*(dt+.035),z=P.z+P.vz*(dt+.035),ids=[];
    this.near(x,z,1,n=>{if(n.solid && n.mat==='glass' && Math.abs(n.w<n.d?P.vx:P.vz)>10 && n.b.y1>P.y+.3 && n.b.y0<P.y+1.5 && x>n.b.x0-.5 && x<n.b.x1+.5 && z>n.b.z0-.5 && z<n.b.z1+.5)ids.push(n.id);});
    if(ids.length){P.townImpactAt=Time.game+.12;this.apply(ids,3,x,P.y+1,z);}
  },
  tick(dt) {
    if(!this.active) return;
    TownArt.light.value=Settings.get('townLight');
    TownArt.palette.pool.opacity=Settings.get('townGlow');TownLook.tick();if(typeof Heart!=='undefined')Heart.frame(dt);
    this.lightT=(this.lightT||0)-dt;if(this.lightT<=0){this.lightT=.2;TownArt.lightFrame();}
    if(Net.guest_) return;
    for(let i=this.pending.length-1;i>=0;i--) { const p=this.pending[i]; p.t-=dt; if(p.t>0)continue; this.pending.splice(i,1);
      // A ruptured pressure vessel throws parryable fragments, using the existing replicated projectile system.
      this.hit(p.x,p.y,p.z,3.6,3);
      for(let j=0;j<8;j++) {const a=j*TAU/8;Threats.proj({x:p.x+Math.cos(a)*.8,y:p.y+.5,z:p.z+Math.sin(a)*.8,vx:Math.cos(a)*12,vy:3,vz:Math.sin(a)*12,grav:8,life:1.5,r:.18,kind:'shard',dmg:6,weight:'light',color:'#ffbf79'});}
      Sound.say('town_pressure',{pan:panOf(p.x,p.z)}); FX.burst(p.x,p.y,p.z,18,{speed:[3,9],colors:['#ffb36b','#fff1d2'],life:[.15,.4]});
    }
  },
  onNet(m) {
    if(!this.active || m.place!==Campaign.place) return;
    if(m.t==='townHit' && Net.host_ && Array.isArray(m.ids) && Number.isFinite(m.power)) this.apply(m.ids.slice(0,8000),clamp(m.power,.1,30),m.x,m.y,m.z,true,m.mark===1?1:0);
    if(m.t==='townBreak' && Net.guest_) { const gone=[];for(const id of m.gone||[]) {const n=this.nodes[id];if(n)this.remove(n,m.x,m.y,m.z,gone,true);} for(const [id,hp] of m.hurt||[]) if(this.nodes[id])this.nodes[id].hp=hp;this.flush();World.index();this.present(gone,m.hurt||[],m.x,m.y,m.z,m.mark||0,m.power||1); }
    if(m.t==='townSnapshot' && Net.guest_) { for(const [id,hp] of m.state||[]) {const n=this.nodes[id];if(!n)continue;if(hp<=0){n.alive=false;n.b.off=true;this.draw(n);if(n.ramp){const i=World.ramps.indexOf(n.ramp);if(i>=0)World.ramps.splice(i,1);}}n.hp=hp;}this.flush();World.index(); }
  },
  snapshot() { return this.nodes.filter(n=>n.hp!==n.maxHp).map(n=>[n.id,n.hp]); },
};

const TownArt = {
  mats:[], textures:[], clocks:[], batches:null, light:{value:1.2}, night:{value:0}, wet:{value:0}, edge:{value:0}, lights:[],
  colors:{stone:'#7f898b',metal:'#485f70',pave:'#566473',copper:'#a46e48',cream:'#b3ae97',dark:'#273442',glass:'#427b89',ice:'#70afbb',amber:'#ffb65c',dim:'#c8884a',blue:'#7adae6',rose:'#f18b9a',white:'#ffe8c4',red:'#ff4434',pane:'#6f9aa6',pool:'#b48a6b'},
  clear() {
    const owned=new Set(this.mats);
    if(World.G)World.G.traverse(o=>{if(o.isInstancedMesh && owned.has(o.material))o.dispose();});
    Lit.items=Lit.items.filter(it=>!owned.has(it.o));
    for(const t of this.textures)t.dispose(); // (the materials aren't disposed, CS-139, 2026-10-13: that deleted their compiled shaders, so every district
    // recompiled them on each visit, and the launch's shader burn couldn't keep them; three.js shares a program by key, so this keeps ~13, not one a visit)
    this.mats=[];this.textures=[];this.clocks=[];this.lights=[];this.minute=-1;TownStructure.clear();
  },
  material(key) {
    const glow=['amber','dim','blue','rose','white','red'].includes(key), m=glow?Lit.track(new THREE.MeshBasicMaterial({color:new THREE.Color(this.colors[key]).multiplyScalar(key==='dim'?1:2.4)}),'color'):new THREE.MeshLambertMaterial({color:this.colors[key]});
    // Directional face shading and fine material joints survive at gameplay distance. No screen grain.
    if(!glow) {m.onBeforeCompile=s=>{s.uniforms.townLit=Lit.u;s.uniforms.townLight=this.light;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 townP;').replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvec4 tp=vec4(transformed,1.);\n#ifdef USE_INSTANCING\ntp=instanceMatrix*tp;\n#endif\ntownP=(modelMatrix*tp).xyz;');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 townP; uniform float townLit; uniform float townLight;').replace('#include <color_fragment>',`#include <color_fragment>\nfloat joint=smoothstep(.97,.996,fract(townP.y*.5)); diffuseColor.rgb*=1.-joint*.12;`).replace('#include <opaque_fragment>','outgoingLight *= townLit * townLight;\n#include <opaque_fragment>');};m.customProgramCacheKey=()=> 'tombaugh-readable';}
    if(!glow){const compile=m.onBeforeCompile;m.onBeforeCompile=s=>{compile(s);s.uniforms.townSources={value:this.sources};s.uniforms.townColors={value:this.sourceColors};s.uniforms.townNight=this.night;s.uniforms.townWet=this.wet;s.uniforms.townFlashP={value:LightRig.flashPos};s.uniforms.townFlashC={value:TownLook.flash};s.uniforms.townEdge=this.edge;s.vertexShader=s.vertexShader.replace('varying vec3 townP;','varying vec3 townP; varying vec3 townL; varying vec3 townLN; varying vec3 townS; varying vec4 townH; attribute float townHide;').replace('townP=(modelMatrix*tp).xyz;','townP=(modelMatrix*tp).xyz; townL=transformed; townLN=objectNormal; townS=vec3(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz),length(modelMatrix[2].xyz)); townH=vec4(mod(townHide,2.),mod(floor(townHide*.5),2.),mod(floor(townHide*.25),2.),mod(floor(townHide*.125),2.));\n#ifdef USE_INSTANCING\ntownS*=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));\n#endif');s.fragmentShader=s.fragmentShader.replace('uniform float townLight;','uniform float townLight; uniform vec4 townSources[16]; uniform vec3 townColors[16]; uniform float townNight; uniform float townWet; uniform vec3 townFlashP; uniform vec3 townFlashC; uniform float townEdge; varying vec3 townL; varying vec3 townLN; varying vec3 townS; varying vec4 townH;\n'+TownLook.EDGE).replace('outgoingLight *= townLit * townLight;',TownLook.glsl);};}
    this.mats.push(m); return m;
  },
  box(x,y,z,w,h,d,mat='stone',solid=true,opts={}) {return TownStructure.add([x,y,z,w,h,d],mat,'box',solid,opts);},
  cyl(x,y,z,r,h,mat='metal',solid=true,opts={}) {return TownStructure.add([x,y,z,r*2,h,r*2],mat,'cyl',solid,opts);},
  attached(n,x,y,z,w,h,d,mat) {return this.box(x,y,z,w,h,d,mat,false,{supports:[n],hp:1});},
  beam(a,b,w,mat='metal',parent=null) {const d=new THREE.Vector3().subVectors(new THREE.Vector3(...b),new THREE.Vector3(...a)), q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.clone().normalize()),e=new THREE.Euler().setFromQuaternion(q);return this.box((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,w,d.length(),w,mat,false,{rx:e.x,ry:e.y,rz:e.z,supports:parent?[parent]:[]});},
  sign(text,x,y,z,w=8,h=1.3,color='#ffc779',yaw=0,clock=false,parent=null) {
    const c=document.createElement('canvas');c.width=1024;c.height=160;const g=c.getContext('2d'),t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;this.textures.push(t);
    // (forceSinglePass, CS-139, 2026-10-12: a flat sign's two sides never overlap, and three.js's two-pass transparent DoubleSide rebuilt
    // these materials' program lookup twice a frame, 16 signs ~0.6 ms of the town's CPU)
    const mat=Lit.track(new THREE.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,side:THREE.DoubleSide,forceSinglePass:true}),'color');this.mats.push(mat);
    // a hung sign reads right from both sides (HQ, 2026-10-29: VEE + CLYDE / REPAIRS read mirrored from the loft): the back face samples its texture flipped
    mat.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <map_fragment>',THREE.ShaderChunk.map_fragment.replace('texture2D( map, vMapUv )','texture2D( map, gl_FrontFacing ? vMapUv : vec2( 1.0 - vMapUv.x, vMapUv.y ) )'));};
    const key='sign'+this.textures.length;this.palette[key]=mat;this.colors[key]=color;
    const supports=parent?[parent]:[this.box(x-w*.45,y/2,z+.15,.12,y,.12,'metal'),this.box(x+w*.45,y/2,z+.15,.12,y,.12,'metal')];
    const n=TownStructure.add([x,y,z,w,h,.08],key,'plane',true,{ry:yaw,supports,hp:1});
    const paint=line=>{g.clearRect(0,0,1024,160);g.fillStyle='#111922';g.fillRect(0,0,1024,160);g.fillStyle=color;g.fillRect(0,148,1024,4);g.textAlign='center';g.textBaseline='middle';g.font='600 88px sans-serif';g.fillText(line,512,77,980);t.needsUpdate=true;};paint(text);if(clock)this.clocks.push(paint);return n;
  },
  pool(x,y,z,r,color,parent=null) {const n=TownStructure.add([x,y,z,r*2,r*2,1],'pool','plane',false,{rx:-Math.PI/2,supports:parent?[parent]:[],tint:color,hp:1});this.lights.push({x,y:y+2,z,r:r*1.8,color,parent:n});return n;},
  lamp(x,z,y=5,color='amber') {
    const p=this.box(x,y/2,z,.18,y,.18,'metal',true,{hp:2});this.attached(p,x+.7,y,z,1.7,.16,.55,'metal');this.attached(p,x+.7,y-.1,z,1.3,.06,.4,color);this.pool(x+.7,.045,z,5,this.colors[color],p);return p;
  },
  arch(x,y,z,w,h,mat='copper',parent=null) {
    const feet=[];for(const side of [-1,1])feet.push(this.box(x+side*w/2,y+h*.33,z,.45,h*.66,.5,mat,true,{supports:parent?[parent]:[]}));
    for(let i=0;i<12;i++){const a=i*Math.PI/12,b=(i+1)*Math.PI/12;this.beam([x+Math.cos(a)*w/2,y+h*.66+Math.sin(a)*h*.34,z],[x+Math.cos(b)*w/2,y+h*.66+Math.sin(b)*h*.34,z],.4,mat,feet[i<6?1:0]);}
  },
  stairs(x,z,w,len,h,base=0,up=-1,mat='metal') {
    const steps=Math.ceil(h/.3), d=len/steps;let last=null;
    for(let i=0;i<steps;i++){const height=(i+1)*h/steps,zz=z+up*((i+.5)*d-len/2),ramp={x0:x-w/2,x1:x+w/2,z0:zz-d/2-.005,z1:zz+d/2+.005,base,lo:base+i*h/steps,hi:base+height,up:up<0?'-z':'+z'};World.ramps.push(ramp);last=this.box(x,base+height/2,zz,w,height,d+.02,mat,false,{hp:3,ramp});}
    this.beam([x-w/2,base+1,z-up*len/2],[x-w/2,base+h+1,z+up*len/2],.08,'amber');return last;
  },
  deck(x,y,z,w,d,mat='metal',supports=[]) {
    if(!supports.length && y>1) {for(const sx of [-1,1])for(let zz=-d/2+.3;zz<d/2;zz+=Math.min(8,Math.max(1,d-.6)))supports.push(this.box(x+sx*(w/2-.3),y/2,z+zz,.3,y,.3,'copper',true,{hp:4}));}
    const tiles=[];const nx=Math.ceil(w/3),nz=Math.ceil(d/3);
    for(let i=0;i<nx;i++)for(let j=0;j<nz;j++)tiles.push(this.box(x-w/2+(i+.5)*w/nx,y-.16,z-d/2+(j+.5)*d/nz,w/nx-.025,.32,d/nz-.025,mat,true,{supports,minSupport:Math.min(2,supports.length)||1,hp:3}));
    return tiles;
  },
  rail(x,y,z,w,along='x',parent=null) {
    for(let i=0;i<=w;i+=2){const xx=along==='x'?x-w/2+i:x,zz=along==='z'?z-w/2+i:z;this.box(xx,y+.5,zz,.08,1,.08,'metal',false,{supports:parent?[parent]:[]});}
    this.box(x,y+.95,z,along==='x'?w:.08,.08,along==='z'?w:.08,'copper',false,{supports:parent?[parent]:[]});
  },
  tower(x,z,w,d,h,name='',style='stone',lit=true) {
    const levels=Math.max(1,Math.round(h/4.2)), H=4.2;let below=[];const all=[];
    for(let k=0;k<levels;k++) {
      const base=k*H, pillars=[];
      for(const sx of [-1,1])for(const sz of [-1,1])pillars.push(this.box(x+sx*(w/2-.3),base+H/2,z+sz*(d/2-.3),.55,H,.55,'copper',true,{supports:below.length?[below.reduce((a,b)=>Math.hypot(a.x-x-sx*w/2,a.z-z-sz*d/2)<Math.hypot(b.x-x-sx*w/2,b.z-z-sz*d/2)?a:b)]:[],hp:5}));
      const top=this.deck(x,base+H,z,w+.4,d+.4,'metal',pillars);all.push(...top);
      // Hollow rooms, open lower storefronts, breakable infill and bright inset glazing.
      for(const side of [-1,1])for(let xx=-w/2+1.5;xx<w/2;xx+=3) {
        if(k===0 && Math.abs(xx)<3)continue;
        const n=this.box(x+xx,base+.55,z+side*d/2,2.95,1.1,.3,style,true,{supports:below.length?[below[Math.min(below.length-1,Math.floor((xx+w/2)/w*below.length))]]:[],hp:3});
        this.box(x+xx,base+2.3,z+side*d/2,2.35,2.4,.08,'glass',true,{supports:[n],hp:1});
        for(const edge of [-1,1])this.box(x+xx+edge*1.35,base+2.5,z+side*d/2,.25,2.8,.35,style,true,{supports:[n],hp:2});
        this.box(x+xx,base+3.75,z+side*d/2,2.95,.4,.35,style,true,{supports:[n]});
        if(lit)this.attached(n,x+xx,base+3.52,z+side*(d/2+.19),2.3,.055,.035,k%3===1?'blue':'amber');
      }
      for(const side of [-1,1])for(let zz=-d/2+1.5;zz<d/2;zz+=3) {const n=this.box(x+side*w/2,base+H/2,z+zz,.24,H-.35,2.95,style,true,{supports:below.length?[below[Math.min(below.length-1,Math.floor((zz+d/2)/d*below.length))]]:[],hp:3});if(lit)this.attached(n,x+side*(w/2+.16),base+3.4,z+zz,.05,.06,2.6,'dim');}
      for(const side of [-1,1])this.box(x,base+H-.05,z+side*(d/2+.2),w+.7,.16,.22,'cream',false,{supports:top});
      below=top;
    }
    // A reachable stepped roof and a real ventilation plant, not a solid skyscraper block.
    this.deck(x,levels*H+.65,z,w*.55,d*.6,'stone',below);
    const rooftop=below[0];for(const side of [-1,1]){this.cyl(x+side*w*.28,levels*H+.7,z,1,.9,'metal',true,{supports:[rooftop]});this.box(x+side*w*.28,levels*H+1.2,z,2.3,.12,2.3,'cream',false,{supports:[rooftop]});}
    for(const side of [-1,1]){const pipe=this.box(x+side*(w/2+.22),levels*H/2,z+d/2+.22,.18,levels*H,.18,'copper',false,{supports:below});for(let y=2;y<levels*H;y+=4.2)this.box(x+side*(w/2+.22),y,z+d/2+.22,.33,.13,.33,'metal',false,{supports:[pipe]});}
    if(name){const canopy=this.deck(x,2.5,z+d/2+1,w*.75,2.2,'copper');this.box(x,2.5,z+d/2+2.1,w*.75,.16,.09,'amber',false,{supports:canopy});}
    if(name){const s=this.sign(name,x,3.3,z+d/2+.3,w*.93,1.1,'#ffcb89',0,false,all[0]);this.pool(x,.04,z+d/2+2,6,'#bc895f',s);}
    return {x,z,w,d,h:levels*H,roof:below};
  },
  bridge(x,y,z,w,d=3,parents=[]) {
    const floor=this.deck(x,y,z,w,d,'metal',parents);
    for(const side of [-1,1]){this.rail(x,y,z+side*d/2,w,'x',floor[0]);this.box(x,y-.23,z+side*d/2,w,.08,.09,'blue',false,{supports:floor});}
    return floor;
  },
  vessel(x,y,z) {
    const b=this.cyl(x,y+1,z,.65,2,'copper',true,{hp:2,reaction:'pressure'});this.attached(b,x,y+1.3,z+.67,.7,.18,.06,'amber');this.cyl(x,y+2.1,z,.24,.2,'metal',false,{supports:[b]});return b;
  },
  heart(x,z) {
    // Distant plant silhouette: the radiators glow; the subatomic black hole is never drawn as a giant orb.
    if(DEV_HOST)return Heart.place(this.G,x,z,this.L.id); // (the plant at its map distance and the town's emblem over it: heart.js, CS-029, HQ 2026-10-29; localhost first)
    for(const side of [-1,1])this.box(x+side*9,20,z,4,40,7,'dark',false);
    for(let j=0;j<3;j++)for(let i=0;i<40;i++){const a=i*TAU/40,b=(i+1)*TAU/40,r=16+j*4,y=43+j*4;this.beam([x+Math.cos(a)*r,y+Math.sin(a)*3,z+Math.sin(a)*r],[x+Math.cos(b)*r,y+Math.sin(b)*3,z+Math.sin(b)*r],j===1?.3:.7,j===1?'amber':'copper');}
    for(let i=0;i<16;i++){const a=i*TAU/16;this.box(x+Math.cos(a)*8,45,z+Math.sin(a)*8,1.4,15,1.4,'amber',false);}
    this.cyl(x,43,z,8,5,'cream',false);this.cyl(x,53,z,5,1,'white',false);
  },
  build(G,L) {
    this.clear();this.G=G;this.L=L;this.palette={};for(const key of Object.keys(this.colors))if(!key.startsWith('sign'))this.palette[key]=this.material(key);
    this.sources=Array.from({length:16},()=>new THREE.Vector4(0,-100,0,1));this.sourceColors=Array.from({length:16},()=>new THREE.Color(0));
    // One shared pool texture gives signs and lamps a broad reflected wash, without dozens of dynamic lights.
    // (half floats, CS-029, 2026-10-28: an 8-bit alpha ramp added in linear light stepped several sRGB levels at a time in the dark, rings on every floor)
    const P=64,px=new Uint16Array(P*P*4);for(let y=0;y<P;y++)for(let x=0;x<P;x++){const r=Math.min(1,Math.hypot(x+.5-P/2,y+.5-P/2)/(P/2)),a=r<.4?.32-(.19*r/.4):.13*(1-(r-.4)/.6),i=(y*P+x)*4;px[i]=px[i+1]=px[i+2]=THREE.DataUtils.toHalfFloat(1);px[i+3]=THREE.DataUtils.toHalfFloat(a);}
    const t=new THREE.DataTexture(px,P,P,THREE.RGBAFormat,THREE.HalfFloatType);t.magFilter=t.minFilter=THREE.LinearFilter;t.needsUpdate=true;this.textures.push(t);this.palette.pool.map=t;this.palette.pool.transparent=true;this.palette.pool.depthWrite=false;this.palette.pool.blending=THREE.AdditiveBlending;
    const [w,d]=L.size;World.edge=false;World.floorY=-6;World.floorSolid=true;World.area={x0:-w/2+1,x1:w/2-1,z0:-d/2+1,z1:d/2-1};
    // Tiles are real paving over a recessed service bed. They are the place's ground: a blow marks, chips and cracks them but never opens
    // them (HQ, 2026-10-29: every Clyde run fell through the club's floor and stalled; "the ground a place stands on never breaks through").
    const nx=Math.ceil(w/4),nz=Math.ceil(d/4);
    for(let i=0;i<nx;i++)for(let j=0;j<nz;j++) {
      const x=-w/2+(i+.5)*w/nx,z=-d/2+(j+.5)*d/nz,nearPool=L.id==='strip'&&Math.abs(x)<14&&[30,-32].some(pz=>Math.abs(z-pz)<14),sub=nearPool?3:1;
      for(let a=0;a<sub;a++)for(let b=0;b<sub;b++){
        const xx=x-w/nx/2+(a+.5)*w/nx/sub,zz=z-d/nz/2+(b+.5)*d/nz/sub;
        const ice=nearPool&&[30,-32].some(pz=>{const X=xx/8,Y=-(zz-pz)/8;return Math.pow(X*X+Y*Y-1,3)-X*X*Y*Y*Y<0;});
        this.box(xx,ice?-.09:-.3,zz,w/nx/sub-.02,ice?.18:.6,d/nz/sub-.02,ice?'ice':nearPool?'cream':Math.abs(x)<9?'pave':'stone',true,{hp:ice?1:5,ground:true});
      }
    }
    const bed=new THREE.Mesh(new THREE.BoxGeometry(w,1,d),this.palette.dark);bed.position.y=-6.5;G.add(bed);
    for(let z=-d/2+6;z<d/2;z+=12)for(const x of [-9,9]) {this.box(x,.025,z,.07,.04,6,'dim',false);this.box(x,-2,z,1,1,2,'copper',true,{hp:2});}
    // (the chapters to come's places, CS-029, HQ 2026-10-29: each its own builder in the night look, lit by its own practicals; localhost first)
    const own=DEV_HOST&&this.NIGHT.includes(L.id);
    if(!own&&!['club','works','home','port'].includes(L.id))for(let z=-d/2+10;z<d/2;z+=23)for(const x of [-11,11])this.lamp(x,z,5.4,(Math.round(z)%2)?'amber':'blue');
    this[own?L.id+'Night':L.id](G,L);
    if(!['club','works','home','port'].includes(L.id))this.skyline(w,d);
    this.sign('→ '+(L.next==='chapel'?'CHAPEL SQUARE':(TOMBAUGH.find(p=>p.id===L.next)?.name||'CONTINUE').toUpperCase()),L.exit[0],3,L.exit[1]-.4,10,1);
    // Foundations matter too. Removing the paving under a support can bring its structure down.
    for(const n of TownStructure.nodes)if((n.solid || n.ramp) && !(n.supports&&n.supports.length) && n.b.y0>=-.01 && n.b.y0<.6){
      const floor=(TownStructure.grid.get(Math.floor(n.x/8)+','+Math.floor(n.z/8))||[]).find(p=>p!==n && p.solid && Math.abs(p.b.y1)<.01 && n.x>=p.b.x0 && n.x<=p.b.x1 && n.z>=p.b.z0 && n.z<=p.b.z1);
      if(floor){n.supports=[floor];floor.children.push(n);}
    }
    // Every repeated structural panel shares its draw call, while retaining independent health and collision.
    const outline=new THREE.Shape();outline.moveTo(-.48,-.48);outline.lineTo(.48,-.48);outline.lineTo(.48,.48);outline.lineTo(-.48,.48);outline.closePath();const bevel=new THREE.ExtrudeGeometry(outline,{depth:.96,bevelEnabled:true,bevelSegments:1,steps:1,bevelSize:.02,bevelThickness:.02});bevel.translate(0,0,-.48);
    const geos={box:bevel,cyl:new THREE.CylinderGeometry(.5,.5,1,12),plane:new THREE.PlaneGeometry(1,1)};
    const groups=new Map();for(const n of TownStructure.nodes){const k=n.shape+':'+n.mat;if(!groups.has(k))groups.set(k,[]);groups.get(k).push(n);}
    for(const rows of groups.values()){const first=rows[0],geo=geos[first.shape].clone(),mesh=new THREE.InstancedMesh(geo,this.palette[first.mat],rows.length);G.add(mesh);geo.setAttribute('townHide',new THREE.InstancedBufferAttribute(Float32Array.from(rows,n=>TownLook.hide(n)),1));rows.forEach((n,i)=>{n.mesh=mesh;n.slot=i;TownStructure.draw(n);if(n.tint)mesh.setColorAt(i,new THREE.Color(n.tint));else if(['pave','metal','stone','cream'].includes(n.mat))mesh.setColorAt(i,new THREE.Color().setScalar(.86+((n.id*17)%13)/70));});mesh.computeBoundingSphere();}
    TownStructure.flush();this.lightFrame();this.tick(L.clock);
    TownLook.k=-1;TownLook.tick();World.fogBase.copy(World.fogBaseTarget);World.fogDensity=World.fogDensityTarget;
  },
  tick(seconds) {const m=Math.floor(seconds/60);if(m===this.minute)return;this.minute=m;for(const paint of this.clocks)paint(Campaign.clockText(seconds));},
  lightFrame() {
    // The nearest sixteen fixtures light the surfaces; broken signs and lamps lose their reflected light too.
    const px=typeof Player!=='undefined'?Player.x:0,pz=typeof Player!=='undefined'?Player.z:0;
    this.lights.sort((a,b)=>(a.parent.alive?Math.hypot(a.x-px,a.z-pz):1e9)-(b.parent.alive?Math.hypot(b.x-px,b.z-pz):1e9));
    for(let i=0;i<16;i++){const l=this.lights[i];if(l&&l.parent.alive){this.sources[i].set(l.x,l.y,l.z,l.r);this.sourceColors[i].set(l.color).multiplyScalar(Settings.get('townGlow'));}else{this.sources[i].set(0,-100,0,1);this.sourceColors[i].set(0);}}
  },
  skyline(w,d) {
    // The view continues beyond the playable district: distant service blocks, cable bridges and the Pluto night.
    for(let i=0;i<22;i++){const side=i%2?1:-1,x=side*(w/2+13+(i%3)*9),z=d/2-12-Math.floor(i/2)*d/10,h=12+(i*17%26);this.tower(x,z,10,13,h,'','dark');this.deck(x,0,z,12,15,'stone');}
    const starGeo=new THREE.BufferGeometry(),a=[];for(let i=0;i<110;i++){const k=i*2.39996,r=200+i%7*20;a.push(Math.sin(k)*r,70+(i*31%160),Math.cos(k)*r);}starGeo.setAttribute('position',new THREE.Float32BufferAttribute(a,3));const mat=Lit.track(new THREE.PointsMaterial({color:'#8fa2b2',size:.13,sizeAttenuation:true}),'color');this.mats.push(mat);World.G.add(new THREE.Points(starGeo,mat));
    for(const z of [d*.22,-d*.24])for(let i=0;i<12;i++){const x0=-w/2+i*w/12,x1=x0+w/12,y0=16+Math.pow(x0/(w/2),2)*3,y1=16+Math.pow(x1/(w/2),2)*3;this.beam([x0,y0,z],[x1,y1,z],.055,'copper');}
  },

  chapel(G,L) {
    // Wedding chapel: warm nave, repeated ribs, open doors and an antenna bell tower, beneath the industrial Heart.
    const x=-21,z=24;const roof=[];
    for(const side of [-1,1])for(let zz=12;zz<=39;zz+=4.5){const n=this.box(x+side*10,4.5,zz,.55,9,4.4,'cream');this.attached(n,x+side*9.7,5.2,zz,.08,4.3,2.2,'amber');}
    for(let zz=10;zz<=40;zz+=5)this.arch(x,0,zz,20,12,'copper');
    for(const side of [-1,1])for(let zz=12;zz<40;zz+=4)this.box(x+side*5,10.7,zz,10,.22,3.95,'metal',true,{hp:3});
    for(let zz=16;zz<39;zz+=4)for(const side of [-1,1]){const n=this.box(x+side*5,.6,zz,6,1.2,.65,'copper');this.attached(n,x+side*5,1.1,zz-.25,6,.8,.18,'cream');}
    this.box(x,1,12,4,2,2,'cream');this.sign('THE CHAPEL',x,8.3,41,17,1.4);
    this.arch(x,0,41,10,10,'cream');this.pool(x,.04,30,13,'#dc9d60');
    const bell=this.tower(-23,-15,9,10,25,'','cream');for(let i=0;i<5;i++){const n=this.box(-26+i*1.4,29+i%2,-15,.1,8+i,.1,'metal',false,{supports:bell.roof});this.beam([-28,30+i,-15],[-19,30+i,-15],.08,'metal',n);}
    this.tower(26,26,16,19,12,'REGISTRY');this.tower(27,-14,17,24,21,'TOMBAUGH');
    this.stairs(8,29,5,12,4.2);const p=this.deck(8,4.2,16,7,14);this.bridge(8,4.2,7,21,4,p);this.deck(13,8.4,-15,9,20);this.box(18,4.2,0,.5,8.4,20,'metal');
    for(const zz of [8,-3,-14,-25]){this.box(0,.12,zz,11,.24,2,'cream');for(const side of [-1,1])this.cyl(side*7,.5,zz,1,1,'copper');}
    this.heart(0,-88);this.sign('TOMBAUGH',2,13,-43,26,3);this.sign('THE HEART OF THE OUTER SYSTEM',2,9.8,-43,25,1.1);
  },
  approach(G,L) {this.street(G,L,false);},
  line(G,L) {this.street(G,L,true);},
  street(G,L,quarantine,heart=true) {
    const labels=quarantine?['REGIONAL DEPOT','REMAIN INDOORS','AI HUB','HEALTH CHECK']:['NEURAL / REPAIR','NIGHT KITCHEN','MOTOR / OFF','TRANSIT'];
    const buildings=[];for(let i=0;i<7;i++)for(const side of [-1,1])buildings.push(this.tower(side*24,75-i*25,14,19,8.4+(i%3)*4.2,labels[i%4],i%2?'metal':'stone'));
    // Three connected routes: street, 4.2 m service terraces, then 8.4 m roofs and crossings.
    for(const side of [-1,1]) {
      this.stairs(side*12,83,5,12,4.2);
      for(let i=0;i<6;i++){const z=62-i*25,y=4.2+(i%2)*4.2;const deck=this.deck(side*13,y,z,7,18);this.box(side*17,y-1,z,.28,2,18,'metal');this.box(side*10,y-.2,z,.09,.1,18,'blue',false,{supports:deck});if(i<5)this.box(side*16,4.2,z-12,.45,8.4,12,'stone');this.vessel(side*12,y,z+5);}
    }
    for(const z of [49,-2,-52])this.bridge(0,8.4,z,33,4);
    for(const z of [27,-24]){const supports=[];for(const xx of [-15,-10])for(const zz of [z-3,z+3])supports.push(this.box(xx,.65,zz,.15,1.3,.15,'metal'));this.deck(-12.5,1.3,z,5.5,6.4,'metal',supports);this.box(-12.5,.03,z,.1,.03,8,'amber',false);}
    for(const z of [60,10,-40]) {this.arch(0,0,z,21,11,'metal');this.sign(quarantine?'QUARANTINE / CHECKPOINT':'LOWER RING',0,9,z,12,1);}
    if(quarantine)for(let z=36;z>-80;z-=26){this.box(-6,1.1,z,10,2.2,.5,'cream');this.box(8,1.1,z-9,7,2.2,.5,'copper');this.vessel(11,0,z-5);}
    if(heart)this.heart(-42,-151);
  },
  club(G,L) {
    for(const side of [-1,1])for(let z=-31;z<24;z+=4){const wall=this.box(side*26,6,z,.45,12,3.95,'dark');this.attached(wall,side*25.7,5,z,.08,8,.12,side<0?'rose':'blue');}
    // Columns carry the mezzanine. Cut the supports and the balcony comes down into the dance floor.
    for(const side of [-1,1])for(let z=-21;z<20;z+=12){const posts=[this.box(side*12,2.4,z,.5,4.8,.5,'copper',true,{hp:4}),this.box(side*24,2.4,z,.5,4.8,.5,'copper',true,{hp:4})];const deck=this.deck(side*18,4.8,z,12,11,'metal',posts);this.rail(side*12,4.8,z,10,'z',deck[0]);this.box(side*12,4.55,z,.09,.1,11,'rose',false,{supports:deck});}
    this.stairs(-18,26,7,14,4.8);this.stairs(18,26,7,14,4.8);this.bridge(0,4.8,-24,36,4);
    for(let x=-9;x<=9;x+=3)for(let z=-18;z<=12;z+=3){const floor=this.box(x,-.003,z,2.98,.03,2.98,'glass',true,{hp:1});this.attached(floor,x,.015,z,2.8,.015,.035,(Math.round((x+z)/3)&1)?'rose':'blue');}
    for(const x of [-9,9]) {const sp=this.box(x,2,-16,1.6,4,1.3,'metal');for(let y=1;y<4;y+=1)this.cyl(x,y,-15.3,.5,.12,'dark',false,{rx:Math.PI/2,supports:[sp]});}
    this.deck(0,.6,-20,10,5,'copper');
    for(let x=-9;x<=9;x+=3){const b=this.box(x,.8,-28,2.95,1.6,1.5,'copper');this.attached(b,x,1.65,-28,3,.12,2,'cream');for(let j=0;j<4;j++)this.cyl(x-1+j*.6,2,-28,.12,.6,j%2?'glass':'amber',true,{hp:1,supports:[b]});}
    this.sign('MOTOR / OFF',0,10,-32,21,3,'#ffaebd');this.sign('00:16',0,5,-31,6,1.2,'#ffdda5',0,true);
    this.pool(-5,.08,-6,13,'#e36d8b');this.pool(8,.08,3,12,'#60bccb');
    for(const side of [-1,1])for(const z of [-13,1,13]){const table=this.cyl(side*20,.9,z,1.2,.18,'cream');this.cyl(side*20,.4,z,.16,.8,'copper');for(const dz of [-2,2])this.box(side*22,.5,z+dz,3,1,1,'rose');}
    // The breakout wall is genuinely cuttable; the exit stays reachable by either balcony too.
    for(const x of [-6,-3,0,3,6])this.box(x,2.5,-34,2.95,5,.28,'glass',true,{hp:2});this.sign('SERVICE / EXIT',0,6,-34,10,1,'#8ee2ea');
  },
  home(G,L) {
    for(const side of [-1,1])for(let z=-8;z<26;z+=4)this.box(side*15,4,z,.35,8,3.95,'stone');
    for(let x=-13.5;x<15;x+=3)this.box(x,4,-10,2.95,8,.35,'stone');
    this.deck(0,8,8,30,36);this.stairs(12,16,4,12,4.2);const loft=this.deck(5,4.2,-3,19,12,'copper');this.rail(5,4.2,3,18,'x',loft[0]);
    for(const x of [-9,6]) {const bench=this.box(x,.85,0,7,1.7,2,'metal');this.attached(bench,x,1.75,0,7.3,.14,2.2,'cream');for(let i=0;i<4;i++){this.box(x-2.5+i*1.7,2.15,-.2,.7,.6,.7,'copper');const l=this.box(x-2.5+i*1.7,2.55,-.5,.6,.07,.6,'blue',false);if(DEV_HOST)this.lights.push({x:x-2.5+i*1.7,y:2.4,z:-.3,r:2.6,color:this.colors.blue,parent:l});}} // (the bench lamps light the bench: CS-029, a room lit by what is in it)
    this.sign('W32.STUXNET / 2010',-8,4,-9.7,8,1.2);this.sign('OFF THIS ROCK',8,2.8,0,3.5,.55);this.cyl(8,2.1,0,.25,.65,'glass');
    for(let y=1;y<6;y+=1.5){this.deck(-12,y,-5,4,6);for(let i=0;i<3;i++)this.box(-12,y+.4,-7+i*2,1,.8,1,'copper');}
    this.box(6,4.6,-5,5,.8,3,'cream');this.box(6,5,-6,4,.15,1,'rose');this.sign('VEE + CLYDE / REPAIRS',0,6.7,26,24,1.8);
    for(const x of [-8,8]){this.box(x,7,6,5,.12,.4,'white',false);this.pool(x,.04,6,9,'#e3b982');}
    this.tower(-24,-26,12,19,12,'FOURTH STREET');this.tower(24,-26,12,19,16,'REPAIRS');this.vessel(-11,0,20);
  },
  yard(G,L) {
    for(let i=0;i<12;i++){const x=(i%2?1:-1)*(18+(i%3)*7),z=37-Math.floor(i/2)*17,h=2.6+(i%3)*2.6;const b=this.tower(x,z,9,11,h,'','metal');for(let zz=z-4;zz<z+5;zz+=1.2)this.box(x,h+.05,zz,8,.08,.12,'copper',false,{supports:b.roof});}
    const a=this.box(-30,12,-15,1.5,24,2,'copper',true,{hp:6}),b=this.box(30,12,-15,1.5,24,2,'copper',true,{hp:6});this.bridge(0,24,-15,63,4,[a,b]);
    const hook=this.box(0,17,-15,.16,14,.16,'metal',true,{supports:[a,b]});this.deck(0,10,-15,8,6,'copper',[hook]);
    for(const z of [24,-6,-37]){this.bridge(0,7.8,z,31,3);this.vessel(-9,0,z);this.vessel(10,0,z+3);}
    this.stairs(-15,49,6,12,5.2);this.sign("IF IT EXPLODES IT'S NOT FOR SALE",0,7.5,42,30,1.7);this.heart(64,-105);
  },
  ring(G,L) {
    for(let i=0;i<5;i++)for(const side of [-1,1]){const x=side*29,z=55-i*28;this.tower(x,z,14,21,8.4+(i%3)*4.2);const legs=[this.box(side*14,1.6,z-3,.15,3.2,.15,'copper'),this.box(side*21,1.6,z+3,.15,3.2,.15,'copper')];const canopy=this.deck(side*17.5,3.2,z,9,8,'copper',legs);this.box(side*17,1,z,4,2,2,'cream');this.sign(i%2?'BREAD / FRESH':'HOT FOOD',side*17.5,3,z+4.2,7,1,'#ffce86',0,false,canopy[0]);this.pool(side*17,.04,z+3,6,'#d89457');}
    this.stairs(-15,74,5,10,3.2);for(const z of [40,-16,-72])this.bridge(0,8.4,z,40,4);
    this.sign('LOWER RING',0,10,-28,19,2);this.sign('18:16',0,7.5,-28,7,1.3,'#ffdfb0',0,true);this.heart(0,-145);
  },
  works(G,L) {
    // Outer shielding only: retired segments can be salvaged. This is not the live containment ring or the finale.
    for(let z=-70;z<72;z+=2)for(const side of [-1,1]){const brace=this.box(side*12,5,z,.45,10,.3,'copper',true,{hp:7});const panel=this.box(side*12.3,5,z+1,.25,9,1.65,'metal',true,{hp:2});this.attached(panel,side*12.12,4,z+1,.06,4,.1,'amber');this.box(side*10,9,z,.6,.6,1.9,'copper',true,{supports:[brace]});}
    for(let z=-66;z<68;z+=12){this.arch(0,0,z,24,12,'cream');this.bridge(0,5,z,24,3);this.pool(0,.04,z,8,'#d58b43');}
    for(const side of [-1,1])this.deck(side*9,5,0,5,138,'metal');this.stairs(-8,58,5,12,5);this.stairs(8,-55,5,12,5,0,1);
    for(const z of [35,0,-35]){this.vessel(7,0,z);this.box(-6,1,z,4,2,3,'metal');}
    this.sign('OUTER SHIELDING / SALVAGE 04',0,8,50,19,1.4);this.sign('RETIRED SEGMENTS / ISOLATED',0,7,-24,19,1.2);this.sign('BRACES EVERY 2 m',-6,3,15,8,1);
  },
  strip(G,L) {
    for(let i=0;i<5;i++)for(const side of [-1,1]){const x=side*(28+i%2*5),z=51-i*30;this.tower(x,z,17,21,8.4+(i%3)*8.4,i===0?'HONEYMOON SUITES':i===2?'HOTEL / CLOSED':'','cream');}
    // Frozen heart-shaped pools: tessellated ice can be shattered, exposing a basin and a shortcut below the promenade.
    for(const z of [30,-32]){this.sign('POOL / CLOSED',-12,1,z+9,4,.6);this.pool(0,-5.94,z,10,'#68abc3');}
    for(const z of [60,0,-60])this.bridge(0,8.4,z,44,4);
    for(const side of [-1,1]){this.stairs(side*15,76,5,15,8.4);for(const z of [37,-23,-65]){this.deck(side*16,8.4,z,8,21,'cream');this.box(side*20,5,z,.4,10,16,'metal');}}
    const p1=this.box(-20,9,66,.6,18,.6,'copper'),p2=this.box(20,9,66,.6,18,.6,'copper');const sign=this.sign('LOVE TOWN',0,16,66,35,4,'#f1b29c');sign.supports=[p1,p2];p1.children.push(sign);p2.children.push(sign);this.sign('A LIFETIME TOGETHER',0,12.8,66,23,1.2,'#c89a83',0,false,sign);
    this.heart(-80,-145);
  },
  port(G,L) {
    for(const side of [-1,1])for(let z=-48;z<50;z+=8){const p=this.box(side*31,7,z,.5,14,.6,'cream',true,{hp:5});this.box(side*31,6,z+4,.2,11,7.7,'glass',true,{hp:1});this.attached(p,side*30.65,7,z,.06,12,.1,'blue');}
    for(let z=-44;z<48;z+=12)this.arch(0,0,z,62,17,'cream');
    for(const side of [-1,1]){const deck=this.deck(side*24,5.4,0,12,85,'metal');this.rail(side*18,5.4,0,83,'z',deck[0]);this.stairs(side*24,43,7,14,5.4);}
    this.bridge(0,5.4,-33,48,6);
    for(const side of [-1,1])for(const z of [24,13,2,-9])for(let i=0;i<5;i++){const n=this.box(side*(13+i*2),.5,z,1.65,.25,1.2,'copper');this.attached(n,side*(13+i*2),1,z-.5,1.65,1,.15,'cream');}
    this.sign('TOMBAUGH / DEPARTURES',0,11,29,29,2.2);this.sign('ALL DEPARTURES SUSPENDED',0,10,-34,29,2,'#ffb08a');this.sign('12:16',0,6.6,-33,7,1.3,'#ffe0ba',0,true);
    for(const side of [-1,1]){this.arch(side*21,0,-47,12,8,'cream');this.sign(side<0?'01 / EARTH':'02 / MARS',side*21,7,-46,12,1);this.pool(side*17,.04,12,12,'#78adb8');}
  },
  // ─── The chapters to come, in the night look (CS-029, HQ 2026-10-29: "so the story lanes dress finished places instead of grey layouts") ───
  // Built from Storyboard.md's own words, lit only by what is in them, their movement read by the edge lines. Localhost first (DEV_HOST);
  // production keeps the layouts above until the user's eye. The routes, starts and exits are the layouts' own (the campaign check).
  NIGHT:['works','strip','port','line','roof'],
  glowAt(x,y,z,r,color,parent) {this.lights.push({x,y,z,r,color,parent});},
  // a working floodlight: pole, head, the light it throws (the line's checkpoints, the port's pads)
  flood(x,z,h=7,color='white',r=9,parent=null) {const p=this.box(x,h/2,z,.22,h,.22,'metal',true,{hp:3,supports:parent?[parent]:[]});this.attached(p,x,h,z,.9,.3,.5,'metal');this.attached(p,x,h-.2,z,.7,.06,.36,color);this.pool(x,.045,z,r,this.colors[color],p);return p;},
  // The Heart, near: the micro black hole is never drawn (LORE 22, PROJECT0: "fed matter and wrapped in radiators"); what shows is its
  // housing, the live ring with its braces, a halo of radiator fins in the ring's plane, a white-hot point at the centre. s scales it.
  core(x,z,s=1,glow=true) {
    const Y=45*s, R=22*s;
    if(DEV_HOST){Heart.place(this.G,x,z,this.L.id);if(glow)this.glowAt(x,Y,z,Math.hypot(x,z)*1.45,'#ff9f55',this.box(x,-5,z,.1,.1,.1,'dark',false));return;} // (the ring and fins read as a sun or a gear, HQ 2026-10-29: the plant itself now, heart.js; its warm wash over the place stays)
    this.cyl(x,4*s,z,15*s,8*s,'dark',false);this.cyl(x,Y/2,z,3.2*s,Y+26*s,'dark',false);
    for(let i=0;i<64;i++){const a=i*TAU/64,b=(i+1)*TAU/64;this.beam([x+Math.cos(a)*R,Y,z+Math.sin(a)*R],[x+Math.cos(b)*R,Y,z+Math.sin(b)*R],.45*s,'amber');}
    for(let i=0;i<32;i++){const a=i*TAU/32;this.box(x+Math.cos(a)*R,Y,z+Math.sin(a)*R,.9*s,3.2*s,.9*s,'copper',false);} // (the braces: "every two metres. You cut between them. Never through")
    for(let i=0;i<8;i++){const a=(i+.5)*TAU/8;this.beam([x+Math.cos(a)*3*s,Y,z+Math.sin(a)*3*s],[x+Math.cos(a)*R,Y,z+Math.sin(a)*R],.5*s,'copper');}
    for(let i=0;i<48;i++){const a=(i+.5)*TAU/48,r=R+2*s+(i%2?5:7)*s;this.box(x+Math.cos(a)*r,Y,z+Math.sin(a)*r,(i%2?10:14)*s,.35*s,.18*s,'dim',false,{ry:-a});}
    for(let i=0;i<48;i++){const a=i*TAU/48,b=(i+1)*TAU/48,r=R*.55;this.beam([x+Math.cos(a)*r,Y+6*s,z+Math.sin(a)*r],[x+Math.cos(b)*r,Y+6*s,z+Math.sin(b)*r],.2*s,'dim');}
    this.box(x,Y+20*s,z,.3*s,36*s,.3*s,'dim',false);
    const c=this.cyl(x,Y,z,1.4*s,2.2*s,'white',false);for(const k of [-1,1])this.cyl(x,Y+k*2.2*s,z,5*s,.5*s,'cream',false);
    if(glow)this.glowAt(x,Y,z,Math.hypot(x,z)*1.45,'#ff9f55',c); // (the Heart's light over the whole place: faint, warm, what the dead places are lit by)
  },
  worksNight(G,L) {
    // "Service tunnels in the reactor's outer shielding: warm, humming, the Heart's light through the gaps." The braces every two metres
    // are the rhythm (lit edges in the dark); the light is the Heart's, through the gaps in the inner (east) shielding, and the crews' lamps.
    for(let z=-70;z<72;z+=2)for(const side of [-1,1]){
      const gap=side>0&&((z+70)%12===6), brace=this.box(side*12,5,z,.45,10,.3,'copper',true,{hp:7});this.box(side*10,9,z,.6,.6,1.9,'copper',true,{supports:[brace]});
      if(gap){this.box(side*12.9,5,z+1,.08,8.6,.5,'white',false);this.glowAt(side*11.2,1.5,z+1,5.5,'#ff9a4a',brace);continue;} // (a gap: the Heart's light, a slit in the dark)
      this.box(side*12.3,5,z+1,.25,9,1.65,'metal',true,{hp:2});
    }
    for(const side of [-1,1])for(let z=-69;z<72;z+=6){const p=this.box(side*12.6,14,z,.5,8,5.9,'dark',false);this.beam([-12.6,18,z],[12.6,18,z],.3,'copper',p);}
    for(let z=-66;z<68;z+=12){this.arch(0,0,z,24,12,'metal');const f=this.deck(0,5,z,24,3);for(const k of [-1,1])this.rail(0,5,z+k*1.5,24,'x',f[0]);}
    for(const side of [-1,1])this.deck(side*9,5,0,5,138,'metal');this.stairs(-8,58,5,12,5);this.stairs(8,-55,5,12,5,0,1);
    for(const z of [35,0,-35]){this.vessel(7,0,z);this.box(-6,1,z,4,2,3,'metal');}
    // the salvage crews' bay: cut segments stacked, the cutting rig, two work lamps (blue-white, the only cold light down here)
    for(const [x,z] of [[-7,24],[-6.5,-14]]){for(let i=0;i<3;i++)this.box(x+(i%2)*.4,.35+i*.7,z,3.6-i*.5,.7,1.6,i%2?'copper':'metal',true,{hp:3});const l=this.box(x+2.4,1.4,z+1.6,.14,2.8,.14,'metal',true,{hp:2});this.attached(l,x+2.4,2.8,z+1.6,.5,.07,.3,'white');this.pool(x+2,.045,z+1,4.5,'#cfe6ff',l);}
    // her first bad cut, on the west shielding where the story's camera stands; the seam she lays her hand on, beside it
    this.beam([-11.95,1.1,12.2],[-11.95,1.9,13.8],.05,'dim');this.box(-11.92,1.5,14.4,.04,.8,.04,'amber',false); // (at face and shoulder height, where a hand rests on them: the story lane, 2026-10-29)
    this.sign('OUTER SHIELDING / SALVAGE 04',0,8,50,19,1.4,'#c99a62');this.sign('RETIRED SEGMENTS / ISOLATED',0,7,-24,19,1.2,'#c99a62');this.sign('BRACES EVERY 2 m',-6,3,15,8,1,'#a87a4a');
    this.core(70,-10,1.3); // (the Heart beyond the east shielding: its crown over the wall, its light through the gaps)
  },
  stripNight(G,L) {
    // "Hotel towers dark, heart-shaped pools frozen solid, a faded sign over all of it: LOVE TOWN." Dead twenty years: no window lit, the
    // street lamps out but three, the pools' underwater lamps still burning under the ice, the sign's tubes dead, catching the Heart.
    for(let i=0;i<5;i++)for(const side of [-1,1]){const x=side*(28+i%2*5),z=51-i*30;this.tower(x,z,17,21,8.4+(i%3)*8.4,'','cream',false);}
    this.sign('HONEYMOON SUITES',-28,3.3,61.8,15,1.1,'#5b4038');this.sign('HOTEL / CLOSED',-28,3.3,1.8,15,1.1,'#5b4038');this.sign('HOTEL / CLOSED',28,3.3,1.8,15,1.1,'#4a3a38');
    for(const z of [30,-32]){this.sign('POOL / CLOSED',-12,1,z+9,4,.6,'#6f8a92');this.pool(0,-5.94,z,10,'#68abc3');const rim=this.box(0,.02,z+9.5,.1,.04,.1,'dark',false);this.glowAt(0,-.6,z,13,'#3fa7c4',rim);this.glowAt(0,-.6,z-6,8,'#5ac0d8',rim);}
    for(let z=-80;z<90;z+=23)for(const x of [-11,11]){const working=(z===-11&&x<0)||(z===35&&x>0)||(z===81&&x<0);if(working)this.lamp(x,z,5.4,'amber');else{const p=this.box(x,2.7,z,.18,5.4,.18,'metal',true,{hp:2});this.attached(p,x+.7,5.4,z,1.7,.16,.55,'metal');}}
    for(const z of [60,0,-60])this.bridge(0,8.4,z,44,4);
    for(const side of [-1,1]){this.stairs(side*15,76,5,15,8.4);for(const z of [37,-23,-65]){this.deck(side*16,8.4,z,8,21,'cream');this.box(side*20,5,z,.4,10,16,'metal');}}
    const p1=this.box(-20,9,66,.6,18,.6,'copper'),p2=this.box(20,9,66,.6,18,.6,'copper');const sign=this.sign('LOVE TOWN',0,16,66,35,4,'#6e4440');sign.supports=[p1,p2];p1.children.push(sign);p2.children.push(sign);this.sign('A LIFETIME TOGETHER',0,12.8,66,23,1.2,'#4d3a34',0,false,sign);
    this.core(-70,-175,1.1);
  },
  portNight(G,L) {
    // "The spaceport, grounded under quarantine": the hall on its night power (one tube in three), the seats empty, the gates shut red,
    // the departure board the brightest thing in it, and through the west glass the grounded ships on their pads under floodlights.
    const pane=this.palette.pane;pane.transparent=true;pane.opacity=.07;pane.depthWrite=false; // (the west glass you see the ships through; its frames read by the edge lines)
    for(const side of [-1,1])for(let z=-48;z<50;z+=8){const p=this.box(side*31,7,z,.5,14,.6,'cream',true,{hp:5});this.box(side*31,6,z+4,.2,11,7.7,side<0?'pane':'glass',true,{hp:1});if((z+48)%24===0)this.attached(p,side*30.65,7,z,.06,12,.1,'blue');}
    for(let z=-44;z<48;z+=12)this.arch(0,0,z,62,17,'cream');
    for(const side of [-1,1]){const deck=this.deck(side*24,5.4,0,12,85,'metal');this.rail(side*18,5.4,0,83,'z',deck[0]);this.stairs(side*24,43,7,14,5.4);}
    this.bridge(0,5.4,-33,48,6);
    for(const side of [-1,1])for(const z of [24,13,2,-9])for(let i=0;i<5;i++){const n=this.box(side*(13+i*2),.5,z,1.65,.25,1.2,'copper');this.attached(n,side*(13+i*2),1,z-.5,1.65,1,.15,'cream');}
    // the lounge's light: a kiosk still on over the west seats, where Rafe waits; a vending glow on the east
    const kiosk=this.box(-9,1.2,16,2.4,2.4,1.4,'metal');this.attached(kiosk,-9,2.1,16.72,2,.6,.04,'white');this.pool(-11,.045,16,6,'#ffd9a8',kiosk);
    const vend=this.box(9.5,1.1,-3,1.2,2.2,.9,'metal');this.attached(vend,9.5,1.3,-2.53,.9,1.5,.04,'blue');this.pool(10,.045,-1,5,'#7adae6',vend);
    // the board: every line suspended
    const board=this.sign('TOMBAUGH / DEPARTURES',0,11,29,29,2.2);this.pool(0,.045,25,7,'#ffcf95',board);
    [['07:40  MARS / ARES PORT','SUSPENDED'],['09:15  EUROPA','SUSPENDED'],['11:00  EARTH / LUNA RELAY','SUSPENDED'],['12:30  MARS / ARES PORT','SUSPENDED']].forEach(([a,b],i)=>{this.sign(a+'   '+b,0,8.9-i*.95,29.05,22,.8,i===3?'#ffd9a0':'#ff8a6a',0,false,board);});
    this.sign('ALL DEPARTURES SUSPENDED',0,10,-34,29,2,'#ffb08a');this.sign('12:16',0,6.6,-33,7,1.3,'#ffe0ba',0,true);
    for(const side of [-1,1]){this.arch(side*21,0,-47,12,8,'cream');this.sign(side<0?'01 / EARTH':'02 / MARS',side*21,7,-46,12,1);const sh=this.box(side*21,2.6,-47.4,10.6,5.2,.3,'metal',true,{hp:6});this.attached(sh,side*21,5.4,-47.2,10.6,.12,.12,'red');this.sign('GATE CLOSED',side*21,2.4,-47.2,6,.7,'#ff6a5a',0,false,sh);this.pool(side*21,.045,-45,6,'#ff5a46',sh);}
    // the grounded ships, outside the west glass: long hulls on their pads, beacons red, the pads' floods white
    for(const [z,yaw] of [[18,.15],[-24,-.1]]){
      this.cyl(-56,5,z,5,38,'metal',false,{rx:Math.PI/2,ry:yaw});this.box(-56,5,z,26,.6,9,'dark',false,{ry:yaw});this.box(-56,9.6,z+8,3,2.4,6,'dark',false,{ry:yaw});
      for(const dx of [-13,13])this.box(-56+dx,5.6,z,.3,.3,.3,'red',false);this.box(-56,10.9,z+10,2.2,.12,.12,'white',false);
      for(const dz of [-10,10])this.flood(-46.5,z+dz,12,'white',7);
    }
    this.core(-60,-200,1,false); // (indoors: the hall is lit by its own night power, the Heart only seen through the glass)
  },
  lineNight(G,L) {
    // "Long streets past barricades toward the AI hub": the Long Streets' bones (the town is one town), shut: the street lamps dead, the
    // checkpoints' floods white and their strobes red, the jersey barriers, the hub at the end of every street, the Heart off to the side.
    this.street(G,L,true,false);
    for(const z of [60,10,-40]){for(const side of [-1,1]){const f=this.flood(side*9.5,z+1.5,8,'white',8);this.attached(f,side*9.5,8.4,z+1.5,.2,.2,.2,'red');}for(const x of [-6,-2.6])this.box(x,.55,z-2,3.2,1.1,.6,'stone',true,{hp:6});this.box(7,.55,z-2,4,1.1,.6,'stone',true,{hp:6});}
    for(const z of [74,22,-28,-70]){const a=this.box(-17.4,6,z,.2,1.4,10.4,'metal',false);this.sign('REMAIN INDOORS',-17.25,6,z,10,1,'#ff8f6a',Math.PI/2,false,a);}
    const wall=this.box(17.4,7,-2,.2,1.5,22.4,'metal',false);this.sign('TOMBAUGH IS UNDER HEALTH QUARANTINE',17.25,7,-2,22,1.1,'#ffb38a',-Math.PI/2,false,wall);
    // the hub: the planet AI's regional tower, past the line, at the end of the street; a blue seam from foot to crown
    this.box(0,32,-150,22,64,22,'dark',false);this.box(0,32,-138.9,1.1,62,.1,'blue',false);for(let y=10;y<64;y+=9)this.box(0,y,-138.9,22,.2,.1,'dim',false);this.cyl(0,66,-150,13,1.4,'blue',false);
    this.sign('REGIONAL HUB',0,12,-138.6,18,2,'#9ae6ef');
    this.core(-75,-185,1.15);
  },
  // A plain block for the roof: walls in panels with their window bands, a roof of 2 m tiles at h (skip(x, z): a tile left out), what it hands back to stand on
  block(x,z,w,d,h,mat='stone',skip=null,lit='amber') {
    const nx=Math.round(w/2),nz=Math.round(d/2),walls=[],tiles=[];
    for(const side of [-1,1]){for(let i=0;i<nx;i++){const xx=x-w/2+(i+.5)*w/nx;walls.push(this.box(xx,h/2,z+side*d/2,w/nx-.02,h,.35,mat,true,{hp:4}));}for(let j=0;j<nz;j++){const zz=z-d/2+(j+.5)*d/nz;walls.push(this.box(x+side*w/2,h/2,zz,.35,h,d/nz-.02,mat,true,{hp:4}));}}
    for(let y=2.6;y<h-1;y+=4.2)for(const side of [-1,1]){if(lit)this.box(x,y,z+side*(d/2+.2),w*.7,.06,.04,(Math.round(y)%3)?lit:'dim',false,{supports:[walls[0]]});this.box(x+side*(w/2+.2),y,z,.04,.06,d*.7,'dim',false,{supports:[walls[0]]});}
    for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){const xx=x-w/2+(i+.5)*w/nx,zz=z-d/2+(j+.5)*d/nz;if(skip&&skip(xx,zz))continue;tiles.push(this.box(xx,h-.15,zz,w/nx-.02,.3,d/nz-.02,'stone',true,{supports:walls.filter(n=>Math.abs(n.x-xx)<w/2+1&&Math.abs(n.z-zz)<d/2+1).slice(0,4),minSupport:1,hp:3}));}
    return {walls,tiles};
  },
  roof(G,L) {this.roofNight(G,L);},
  roofNight(G,L) {
    // Chapter 3, Day 3 00:17, "The roof comes off": their home (the garage block, VEE + CLYDE / REPAIRS) with a corner of its covering torn
    // away, open joists over the warm room below; 2.5 m across, a step higher, Noor's courier depot and its landing pad; round them a ring of
    // lower roofs for the taken, the street under it all. Lit only by its own: the room through the hole, the depot's pad and mast, the street's
    // lamps far below, the Heart dark on the skyline (the town's picture cut at 21:30, for good). Warm and red only: the drones' cold bands and
    // white-hot tells are the only cold light here (HQ 2026-10-29). Spawns and the give-way panel: Roof (below); agreed with the story lane.
    const H=8,N=9.5;
    // the home: walls, the roof's 2 m tiles with the torn corner (x < -5, z < 6) left open, the weak panel the story breaks under Clyde
    const home=this.block(0,6,18,16,H,'stone',(x,z)=>(x<-5&&z<6)||(Math.abs(x-4)<.5&&Math.abs(z+1)<.5));
    Roof.panel=this.box(4,H-.15,-1,1.98,.3,1.98,'metal',true,{supports:home.walls.filter(n=>n.z<-1.5).slice(0,4),minSupport:1,hp:1,hold:true,reseam:true}); // (held: only Roof.giveWay breaks it, the story lane 2026-10-29)
    // its rim of broken joists, hidden until the panel goes: its sides on the break, its back (the edge Clyde hangs from) on Roof.seal(), after the haul
    const lip=(x,z,w,d)=>{const n=this.box(x,H+.3,z,w,.6,d,'metal',true,{hp:4,latent:true,supports:[home.tiles[0]]});n.alive=false;n.b.off=true;return n;};
    Roof.rim=[lip(2.9,-.95,.2,1.9),lip(5.1,-.95,.2,1.9),lip(4,.12,2.4,.2)];Roof.panel.reveal=Roof.rim.slice(0,2);
    for(const x of [-8.5,-5.5])this.box(x,H-.25,2,.18,.3,8,'metal',true,{hp:2,supports:home.walls.filter(n=>n.z<-1.5||n.x<-8.5).slice(0,3)}); // (the joists, open over the room: you can walk them)
    for(const [a,b] of [[[-5,H+.1,-1.5],[-6.4,H-1.6,-.4]],[[-5,H+.1,3.8],[-7.6,H-2.4,4.6]],[[-4.2,H+.05,1.2],[-2.6,H+.9,.3]],[[-6.2,H-.2,5.8],[-6.6,H+1.4,6.6]]])this.beam(a,b,.16,'metal',home.tiles[0]); // (snapped joists and the covering's ribs)
    for(const [x,z,w,d] of [[-3.6,1.2,1.6,1.1],[-2.4,3.4,1.1,.8],[-4.2,-.6,.9,1.3],[-1.5,1.6,.7,.6]])this.box(x,H+.08,z,w,.16,d,'stone',true,{hp:1,supports:[home.tiles[0]]}); // (the covering in pieces round where Vee lands)
    // the room below, warm through the hole: the bench, its lamp, the jar; a shared glow so the hole's edges and the joists catch it
    const bench=this.box(-6.5,.85,2,5,1.7,2,'metal');this.attached(bench,-6.5,1.75,2,5.3,.14,2.2,'cream');const bl=this.box(-6.5,3.1,2,.5,.08,.5,'amber',false,{supports:[bench]});
    this.glowAt(-6.5,3.4,2,6,'#ff9a50',bl);this.pool(-6.5,.04,2,7,'#e3a46a',bench);this.box(-4.4,.4,4.4,1.2,.8,1.2,'copper');this.cyl(-4.4,1.05,4.4,.22,.5,'glass');
    // a way back up: the stair from the room's floor through the torn corner (knocked in, you climb out; the story lane 2026-10-29)
    this.stairs(-7,6.5,2,11,H);
    // the shelving under the weak panel and its lamp: when the panel goes, the hole Clyde hangs in shows warm against the dark roof
    const shelf=this.box(4,1.6,.2,4,3.2,.8,'metal');const sl=this.box(4,3.3,.5,1.2,.07,.3,'amber',false,{supports:[shelf]});this.glowAt(4,4.6,-.6,7.5,'#ffa860',sl);this.pool(4,.04,-.6,4,'#d99a62',shelf);
    // on the home roof: the vent plant and its work lamp, the skylight lit from below
    // parapets a metre high round the home roof's open sides (the story lane, 2026-10-29: the taken can't climb, so they walked off the edge and
    // fought from the street): a player vaults them, an enemy's walk won't step them; the torn corner stays open, and the plank's landing (z 9 to 11)
    const par=(x,z,w,d)=>this.box(x,H+.5,z,w,1,d,'stone',true,{hp:3,supports:home.walls.filter(n=>Math.abs(n.x-x)<w/2+1&&Math.abs(n.z-z)<d/2+1).slice(0,3)});
    par(2,-1.85,14,.3);par(8.85,3.5,.3,11);par(8.85,12.5,.3,3);par(0,13.85,18,.3);par(-8.85,7.5,.3,3);par(-8.85,12.5,.3,3);
    const vent=this.box(5.5,H+.7,9,2.4,1.4,2.4,'metal',true,{supports:[home.tiles[0]]});const wl=this.box(5.5,H+1.55,7.7,.4,.12,.2,'amber',false,{supports:[vent]});this.glowAt(5.5,H+1.4,7.5,6,'#ff9f55',wl);
    const sky=this.box(-1,H+.02,10,1.9,.05,1.9,'amber',false,{supports:[home.tiles[0]]});this.glowAt(-1,H+.4,10,4,'#ffa860',sky);
    this.sign('VEE + CLYDE / REPAIRS',0,6.4,14.4,14,1.3,'#ffc779');
    // Noor's depot, a step up across the gap: parapets on three sides, the landing pad ringed in red-amber, the mast's red light
    const noor=this.block(0,-13.25,16,17.5,N,'stone',null,'rose');
    for(const [x,z,w,d] of [[0,-21.85,16,.3],[-7.85,-13.25,.3,17.5],[7.85,-13.25,.3,17.5],[0,-4.65,16,.3]])this.box(x,N+.5,z,w,1,d,'stone',true,{hp:3,supports:[noor.tiles[0]]}); // (all four sides, the gap's edge too)
    const pad=this.cyl(0,N+.06,-14,3.6,.12,'metal',true,{supports:[noor.tiles[0]]});for(let i=0;i<10;i++){const a=i*TAU/10,l=this.box(Math.cos(a)*3.4,N+.16,-14+Math.sin(a)*3.4,.26,.06,.26,i%2?'red':'amber',false,{supports:[pad]});if(!i)this.glowAt(0,N+.8,-14,5,'#ff6a4a',l);}
    const mast=this.box(6,N+3,-20,.18,6,.18,'metal',true,{supports:[noor.tiles[0]]});this.attached(mast,6,N+6.1,-20,.3,.3,.3,'red');
    for(const x of [-5,5])this.box(x,N+1.3,-4.65,.12,1.6,.12,'metal',true,{supports:[noor.tiles[0]]});this.sign('NOOR / SAME-NIGHT COURIER',0,N+1.75,-4.5,11,1,'#ff9a7a'); // (on posts over her parapet: seen over the home's)
    // the ring of lower roofs: west and east of the two, and behind Noor's, where the swarm comes in and the taken stand
    const west=this.block(-16,-5,8,50,5,'stone'),east=this.block(16,-5,8,50,6,'stone'),back=this.block(0,-31,24,10,6.5,'stone');
    for(const [x,z,h,p] of [[-16,12,5,west],[-16,-22,5,west],[16,6,6,east],[16,-24,6,east],[-7,-31,6.5,back]]){const l=this.box(x,h+.5,z,.14,1,.14,'metal',true,{supports:[p.tiles[0]]});this.attached(l,x,h+1.05,z,.5,.07,.3,'amber');this.glowAt(x,h+1,z,5,'#ff9850',l);}
    // the way up from the street: the fire escape onto the west roof, the stair to the home roof's height, the plank across
    // (each stair tops out 0.4 m over what it leads onto: a body steps down off it, never up, World.moveBody)
    this.stairs(-21.2,0,2,12,5.4);this.deck(-21.2,5,-7,2,2,'metal');this.stairs(-13.2,14,2,10,3.4,5);this.deck(-13.2,H,8,2,2,'metal');this.deck(-10.6,H,9,3.2,4,'metal'); // (a landing at each top)
    this.stairs(10.5,3.5,2,11,H+.5,0,1);this.deck(10.4,H+.12,10,2.4,2,'metal',home.walls.filter(n=>n.x>8.5).slice(0,2)); // (its landing a hair over the roof, so you walk off it across the wall top) and from the gap's mouth up the east alley to the home roof: knocked into the gap, back in the fight; the story lane, 2026-10-29)
    // the street far below: its lamps, amber; the skyline and stars are build()'s
    for(let z=-40;z<46;z+=17)for(const x of [-25,25])this.lamp(x,z,5.4,'amber');
    if(DEV_HOST)Heart.place(G,40,-300,'roof',false); // (the plant on the skyline over Noor's roof, dark: no emblem by now)
  },
};

// Chapter 3's roof (CS-029 with the story lane, CS-030; 2026-10-29): where the scene puts everyone, place-local metres with the height
// they stand at, and the floor that gives way under Clyde. Roof.giveWay() breaks the panel (its whole node, through TownStructure, so a
// co-op guest sees it go) and hands back the edge he hangs from: the hole's back edge, the roof's top, world metres.
const Roof = {
  panel: null,
  at: { vee: [-3, 8, 2], clyde: [2, 8, 4], noor: [0, 9.5, -14], pair: [[-3, 13.5, -14], [3, 13.5, -14]], swarm: [0, 11, -30],
    // the taken, on the lower roofs, spread so a wave never bunches (west 5 m, east 6 m, behind Noor's 6.5 m)
    // the taken on the home roof itself, inside its parapet at the far edges and corners, as if they'd climbed over (the fight's own)
    takenRoof: [[-8, 8, 13], [-3, 8, 13], [3, 8, 13], [8, 8, 13], [8, 8, 8.5], [8, 8, 3], [8, 8, -1], [-8, 8, 9], [0.5, 8, -1]],
    taken: [[-16, 5, 14], [-16, 5, 6], [-16, 5, -2], [-16, 5, -10], [-16, 5, -18], [16, 6, 14], [16, 6, 6], [16, 6, -2], [16, 6, -10], [16, 6, -18], [-8, 6.5, -31], [-2.5, 6.5, -31], [2.5, 6.5, -31], [8, 6.5, -31]] },
  edge: [[3, 8, 0], [5, 8, 0]],
  // the two roofs' walkable tops, inside their parapets (world metres; y the surface): for keeping a stand-in or the hang on them
  home: { x0: -8.7, x1: 8.7, z0: -1.7, z1: 13.7, y: 8 }, depot: { x0: -7.7, x1: 7.7, z0: -21.7, z1: -4.8, y: 9.5 },
  rim: [],
  // the host's call (a guest's townHit goes to the host, who breaks it for both); its rim's sides rise with the break on every peer
  giveWay() { const n = this.panel; if (n && n.alive) { n.hold = false; TownStructure.apply([n.id], 99, n.x, n.y, n.z); n.hold = true; } return this.edge; },
  // after the haul: the rim's back, along the edge he hung from, so no one is knocked in after (call it on every peer)
  seal() { if (this.rim[2]) TownStructure.show(this.rim[2]); },
};

// ─── The night look (CS-029, the visual pass, 2026-10-28) ─────────────────────
// AGENTS: "pitch black with tiny, very bright amber and flame highlights; always night; made for OLED". The town was lit flat: the
// room's hemisphere, moon and fire lights reached every wall and floor alike, so the garage and home came out pale and the yard a grey
// plaza (the story sheets, dev/refs/eye/2026-10-28_day2_*). Here the room's light goes down to a trace and the town's own practical
// sources carry the surfaces: the sixteen nearest lamps, signs and tubes (TownArt.lights), further and stronger; floors are wet and
// mirror those sources and a parry's flash; the fog falls to black. One layer every place shares, so a scene is lit by what is in it. Settings → Night
// look (a scale) and Wet ground (a scale); localhost only until HQ ships it (DEV_HOST). Town visibility (townLight) still scales all of it.
const TownLook = {
  k: -1, m: 1, room: null, flash: new THREE.Color(0),
  // how far the room's light is kept at full night: a trace for silhouettes, the rest is practical light
  ROOM: .16,
  // HQ, 2026-10-29 (FB-1097): the user set Town visibility to its maximum, so they want to see where they go, and the night left the
  // ground they run on black. The ink figure's law for the world: near-black surfaces, crisp lit edges. Every box's top edges (walkable
  // edges, ledges, stair noses, wall tops) a thin line in the place's own light, its corners fainter, a round side its silhouette, the ground's paving none; Town
  // visibility takes them from faint at 0 to clear at 2. In the box's own frame (unit geometry scaled per instance), about a pixel wide.
  // a box's sides that meet a neighbour at its top's height (floor tiles, deck tiles, wall panels in a row), as bits: 1 -x, 2 +x, 4 -z,
  // 8 +z. Their edges are seams, not where you can go, so no line. Built once a place (a broken neighbour keeps its seam unlit).
  hide(n) {
    if (n.shape !== 'box' || n.rx || n.ry || n.rz) return 0;
    const x0 = n.x - n.w / 2, x1 = n.x + n.w / 2, z0 = n.z - n.d / 2, z1 = n.z + n.d / 2, y1 = n.y + n.h / 2; let h = 0;
    TownStructure.near(n.x, n.z, Math.max(n.w, n.d) / 2 + 1, (m) => {
      if (m === n || !m.alive || m.shape !== 'box' || m.rx || m.ry || m.rz || Math.abs(m.y + m.h / 2 - y1) > .06) return;
      const a0 = m.x - m.w / 2, a1 = m.x + m.w / 2, c0 = m.z - m.d / 2, c1 = m.z + m.d / 2, inZ = c0 <= n.z && n.z <= c1, inX = a0 <= n.x && n.x <= a1;
      if (inZ && a1 >= x0 - .12 && a1 <= x0 + .05) h |= 1; if (inZ && a0 <= x1 + .12 && a0 >= x1 - .05) h |= 2;
      if (inX && c1 >= z0 - .12 && c1 <= z0 + .05) h |= 4; if (inX && c0 <= z1 + .12 && c0 >= z1 - .05) h |= 8;
    });
    return h;
  },
  EDGE: `float townEdgeLine(float d){float fw=fwidth(d); return 1.-smoothstep(.012+fw*.6,.012+fw*1.6,d);}`,
  get night() { return DEV_HOST ? clamp(Settings.get('townNight') ?? 1, 0, 1) : 0; },
  glsl: `float nk=townNight; vec3 localLight=vec3(0.),wetLight=vec3(0.);
vec3 tN=normalize(cross(dFdx(townP),dFdy(townP))); vec3 tV=normalize(cameraPosition-townP); if(dot(tN,tV)<0.)tN=-tN;
float tUp=smoothstep(.8,.97,tN.y)*townWet*nk; vec3 tR=reflect(-tV,vec3(0.,1.,0.));
vec2 pq=townP.xz*.21; vec2 pi=floor(pq),pf=fract(pq); pf=pf*pf*(3.-2.*pf);
float h00=fract(sin(dot(pi,vec2(127.1,311.7)))*43758.5),h10=fract(sin(dot(pi+vec2(1.,0.),vec2(127.1,311.7)))*43758.5),h01=fract(sin(dot(pi+vec2(0.,1.),vec2(127.1,311.7)))*43758.5),h11=fract(sin(dot(pi+vec2(1.,1.),vec2(127.1,311.7)))*43758.5);
float puddle=smoothstep(.35,.7,mix(mix(h00,h10,pf.x),mix(h01,h11,pf.x),pf.y));
float fall=mix(2.,3.2,nk);
for(int i=0;i<16;i++){vec3 D=townSources[i].xyz-townP; float dl=length(D), r=max(1.,townSources[i].w); float a=max(0.,1.-dl/r); localLight+=townColors[i]*pow(a,fall);
  if(tUp>0.){float m=max(0.,dot(tR,D/max(dl,.01))); wetLight+=townColors[i]*(pow(m,mix(60.,220.,puddle))*mix(.25,1.,puddle))*clamp(r/dl-.6,0.,1.);}}
float amb=mix(.72,.09,nk), gain=mix(2.2,1.7,nk);
vec3 FD=townFlashP-townP; float fd=max(length(FD),.05), fatt=pow(clamp(1.-pow(fd/12.,4.),0.,1.),2.)/max(fd*fd,.01); vec3 fL=FD/fd;
vec3 flashLight=townFlashC*fatt*max(dot(tN,fL),0.)*RECIPROCAL_PI*(.72-amb);
wetLight+=townFlashC*fatt*pow(max(dot(tR,fL),0.),mix(30.,120.,puddle))*.35;
diffuseColor.rgb*=1.-tUp*puddle*.35;
outgoingLight=(outgoingLight*amb+diffuseColor.rgb*(localLight*gain+flashLight)+wetLight*tUp*.8)*townLit*townLight;
if(townEdge>0.){vec3 eA=abs(townLN); float al=step(.99,max(eA.x,max(eA.y,eA.z))), side=1.-step(.5,eA.y); vec3 eD=(.5-abs(townL))*townS;
  float ex=1.-(townL.x<0.?townH.x:townH.y), ez=1.-(townL.z<0.?townH.z:townH.w); // (a side with a neighbour at the same height: a seam, not an edge)
  float lx=al*step(eA.x,.5)*townEdgeLine(eD.x)*ex, lz=al*step(eA.z,.5)*townEdgeLine(eD.z)*ez, ly=side*townEdgeLine(eD.y)*(eA.x>.5?ex:eA.z>.5?ez:1.);
  float rim=townL.y>0.?1.:.25, top=eA.y>.5?(townL.y>0.?1.:.25):.45;
  float nv=abs(dot(normalize(normal),normalize(vViewPosition))), fn=fwidth(nv); float curve=(1.-al)*(1.-smoothstep(fn*1.2,fn*2.6+.004,nv))*.8; // (a pod's round side has no edge: its silhouette instead)
  float e=max(max(max(lx,lz)*top,ly*rim),curve)*smoothstep(.03,.12,townP.y)*smoothstep(70.,25.,length(cameraPosition-townP));
  vec3 eC=min(localLight*gain*1.4+vec3(.035,.05,.075)*(1.+townLight),vec3(1.4));
  outgoingLight+=eC*e*townEdge*mix(.2,1.,clamp(townLight*.5,0.,1.))*townLit;}`,
  tick() {
    const k = this.night; TownArt.night.value = k; TownArt.wet.value = clamp(Settings.get('townWet') ?? 1, 0, 1.5); TownArt.edge.value = k * clamp(Settings.get('townEdges') ?? 1, 0, 1.5);
    if (k === this.k) return; this.k = k;
    // the fog: the town's deep blue at k 0, near black (a hint of blue for depth) at full night, a little thicker so distance falls into it
    World.fogBaseTarget.setRGB(lerp(.016, .004, k), lerp(.022, .006, k), lerp(.036, .011, k)); World.fogDensityTarget = lerp(.0018, .0042, k);
  },
  // the room's lights (render.js: the hemisphere, the moon and the fire) down in the town at night, back elsewhere; through Lit's bases,
  // so a parry's blackout and the club's own night (club.js night(), which scales the same bases) still multiply on top
  frame() {
    if (!this.room) this.room = Lit.items.filter((it) => it.o && it.o.isLight && typeof it.base === 'number' && (it.o.parent === R.scene || it.o.parent === R.world));
    const k = TownStructure.active ? this.night : 0, m = 1 - (1 - this.ROOM) * k; // (every frame while on: Lit.apply rewrites them on a blackout)
    if (m === 1 && this.m === 1) return; this.m = m; for (const it of this.room) it.o.intensity = it.base * Lit.k * m;
    // the parry's own light (render.js's flash point light, fi × 10 over 12 m): the night layer keeps the room's light to a trace, so the
    // town shader adds the flash back at its old weight itself, and mirrors it in the wet floor (the welding light on the street)
    this.flash.copy(LightRig.flashColor).multiplyScalar(LightRig.flashI * 10 * k);
  },
};
{ const r0 = R.render; R.render = function () { TownLook.frame(); return r0.apply(this, arguments); }; }
