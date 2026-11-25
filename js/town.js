// Tombaugh's physical kit. A visible panel and its collision are one object.
// The user, 2026-10-02: "DESTRUCTIBLE, REACTIVE, FUN ENVOIRNMENT!"
'use strict';

// The places built from their plans (js/plans/: Chapel Square and the Long Streets, 2026-11-22) stand behind a switch until the user has
// played them: the WebGPU build (the default) or ?places=1. On ?gl=1, the old ones
const PLANNED_PLACES = typeof location !== 'undefined' && !/[?&]places=0/.test(location.search) && (!!(typeof window !== 'undefined' && window.CS_GPU) || /[?&]places=1/.test(location.search)); // (they follow the renderer: WebGPU, the default since 2026-11-23, has them; ?gl=1 the old ones; ?places=1 / ?places=0 force either)
const TownStructure = {
  nodes: [], grid: new Map(), pending: [], dirty: new Set(), stamp: 0, fxAt: -1, fxLeft: 0, soundAt: {}, fallBudget: 0,
  get active() { return World.layout && (World.layout.kind === 'campaign' || !!World.layout.planned); }, // (a planned place too, the Riggers' Yard: its pieces break, 2026-11-23, the user: "none of our envoirnment destruction work works with it anymore")
  clear() { this.nodes = []; this.grid.clear(); this.pending = []; this.dirty.clear(); this.stamp = 0; this.fxAt=-1; this.soundAt={}; this.fractured = []; },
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
    for (const n of this.fractured || []) { const D=n.b.dest; if(D&&D.cells){for(const c of D.cells){const i=World.boxes.indexOf(c.box);if(i>=0)World.boxes.splice(i,1);} if(D.inst){D.inst.parent&&D.inst.parent.remove(D.inst);D.inst.dispose();D.inst.geometry.dispose();}} delete n.b.dest; }
    this.fractured=[];
    for (const n of this.nodes) { n.strain=0; n.alive=!n.latent; n.hp=n.maxHp; n.b.off=!!n.latent; if(n.solid && !World.boxes.includes(n.b)) World.boxes.push(n.b); if(n.ramp&&!World.ramps.includes(n.ramp))World.ramps.push(n.ramp); this.draw(n); }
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
  // r: the blow's reach (its strength falls off across it); at(n): where the blow met that piece, when not at x,y,z (a line's nearest point)
  apply(ids, power, x,y,z, send=true, mark=0, r=1, at=null) {
    if (!this.active || !Settings.get('breakables') || !ids.length) return false;
    if(Net.guest_ && send) { Net.send('ev',{t:'townHit',place:Campaign.place,ids,power,x,y,z,mark,r}); return true; }
    const gone=[], hurt=[], carve=[]; this.fallBudget=10;
    for(const id of ids) { const n=this.nodes[id]; if(!n || !n.alive) continue;
      if(this.fracturable(n)) { const p=at?at(n):[x,y,z]; if(!this.fractureHit(n,power,p[0],p[1],p[2],r,gone,carve)) hurt.push([id,n.hp]); continue; } // (a wall: cracked, or broken open where it was hit)
      n.hp-=power; if(n.ground) n.hp=Math.max(.5,n.hp); if(n.hold) n.hp=Math.max(.5,n.hp); if(n.hp<=0) this.remove(n,x,y,z,gone); else hurt.push([id,n.hp]); } // (the ground holds: hurt, marked, never gone; so does a node a scene breaks itself, n.hold: the roof's weak panel)
    if(gone.length||carve.length) {
      this.flush(); World.index();
    }
    this.present(gone,hurt,x,y,z,mark,power);
    if(send && Net.host_) Net.send('ev',{t:'townBreak',place:Campaign.place,gone,hurt,carve,x,y,z,mark,power});
    return !!(gone.length||hurt.length||carve.length);
  },
  // ── walls that break as walls do (2026-11-23; the user: destruction "physics based and fun chaotic") ──
  // A wall, a block, a mast, a building's side: concrete or anything stone-like and big enough. A blow under its toughness cracks it (the
  // crack spreads with each one: its strain adds up); a blow over it, or a crack that has taken enough, breaks it open where it was hit: the
  // piece splits into blocks (Destruct.split: each its own collision), the blocks round the blow are blown out as rubble and gravel, whatever
  // nothing holds up comes down, and the blocks round the hole are left loosened. What it carried (a cap, a sign) falls with the blocks under
  // it. The ground never (a floor craters: Destruct.crater). Every blow reaches it the same way: hit, line, lance, cut, the shaped damage.
  fracturable(n) { return n.solid && n.shape==='box' && !n.rx && !n.ry && !n.rz && !n.ground && !n.hold && !n.latent && !n.seam && !!n.mesh && n.mat!=='pool' && this.material(n)==='stone' && Math.max(n.w,n.h,n.d)>=1.8 && n.w*n.h*n.d>=1.2; },
  toughness(n) { return 2.6+2.2*Math.min(2,n.w,n.d,n.h); }, // (a heavy slam, 3, cracks a metre of concrete; a level-3 blow, 5, or a big Counter, 8, breaks it)
  fractureHit(n,power,x,y,z,r,gone,carve) {
    const b=n.b, px=clamp(x,b.x0,b.x1), py=clamp(y,b.y0,b.y1), pz=clamp(z,b.z0,b.z1), d=Math.hypot(px-x,py-y,pz-z);
    const pl=power*(1-0.55*clamp01(d/Math.max(r,0.5))), T=this.toughness(n); n.strain=(n.strain||0)+pl;
    if(pl<T && !(n.strain>=T*1.6 && pl>=T*0.35)) return false;
    const rc=clamp(0.45+0.2*pl,0.7,3.2); carve.push([n.id,r3(px),r3(py),r3(pz),r3(rc),r3(pl)]); this.carve(n,px,py,pz,rc,pl,x,y,z,gone); return true;
  },
  carve(n,px,py,pz,rc,pl,x,y,z,gone) {
    if(!n.alive) return; const b=n.b;
    if(!b.dest) { const tint=n.mesh.instanceColor?new THREE.Color().fromBufferAttribute(n.mesh.instanceColor,n.slot):null;
      b.dest={meshes:[],mat:n.mesh.material,kind:'wall',matter:'stone',cell:0.75,span:1.2,tint,shadows:!!n.mesh.castShadow,town:n,hide:()=>{_bkM.makeScale(0,0,0);n.mesh.setMatrixAt(n.slot,_bkM);this.dirty.add(n.mesh);this.flush();}};
      (this.fractured||(this.fractured=[])).push(n); }
    netMute(1); try { Destruct.carve(b,px,py,pz,rc); } finally { netMute(-1); }
    const D=b.dest; if(!D.cells) return;
    // what it carried comes down with the blocks under it
    for(const ch of n.children) { if(!ch.alive||ch.hold) continue; const cb=ch.b, under=D.cells.filter(c=>c.box.y1>=b.y1-0.01&&c.box.x1>cb.x0&&c.box.x0<cb.x1&&c.box.z1>cb.z0&&c.box.z0<cb.z1); if(under.some(c=>!c.alive)) this.remove(ch,px,py,pz,gone,false,true); }
    if(!D.cells.some(c=>c.alive)) { this.remove(n,x,y,z,gone); return; }
    // the crack round the hole: on the face it was hit from, at the nearest block still standing there, spreading out from the broken edge
    const F=Destruct.marks.faceOf(b,x,y,z); if(F.n[1]) return; const plane=F.n[0]?F.p[0]:F.p[2];
    let best=null,bd=1e9; for(const c of D.cells){ if(!c.alive) continue; const k=c.box, face=F.n[0]?(F.n[0]>0?k.x1:k.x0):(F.n[2]>0?k.z1:k.z0); if(Math.abs(face-plane)>0.02) continue; const dd=Math.hypot(c.x-px,c.y-py,c.z-pz); if(dd<bd){bd=dd;best=c;} }
    if(best) Impact.wall(10*pl,'point',[F.n[0]?plane:clamp(px,best.box.x0,best.box.x1),clamp(py,best.box.y0,best.box.y1),F.n[2]?plane:clamp(pz,best.box.z0,best.box.z1)],F.n,null,{remote:true,dust:false,W:0.2,crack:clamp(1.5+pl*0.7,2,9)});
  },
  landSlab(p) {
    const scale=Settings.get('townDestructionFx')*Settings.get('motionFx');
    this.sound('town_collapse',p.x,p.z,.28);
    if(scale>0){FX.dust(p.x,p.y,p.z,Math.round(5*scale),{speed:4,size:[.25,.6],life:[.3,.7],color:'#aaa59a'});FX.chips(p.x,p.y,p.z,{n:Math.round(4*scale),speed:[3,7],size:[.07,.16]});}
    Cam.addTrauma(.07/(1+Math.hypot(p.x-Player.x,p.z-Player.z)*.05));
  },
  material(n) { return n.mat==='glass'||n.mat==='vglass'||n.mat==='ice'?'glass':['metal','copper','amber','blue','rose','white','dim'].includes(n.mat)?'metal':'stone'; },
  sound(name,x,z,gap=.075) {
    if(Time.real<(this.soundAt[name]??-1))return;
    this.soundAt[name]=Time.real+gap; Sound.say(name,{pan:panOf(x,z)});
  },
  present(gone,hurt,x,y,z,mark=0,power=1) {
    // Reliable structural events carry the presentation too. Keep these local: no duplicate FX/SFX packets.
    netMute(1);try {
      const near6=hurt.length>6?hurt.map(([id])=>this.nodes[id]).filter(Boolean).map(n=>[n.id,Math.hypot(clamp(x,n.b.x0,n.b.x1)-x,clamp(y,n.b.y0,n.b.y1)-y,clamp(z,n.b.z0,n.b.z1)-z)]).sort((a,b)=>a[1]-b[1]).slice(0,6):hurt; // (the six nearest the blow: each mark looks for its face, and a slam hurts dozens)
      for(const [id] of near6){const n=this.nodes[id];if(n)Destruct.marks.surface(n,x,y,z,mark!==1&&power>=1.5&&this.fracturable(n)?2:mark,power);}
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
    if(n.mat!=='pool' && gone.length<85 && !(n.b.dest&&n.b.dest.cells)) {
      const col=TownArt.colors[n.mat] || '#71808c', dx=n.x-x,dz=n.z-z,L=Math.hypot(dx,dz)||1;
      const count=n.solid?(this.material(n)==='glass'?5:4):1;
      const mm=this.material(n);
      for(let i=0;i<count;i++) Breakables.spawnChunk(n.x+rand(-.3,.3)*n.w,n.y+rand(-.3,.3)*n.h,n.z+rand(-.3,.3)*n.d,dx/L*rand(2,7),falling?rand(-2,0):rand(2,6),dz/L*rand(2,7),Math.min(1.4,n.w*rand(.25,.45)),Math.min(.65,n.h*rand(.3,.5)),Math.min(1.4,n.d*rand(.25,.45)),col,false,0,mm);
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
    return this.apply(ids,Math.max(.3,power),x,y,z,send,0,r);
  },
  line(x1,z1,x2,z2,y,r,power,send=true) {
    const ids=[], dx=x2-x1,dz=z2-z1,L=dx*dx+dz*dz;
    this.near((x1+x2)/2,(z1+z2)/2,Math.sqrt(L)/2+r+4,n=>{
      const u=L?clamp01(((n.x-x1)*dx+(n.z-z1)*dz)/L):0, x=x1+dx*u,z=z1+dz*u,b=n.b;
      if(Math.hypot(Math.max(b.x0-x,0,x-b.x1),Math.max(b.y0-y,0,y-b.y1),Math.max(b.z0-z,0,z-b.z1))<=r) ids.push(n.id);
    });
    return this.apply(ids,power,(x1+x2)/2,y,(z1+z2)/2,send,0,r,n=>{const u=L?clamp01(((n.x-x1)*dx+(n.z-z1)*dz)/L):0;return [x1+dx*u,y,z1+dz*u];});
  },
  lance(x,y,z,ex,ey,ez,r,power) {
    const dx=ex-x,dy=ey-y,dz=ez-z,L=dx*dx+dy*dy+dz*dz,ids=[];
    this.near((x+ex)/2,(z+ez)/2,Math.hypot(dx,dz)/2+r+4,n=>{const u=L?clamp01(((n.x-x)*dx+(n.y-y)*dy+(n.z-z)*dz)/L):0,b=n.b,px=x+dx*u,py=y+dy*u,pz=z+dz*u;
      if(Math.hypot(Math.max(b.x0-px,0,px-b.x1),Math.max(b.y0-py,0,py-b.y1),Math.max(b.z0-pz,0,pz-b.z1))<=r)ids.push(n.id);
    });return this.apply(ids,power,x,y,z,true,0,r,n=>{const u=L?clamp01(((n.x-x)*dx+(n.y-y)*dy+(n.z-z)*dz)/L):0;return [x+dx*u,y+dy*u,z+dz*u];});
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
    this.apply(ids,Math.max(.7,power),P.x,P.y+1,P.z,true,1,range);
  },
  body(P,dt) {
    if(!this.active || Time.game<(P.townImpactAt||0))return;
    const sp=Math.hypot(P.vx,P.vz);if(sp<17 || P.state==='wallrun')return;
    const x=P.x+P.vx*(dt+.035),z=P.z+P.vz*(dt+.035),ids=[];
    this.near(x,z,1,n=>{if(n.solid && n.mat==='glass' && Math.abs(n.w<n.d?P.vx:P.vz)>10 && n.b.y1>P.y+.3 && n.b.y0<P.y+1.5 && x>n.b.x0-.5 && x<n.b.x1+.5 && z>n.b.z0-.5 && z<n.b.z1+.5)ids.push(n.id);});
    if(ids.length){P.townImpactAt=Time.game+.12;this.apply(ids,3,x,P.y+1,z);}
  },
  tick(dt) {
    if(!this.active){if(World.arenaNight){TownArt.light.value=Settings.get('townLight');TownLook.tick();this.lightT=(this.lightT||0)-dt;if(this.lightT<=0){this.lightT=.2;TownArt.lightFrame();}}return;} // (the arcade's night rooftop: the look's uniforms and its lanterns' light, no town to break)
    TownArt.light.value=Settings.get('townLight');
    TownArt.palette.pool.opacity=Settings.get('townGlow');TownLook.tick();if(typeof Heart!=='undefined')Heart.frame(dt);TownFolk.tick(dt);if(typeof Crowd!=='undefined')Crowd.tick(dt);for(const b of TownArt.blinkers)b.visible=Time.real%1.6<.22; // (a beacon's blink)
   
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
    if(m.t==='townHit' && Net.host_ && Array.isArray(m.ids) && Number.isFinite(m.power)) this.apply(m.ids.slice(0,8000),clamp(m.power,.1,30),m.x,m.y,m.z,true,m.mark===1?1:0,clamp(+m.r||1,.1,40));
    if(m.t==='townBreak' && Net.guest_) { const gone=[]; for(const c of Array.isArray(m.carve)?m.carve.slice(0,64):[]) { const n=this.nodes[c[0]]; if(n&&c.length===6&&c.every(Number.isFinite)) this.carve(n,c[1],c[2],c[3],c[4],c[5],m.x,m.y,m.z,gone); }for(const id of m.gone||[]) {const n=this.nodes[id];if(n)this.remove(n,m.x,m.y,m.z,gone,true);} for(const [id,hp] of m.hurt||[]) if(this.nodes[id])this.nodes[id].hp=hp;this.flush();World.index();this.present(gone,m.hurt||[],m.x,m.y,m.z,m.mark||0,m.power||1); }
    if(m.t==='townSnapshot' && Net.guest_) { for(const [id,hp] of m.state||[]) {const n=this.nodes[id];if(!n)continue;if(hp<=0){n.alive=false;n.b.off=true;this.draw(n);if(n.ramp){const i=World.ramps.indexOf(n.ramp);if(i>=0)World.ramps.splice(i,1);}}n.hp=hp;}this.flush();World.index(); }
  },
  snapshot() { return this.nodes.filter(n=>n.hp!==n.maxHp).map(n=>[n.id,n.hp]); },
};

const TownArt = {
  mats:[], textures:[], clocks:[], blinkers:[], batches:null, light:{value:1.2}, night:{value:0}, wet:{value:0}, edge:{value:0}, lights:[],
  colors:{leaf:'#3c5e40',vglass:'#4d7488',stone:'#7f898b',metal:'#485f70',pave:'#566473',copper:'#a46e48',cream:'#b3ae97',dark:'#273442',glass:'#427b89',ice:'#70afbb',amber:'#ffb65c',dim:'#c8884a',blue:'#7adae6',rose:'#f18b9a',white:'#ffe8c4',red:'#ff4434',pane:'#6f9aa6',pool:'#b48a6b',lumen:'#1d2630',screen:'#0c0f14'},
  clear() {
    const owned=new Set(this.mats);
    if(World.G)World.G.traverse(o=>{if(o.isInstancedMesh && owned.has(o.material))o.dispose();});
    Lit.items=Lit.items.filter(it=>!owned.has(it.o));
    for(const t of this.textures)t.dispose(); // (the materials aren't disposed, CS-139, 2026-10-13: that deleted their compiled shaders, so every district
    // recompiled them on each visit, and the launch's shader burn couldn't keep them; three.js shares a program by key, so this keeps ~13, not one a visit)
    this.mats=[];this.textures=[];this.clocks=[];this.lights=[];this.blinkers=[];this.minute=-1;TownHaze.clear();TownFolk.clear();TownStructure.clear();if(typeof Crowd!=='undefined')Crowd.clear(); // (a place's crowd, js/crowd.js)
  },
  material(key) {
    const glow=['amber','dim','blue','rose','white','red'].includes(key), m=glow?Lit.track(new THREE.MeshBasicMaterial({color:new THREE.Color(this.colors[key]).multiplyScalar(key==='dim'?1:2.4)}),'color'):window.WGPU&&WGPU.TownMaterial?new WGPU.TownMaterial(this.colors[key],this):new THREE.MeshLambertMaterial({color:this.colors[key]}); // (on WebGPU the look below written natively: js/webgpu/townlook.js)
    // Directional face shading and fine material joints survive at gameplay distance. No screen grain.
    if(!glow&&!m.isTownLook) {m.onBeforeCompile=s=>{s.uniforms.townLit=Lit.u;s.uniforms.townLight=this.light;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 townP;').replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvec4 tp=vec4(transformed,1.);\n#ifdef USE_INSTANCING\ntp=instanceMatrix*tp;\n#endif\ntownP=(modelMatrix*tp).xyz;');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 townP; uniform float townLit; uniform float townLight;').replace('#include <color_fragment>',`#include <color_fragment>\nfloat joint=smoothstep(.97,.996,fract(townP.y*.5)); diffuseColor.rgb*=1.-joint*.12;`).replace('#include <opaque_fragment>','outgoingLight *= townLit * townLight;\n#include <opaque_fragment>');};m.customProgramCacheKey=()=> 'tombaugh-readable';}
    if(!glow&&!m.isTownLook){const compile=m.onBeforeCompile;m.onBeforeCompile=s=>{compile(s);s.uniforms.townSources={value:this.sources};s.uniforms.townColors={value:this.sourceColors};s.uniforms.townNight=this.night;s.uniforms.townWet=this.wet;s.uniforms.townFlashP={value:LightRig.flashPos};s.uniforms.townFlashC={value:TownLook.flash};s.uniforms.townEdge=this.edge;s.uniforms.townFloorC={value:TownLook.floorC};s.uniforms.townWallC={value:TownLook.wallC};s.uniforms.townGP={value:TownLook.gP};s.uniforms.townGQ={value:TownLook.gQ};s.uniforms.townGA={value:TownLook.gA};s.uniforms.townGB={value:TownLook.gB};s.uniforms.townFloorK=TownLook.floorK;s.uniforms.townArt=TownLook.art;s.uniforms.townFeet={value:TownLook.feet};s.uniforms.townShadeTex=TownShade.u.tex;s.uniforms.townShadeM=TownShade.u.M;s.uniforms.townShadeI=TownShade.u.i;s.vertexShader=s.vertexShader.replace('varying vec3 townP;','varying vec3 townP; varying vec3 townL; varying vec3 townLN; varying vec3 townS; varying vec4 townH; varying float townFl; attribute float townHide;').replace('townP=(modelMatrix*tp).xyz;','townP=(modelMatrix*tp).xyz; townL=transformed; townLN=objectNormal; townS=vec3(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz),length(modelMatrix[2].xyz)); townH=vec4(mod(townHide,2.),mod(floor(townHide*.5),2.),mod(floor(townHide*.25),2.),mod(floor(townHide*.125),2.)); townFl=step(15.5,townHide);\n#ifdef USE_INSTANCING\ntownS*=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));\n#endif');s.fragmentShader=s.fragmentShader.replace('uniform float townLight;','uniform float townLight; uniform vec4 townSources[32]; uniform vec3 townColors[32]; uniform sampler2D townShadeTex; uniform mat4 townShadeM; uniform int townShadeI; uniform float townNight; uniform float townWet; uniform vec3 townFlashP; uniform vec3 townFlashC; uniform float townEdge; uniform vec3 townFloorC; uniform vec3 townWallC; uniform vec4 townGP; uniform vec4 townGQ; uniform vec3 townGA; uniform vec3 townGB; uniform float townFloorK; uniform float townArt; uniform vec4 townFeet[8]; varying vec3 townL; varying vec3 townLN; varying vec3 townS; varying vec4 townH; varying float townFl;\n'+TownLook.EDGE).replace('outgoingLight *= townLit * townLight;',TownLook.glsl);};}
    if(key==='vglass'){m.transparent=true;m.opacity=.16;m.depthWrite=false;} // (the domes' and vaults' glazing: you see the sky through it)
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
    const n=TownStructure.add([x,y,z,w,h,.08],key,'plane',true,{ry:yaw,supports,hp:1});TownHaze.glow(x,y,z,w,h,yaw,color,n);
    const paint=line=>{g.clearRect(0,0,1024,160);g.fillStyle='#111922';g.fillRect(0,0,1024,160);g.fillStyle=color;g.fillRect(0,148,1024,4);g.textAlign='center';g.textBaseline='middle';g.font='600 88px sans-serif';g.fillText(line,512,77,980);t.needsUpdate=true;};paint(text);if(clock)this.clocks.push(paint);n.sign={c,t,clock:!!clock};return n;
  },
  // The signs on sheets (HQ, 2026-11-04: the Long Streets' 131 signs were 131 draw calls, more than half the street's): every sign but a
  // clock painted into a 4096 px sheet of 1024 x 160 cells, 100 to a sheet, one draw a sheet (with fog and without: the club's mast); the
  // cell read through the instance's rect, its back face flipped inside the cell as before. A clock keeps its own canvas, repainted each minute
  // (a generator inside the build: a sheet's 100 signs were one 9-19 ms step, docs/SEAMLESS.md stage 1b)
  signAtlas() {for(const _ of this.signAtlasSteps());},
  *signAtlasSteps() {
    const sets={};for(const n of TownStructure.nodes){if(!n.sign||n.sign.clock)continue;const f=this.palette[n.mat].fog!==false?'f':'n';(sets[f]||(sets[f]=[])).push(n);}
    for(const [f,list] of Object.entries(sets))for(let a=0;a*100<list.length;a++){
      const part=list.slice(a*100,a*100+100),c=document.createElement('canvas');c.width=4096;c.height=Math.ceil(part.length/4)*160;const g=c.getContext('2d'),t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;this.textures.push(t);
      const mat=Lit.track(new THREE.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,side:THREE.DoubleSide,forceSinglePass:true,fog:f==='f'}),'color');this.mats.push(mat);
      mat.onBeforeCompile=sh=>{sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 signRect;\nvarying vec4 vSignRect;').replace('#include <uv_vertex>','#include <uv_vertex>\nvSignRect=signRect;');
        sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec4 vSignRect;').replace('#include <map_fragment>',THREE.ShaderChunk.map_fragment.replace('texture2D( map, vMapUv )','texture2D( map, vSignRect.xy + ( gl_FrontFacing ? vMapUv : vec2( 1.0 - vMapUv.x, vMapUv.y ) ) * vSignRect.zw )'));};
      mat.customProgramCacheKey=()=>'townSignSheet';const key='signSheet'+f+a;this.palette[key]=mat;
      for(let i=0;i<part.length;i++){if(i&&i%25===0)yield;const n=part[i],x=(i%4)*1024,y=Math.floor(i/4)*160;g.drawImage(n.sign.c,x,y);n.signRect=[x/4096,1-(y+160)/c.height,.25,160/c.height];n.batch=key;n.sign.t.dispose();}
      yield;
    }
  },
  pool(x,y,z,r,color,parent=null,reach=r*1.8) {const n=TownStructure.add([x,y,z,r*2,r*2,1],'pool','plane',false,{rx:-Math.PI/2,supports:parent?[parent]:[],tint:color,hp:1});this.lights.push({x,y:y+2,z,r:reach,color,parent:n});return n;}, // (reach: how far its light goes, when a wall should stop it)
  // (its light reaches 6 m, not 9: from both sides of a 22 m street they met in the middle and washed the floor tan; pools, dark between them:
  // HQ 2026-10-30, the Lower Ring's fight room)
  lamp(x,z,y=5,color='amber') {
    const p=this.box(x,y/2,z,.18,y,.18,'metal',true,{hp:2});this.attached(p,x+.7,y,z,1.7,.16,.55,'metal');this.attached(p,x+.7,y-.1,z,1.3,.06,.4,color);this.pool(x+.7,.045,z,5,this.colors[color],p,6);TownHaze.cone(x+.7,y-.15,z,y-.15,3.2,this.colors[color],p,this.lights[this.lights.length-1]);return p;
  },
  // A lamp on a bracket off a wall's top at x (sd: the side the wall stands on): a narrow beam grazing the face, a small pool at its foot, so the
  // wall is marked and stays black (HQ 2026-11-02, the fronts to run)
  wallLamp(x,z,sd,color='amber') {
    const arm=this.box(x-sd*.3,5.05,z,.6,.1,.1,'metal',true,{hp:2});this.attached(arm,x-sd*.45,4.96,z,.3,.05,.28,color);
    this.glowAt(x-sd*.5,4.3,z,3,this.colors[color],arm);this.pool(x-sd*.45,.045,z,1.2,this.colors[color],arm,2.2);TownHaze.cone(x-sd*.45,4.9,z,4.85,.75,this.colors[color],arm,this.lights[this.lights.length-1]);return arm;
  },
  arch(x,y,z,w,h,mat='copper',parent=null) {
    const feet=[];for(const side of [-1,1])feet.push(this.box(x+side*w/2,y+h*.33,z,.45,h*.66,.5,mat,true,{supports:parent?[parent]:[]}));
    for(let i=0;i<12;i++){const a=i*Math.PI/12,b=(i+1)*Math.PI/12;this.beam([x+Math.cos(a)*w/2,y+h*.66+Math.sin(a)*h*.34,z],[x+Math.cos(b)*w/2,y+h*.66+Math.sin(b)*h*.34,z],.4,mat,feet[i<6?1:0]);}
  },
  stairs(x,z,w,len,h,base=0,up=-1,mat='metal') {
    const steps=Math.ceil(h/.3), d=len/steps;let last=null;
    for(let i=0;i<steps;i++){const height=(i+1)*h/steps,zz=z+up*((i+.5)*d-len/2),ramp={x0:x-w/2,x1:x+w/2,z0:zz-d/2-.005,z1:zz+d/2+.005,base,lo:base+i*h/steps,hi:base+height,up:up<0?'-z':'+z',top:base+h};World.ramps.push(ramp);last=this.box(x,base+height/2,zz,w,height,d+.02,mat,false,{hp:3,ramp});}
    this.beam([x-w/2,base+1,z-up*len/2],[x-w/2,base+h+1,z+up*len/2],.08,'copper');return last; // (a handrail, not a light: in 'amber' it was a 12.6 m glowing tube, the brightest thing in Chapel Square, HQ's reset 2026-11-07)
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
  tower(x,z,w,d,h,name='',style='stone',lit=true,ruin=0) {
    // (ruin: the share of its glass and wall panels long gone, the same each build: the old strip's dead hotels, CS-029)
    let seed=0;const gone=(k)=>{if(!ruin)return false;const v=Math.sin(++seed*12.9898+x*78.233+z*37.719)*43758.5453;return v-Math.floor(v)<ruin*k;};
    const levels=Math.max(1,Math.round(h/4.2)), H=4.2;let below=[];const all=[];
    for(let k=0;k<levels;k++) {
      const base=k*H, pillars=[];
      for(const sx of [-1,1])for(const sz of [-1,1])pillars.push(this.box(x+sx*(w/2-.3),base+H/2,z+sz*(d/2-.3),.55,H,.55,'copper',true,{supports:below.length?[below.reduce((a,b)=>Math.hypot(a.x-x-sx*w/2,a.z-z-sz*d/2)<Math.hypot(b.x-x-sx*w/2,b.z-z-sz*d/2)?a:b)]:[],hp:5}));
      const top=this.deck(x,base+H,z,w+.4,d+.4,'metal',pillars);all.push(...top);
      // Hollow rooms, open lower storefronts, breakable infill and bright inset glazing.
      for(const side of [-1,1])for(let xx=-w/2+1.5;xx<w/2;xx+=3) {
        if(k===0 && Math.abs(xx)<3)continue;
        const n=this.box(x+xx,base+.55,z+side*d/2,2.95,1.1,.3,style,true,{supports:below.length?[below[Math.min(below.length-1,Math.floor((xx+w/2)/w*below.length))]]:[],hp:3});
        if(!gone(1))this.box(x+xx,base+2.3,z+side*d/2,2.35,2.4,.08,'glass',true,{supports:[n],hp:1});
        for(const edge of [-1,1])this.box(x+xx+edge*1.35,base+2.5,z+side*d/2,.25,2.8,.35,style,true,{supports:[n],hp:2});
        this.box(x+xx,base+3.75,z+side*d/2,2.95,.4,.35,style,true,{supports:[n]});
        if(lit)this.attached(n,x+xx,base+3.52,z+side*(d/2+.19),2.3,.055,.035,k%3===1?'blue':'amber');
      }
      for(const side of [-1,1])for(let zz=-d/2+1.5;zz<d/2;zz+=3) {if(k&&gone(.5))continue;const n=this.box(x+side*w/2,base+H/2,z+zz,.24,H-.35,2.95,style,true,{supports:below.length?[below[Math.min(below.length-1,Math.floor((zz+d/2)/d*below.length))]]:[],hp:3});if(lit)this.attached(n,x+side*(w/2+.16),base+3.4,z+zz,.05,.06,2.6,'dim');}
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
    // The plant at its map distance and the town's emblem over it (heart.js, CS-029, HQ 2026-10-29; in production since FB-1153)
    return Heart.place(this.G,x,z,this.L.id);
  },
  // The build runs as steps (docs/SEAMLESS.md stage 1, 2026-11-05: "it should all be one connected seemless experience"), so the Streamer
  // (js/streamer.js) can build the story's next place a slice a frame while you play here; build runs every step at once, as before. What a
  // build does in the live world (its people, light, clock and fog) is finish's, run once the place is the one you're in.
  build(G,L) {for(const _ of this.steps(G,L));this.finish(L);},
  *steps(G,L) {
    this.clear();this.G=G;this.L=L;this.palette={};for(const key of Object.keys(this.colors))if(!key.startsWith('sign'))this.palette[key]=this.material(key);
    this.sources=Array.from({length:32},()=>new THREE.Vector4(0,-100,0,1));this.sourceColors=Array.from({length:32},()=>new THREE.Color(0));
    // One shared pool texture gives signs and lamps a broad reflected wash, without dozens of dynamic lights.
    // (half floats, CS-029, 2026-10-28: an 8-bit alpha ramp added in linear light stepped several sRGB levels at a time in the dark, rings on every floor)
    const P=64,px=new Uint16Array(P*P*4);for(let y=0;y<P;y++)for(let x=0;x<P;x++){const r=Math.min(1,Math.hypot(x+.5-P/2,y+.5-P/2)/(P/2)),a=r<.4?.32-(.19*r/.4):.13*(1-(r-.4)/.6),i=(y*P+x)*4;px[i]=px[i+1]=px[i+2]=THREE.DataUtils.toHalfFloat(1);px[i+3]=THREE.DataUtils.toHalfFloat(a);}
    const t=new THREE.DataTexture(px,P,P,THREE.RGBAFormat,THREE.HalfFloatType);t.magFilter=t.minFilter=THREE.LinearFilter;t.needsUpdate=true;this.textures.push(t);this.palette.pool.map=t;this.palette.pool.transparent=true;this.palette.pool.depthWrite=false;this.palette.pool.blending=THREE.AdditiveBlending;
    const [w,d]=L.size;World.edge=false;World.floorY=-6;World.floorSolid=true;World.area={x0:-w/2+1,x1:w/2-1,z0:-d/2+1,z1:d/2-1};
    // Tiles are real paving over a recessed service bed. They are the place's ground: a blow marks, chips and cracks them but never opens
    // them (HQ, 2026-10-29: every Clyde run fell through the club's floor and stalled; "the ground a place stands on never breaks through").
    const nx=Math.ceil(w/4),nz=Math.ceil(d/4);
    for(let i=0;i<nx;i++){if(i%4===3)yield;for(let j=0;j<nz;j++) {
      const x=-w/2+(i+.5)*w/nx,z=-d/2+(j+.5)*d/nz,nearPool=L.id==='strip'&&Math.abs(x)<14&&[30,-32].some(pz=>Math.abs(z-pz)<14),sub=nearPool?3:1;
      for(let a=0;a<sub;a++)for(let b=0;b<sub;b++){
        const xx=x-w/nx/2+(a+.5)*w/nx/sub,zz=z-d/nz/2+(b+.5)*d/nz/sub;
        const ice=nearPool&&[30,-32].some(pz=>{const X=xx/8,Y=-(zz-pz)/8;return Math.pow(X*X+Y*Y-1,3)-X*X*Y*Y*Y<0;});
        this.box(xx,ice?-.09:-.3,zz,w/nx/sub-.02,ice?.18:.6,d/nz/sub-.02,ice?'ice':nearPool?'cream':Math.abs(x)<9?'pave':'stone',true,{hp:ice?1:5,ground:true});
      }
    }}
    const bed=new THREE.Mesh(new THREE.BoxGeometry(w,1,d),this.palette.dark);bed.position.y=-6.5;G.add(bed);
    if(!Plan.owns(L))for(let z=-d/2+6;z<d/2;z+=12)for(const x of [-9,9]) {this.box(x,.025,z,.07,.04,6,'dim',false);this.box(x,-2,z,1,1,2,'copper',true,{hp:2});}
    yield;
    // (the chapters to come's places, CS-029, HQ 2026-10-29: each its own builder in the night look, lit by its own practicals; localhost first)
    const own=this.NIGHT.includes(L.id),planned=Plan.owns(L); // (planned: a place whose plan is the whole of it, js/plan.js, gets none of the town's generic fill)
    // (a street lamp beside a front to run hangs on that front instead, grazing it: on its post 1.7 m off the wall its pool washed the whole
    // front flat and warm, the most light of any piece in the Long Streets; HQ 2026-11-02)
    const front=(x,z)=>L.id==='approach'&&this.MOVES.find(([fz,k,sd])=>k==='front'&&sd*x>0&&Math.abs(z-fz)<=12);
    if(!own&&!planned&&!['club','works','home','port'].includes(L.id))for(let z=-d/2+10;z<d/2;z+=23)for(const x of [-11,11]){const c=(Math.round(z)%2)?'amber':'blue',f=front(x,z);if(f)this.wallLamp(f[2]*13.25,clamp(z,f[0]-8.5,f[0]+8.5),f[2],c);else this.lamp(x,z,5.4,c);}
    {const r=this[own?L.id+'Night':L.id](G,L);if(r&&typeof r.next==='function')yield* r;} // (the NIGHT list's places: their own night builders)
    yield;
    if(!planned&&!['club','works','home','port'].includes(L.id))this.skyline(w,d);
    yield;
    // (the seams, docs/SEAMLESS.md, the first hour's card: a place joined to the next by a connector built into both, A's copy at its exit and
    // B's ending at its start; before furnish, which keeps the town's props off them)
    if(!(Plan.applies(L)&&Plan.applies(L).gate===false))this.exitGate(L);this.seamA=this.seamOut(L)?this.connector(L.seamOut,L.exit[0],L.exit[1],0,'a'):null;if(this.seamA){const [ox,oz]=this.seamA.out;this.box(ox,2,oz+.25,3.4,4,.3,'dark',true,{hp:99});}this.seamB=L.seamIn?this.connector(L.seamIn,...(L.seamAt||L.start),0,'b'):null;yield* this.furnishSteps(L);
    yield;
    // Foundations matter too. Removing the paving under a support can bring its structure down.
    for(const n of TownStructure.nodes)if((n.solid || n.ramp) && !(n.supports&&n.supports.length) && n.b.y0>=-.01 && n.b.y0<.6){
      const floor=(TownStructure.grid.get(Math.floor(n.x/8)+','+Math.floor(n.z/8))||[]).find(p=>p!==n && p.solid && Math.abs(p.b.y1)<.01 && n.x>=p.b.x0 && n.x<=p.b.x1 && n.z>=p.b.z0 && n.z<=p.b.z1);
      if(floor){n.supports=[floor];floor.children.push(n);}
    }
    // Every repeated structural panel shares its draw call, while retaining independent health and collision.
    const outline=new THREE.Shape();outline.moveTo(-.48,-.48);outline.lineTo(.48,-.48);outline.lineTo(.48,.48);outline.lineTo(-.48,.48);outline.closePath();const bevel=new THREE.ExtrudeGeometry(outline,{depth:.96,bevelEnabled:true,bevelSegments:1,steps:1,bevelSize:.02,bevelThickness:.02});bevel.translate(0,0,-.48);
    const geos={box:bevel,cyl:new THREE.CylinderGeometry(.5,.5,1,12),plane:new THREE.PlaneGeometry(1,1)};
    yield* this.signAtlasSteps();
    yield;
    const SB=yield* TownLook.seamSteps(TownStructure.nodes),groups=new Map();for(const n of TownStructure.nodes){const k=n.shape+':'+(n.batch||n.mat);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(n);}
    yield;
    for(const rows of groups.values()){const first=rows[0],geo=geos[first.shape].clone(),mesh=new THREE.InstancedMesh(geo,this.palette[first.batch||first.mat],rows.length);G.add(mesh);if(first.batch)geo.setAttribute('signRect',new THREE.InstancedBufferAttribute(Float32Array.from(rows.flatMap(n=>n.signRect)),4));geo.setAttribute('townHide',new THREE.InstancedBufferAttribute(Float32Array.from(rows,n=>TownLook.hide(n,SB)),1));rows.forEach((n,i)=>{n.mesh=mesh;n.slot=i;TownStructure.draw(n);if(n.tint)mesh.setColorAt(i,new THREE.Color(n.tint));else if(['pave','metal','stone','cream'].includes(n.mat))mesh.setColorAt(i,new THREE.Color().setScalar(.86+((n.id*17)%13)/70));});mesh.computeBoundingSphere();yield;}
    TownStructure.flush();TownHaze.build(G);
  },
  finish(L) {
    TownFolk.build();this.lightFrame();this.tick(L.clock);
    TownLook.k=-1;TownLook.tick();World.fogBase.copy(World.fogBaseTarget);World.fogDensity=World.fogDensityTarget;
    if(window.WGPU)WGPU.place(this,L); // ?gpu=1: the place's surfaces and light made physical (js/webgpu/light.js)
  },
  tick(seconds) {const m=Math.floor(seconds/60);if(m===this.minute)return;this.minute=m;for(const paint of this.clocks)paint(Campaign.clockText(seconds));},
  lightFrame() {
    this.hoursTick(); // (the hours inside a place: a group's lights alive or not before they're picked)
    // The nearest 32 fixtures light the surfaces (16 until HQ, 2026-10-30, FB-1168: desktop first, no pool popping in as you run); broken signs
    // and lamps lose their reflected light too.
    const px=typeof Player!=='undefined'?Player.x:0,pz=typeof Player!=='undefined'?Player.z:0;
    this.lights.sort((a,b)=>(a.parent.alive?Math.hypot(a.x-px,a.z-pz):1e9)-(b.parent.alive?Math.hypot(b.x-px,b.z-pz):1e9));
    for(let i=0;i<32;i++){const l=this.lights[i];if(l&&l.parent.alive){this.sources[i].set(l.x,l.y,l.z,l.r);this.sourceColors[i].set(l.color).multiplyScalar(Settings.get('townGlow'));}else{this.sources[i].set(0,-100,0,1);this.sourceColors[i].set(0);}}
  },
  skyline(w,d) {
    // The view continues beyond the playable district: distant service blocks, cable bridges and the Pluto night.
    const late=this.chapelLate();for(let i=0;i<22;i++){const side=i%2?1:-1,x=side*(w/2+13+(i%3)*9),z=d/2-12-Math.floor(i/2)*d/10,h=12+(i*17%26);this.tower(x,z,10,13,h,'','dark',true,late?.55:0);this.deck(x,0,z,12,15,'stone');if(late&&i%3===0)this.box(x-side*5.2,h*.6,z+2,.18,.5,.18,'amber',false);} // (Day 4: the town round the square four days broken, a fire still going in some of it; the square itself not touched)
    const starGeo=new THREE.BufferGeometry(),a=[];for(let i=0;i<110;i++){const k=i*2.39996,r=200+i%7*20;a.push(Math.sin(k)*r,70+(i*31%160),Math.cos(k)*r);}starGeo.setAttribute('position',new THREE.Float32BufferAttribute(a,3));const mat=Lit.track(new THREE.PointsMaterial({color:'#8fa2b2',size:.13,sizeAttenuation:true}),'color');this.mats.push(mat);World.G.add(new THREE.Points(starGeo,mat));
    for(const z of [d*.22,-d*.24])for(let i=0;i<12;i++){const x0=-w/2+i*w/12,x1=x0+w/12,y0=16+Math.pow(x0/(w/2),2)*3,y1=16+Math.pow(x1/(w/2),2)*3;this.beam([x0,y0,z],[x1,y1,z],.055,'copper');}
  },

  // Chapter 7 in the square (the Storyboard: "The windows are lit. Nothing around it is broken. In four days, not one wave touched it"): from
  // Day 4 the square is the one place whole in a broken town; the chapel's wedding and Day 1 build as they were
  chapelLate() {return this.variant(this.L)==='late';},
  // a place's look by the clock (World.load builds it again when this changes): the chapel's Day 4
  variant(L) {return L&&L.id==='chapel'&&typeof Campaign!=='undefined'&&(Campaign.clock||0)>=259200?'late':this.hour(L)+(this.quar(L)?'q':'');},
  // the town's hours (the art lane, 2026-11-09, HQ: "clock-keyed practicals ... one system every later day reuses"): the canon's one 66 h
  // night (LORE.md: the Sun under the heart's rim the whole story), so no daylight and no sky change (GDD 16.6); the town tells the hour by
  // its own schedule: 'day' from 06:00 to 18:30, the reactor district's shift (shutters up, the cold work light on), '' the night. A place
  // with hours (HOURS) builds again when it changes (variant); its builder reads hour(L)
  HOURS:{home:1,yard:1,approach:1},
  // the quarantine (the art lane, 2026-11-09, HQ's call (b): "from the 21:30 alert, with Day 1 untouched"): the town's night after the
  // alert is a lockdown, signs and shops dark, nobody out, floods at the barricades the few bright things; the chapel isn't in it (the
  // Storyboard at 00:50: "Its windows are lit. Nothing around it is broken")
  QUAR:{approach:1,ring:1},
  quar(L) {return !!(L&&this.QUAR[L.id]&&typeof Campaign!=='undefined'&&(Campaign.clock||0)>=163800&&this.hour(L)!=='day');},
  // the floods at a place's barricades (cycle.js's story route places them): a mast at each one's side, a cold head, its pool and cone
  quarFloods(id) {const R=typeof CYCLE_ROUTES!=='undefined'&&CYCLE_ROUTES.story&&CYCLE_ROUTES.story.place[id];if(!R)return;
    for(const [x,z,w] of R.bar){const mx=x+(x<0?-1:1)*(w/2+.7),m=this.box(mx,3.2,z,.18,6.4,.18,'copper',false),h=this.box(mx-(x<0?-1:1)*.35,6.45,z,.9,.18,.5,'metal',false,{supports:[m]}),l=this.attached(h,mx-(x<0?-1:1)*.35,6.33,z,.7,.04,.36,'white');this.pool(x,.045,z,3.6,'#a9b8ca',l,7);TownHaze.cone(mx-(x<0?-1:1)*.35,6.3,z,6.3,3,'#b8c6d6',l,this.lights[this.lights.length-1]);this.box(mx,6.75,z,.16,.16,.16,'amber',false,{supports:[m]});}},
  // the hours inside a place (the art lane, 2026-11-09, HQ's (a): "both states are built and compiled up front, and the switch only
  // toggles visibility or intensity. No hitch"): a group lit from a to b on the clock (seconds of the day) — its own materials' Lit bases
  // scaled 1 or 0, its lights' parent alive or not — checked with the lights (lightFrame, every 0.2 s). Everything in it is built and drawn
  // from the place's first frame at either intensity, so nothing compiles at the switch. The groups ride on the place's own group (G.userData),
  // so a place the streamer builds ahead keeps them
  during(a,b) {const g={a,b,on:null,mats:[],p:{alive:false}};(this.G.userData.timed=this.G.userData.timed||[]).push(g);return g;},
  hz:new THREE.Matrix4().makeScale(0,0,0),
  // a flood lit only in the group's hours (the art lane, 2026-11-09, the line by day): built as flood() builds it, so its hours lit are exactly
  // the flood it was; out of them its lamp and its pool unseen (not broken: the nodes stay alive) and its light and haze cone off
  timedFlood(g,...a) {const N=TownStructure.nodes,i0=N.length,p=this.flood(...a),l=this.lights[this.lights.length-1],c=TownHaze.list[TownHaze.list.length-1],on=(n)=>({get alive(){return n.alive&&g.on!==false;}});
    (g.nodes=g.nodes||[]).push(...N.slice(i0).filter((n)=>n.mat===a[3]||n.mat==='pool'));l.parent=on(l.parent);c.parent=on(c.parent);return p;},
  timedMesh(g,m) {for(const q of [].concat(m.material)){q.userData.c0=q.color.clone();g.mats.push(q);}return m;},
  hoursTick() {const T=this.G&&this.G.userData.timed;if(!T||typeof Campaign==='undefined')return;const s=(Campaign.clock||0)%86400;
    for(const g of T){const on=g.a<g.b?s>=g.a&&s<g.b:s>=g.a||s<g.b;if(g.nodes&&!on)for(const n of g.nodes)if(n.alive&&n.mesh){n.mesh.setMatrixAt(n.slot,this.hz);TownStructure.dirty.add(n.mesh);} // (held unseen each check: a place's reset redraws every node)
      if(on===g.on)continue;g.on=on;g.p.alive=on;if(g.nodes&&on)for(const n of g.nodes)TownStructure.draw(n);
      for(const m of g.mats){const it=Lit.items.find(i=>i.o===m);if(it&&it.base.copy){it.base.copy(m.userData.c0).multiplyScalar(on?1:0);m.color.copy(it.base).multiplyScalar(Lit.k);}else m.color.copy(m.userData.c0).multiplyScalar(on?1:0);}}},
  hour(L) {if(!L||!this.HOURS[L.id]||typeof Campaign==='undefined')return '';const s=(Campaign.clock||0)%86400;return s>=21600&&s<66600?'day':'';},
  // a flat lit panel (a window's slats, a tube's face, light fallen on the floor): one plane in one colour, a canvas pattern on it, under
  // the world's light (a parry blacks it out); add: light laid over what's under it
  panel(x,y,z,w,h,rx,ry,color,tex=null,add=false,rz=0) {const mat=Lit.track(new THREE.MeshBasicMaterial({color,map:tex,transparent:!!(tex||add),depthWrite:!add,blending:add?THREE.AdditiveBlending:THREE.NormalBlending,side:THREE.DoubleSide}),'color');this.mats.push(mat);const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),mat);m.position.set(x,y,z);m.rotation.set(rx,ry,rz,'YXZ');this.G.add(m);return m;},
  // boxes of one lit colour as one draw (a street's shop rooms by day): [x, y, z, w, h, d, brightness] each, under the world's light
  glowBoxes(list,color) {const mat=Lit.track(new THREE.MeshBasicMaterial({color}),'color');this.mats.push(mat);const m=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),mat,list.length),m4=new THREE.Matrix4();const c=new THREE.Color();list.forEach(([x,y,z,w,h,d,k=1],i)=>{m.setMatrixAt(i,m4.makeScale(w,h,d).setPosition(x,y,z));m.setColorAt(i,c.setScalar(k));});this.G.add(m);return m;},
  // a shaft of light: bright at its top (the window), gone at its foot, soft at its sides
  shaft(stops=[[0,'#ffffff'],[1,'#000000']]) {const c=document.createElement('canvas');c.width=32;c.height=64;const g=c.getContext('2d'),v=g.createLinearGradient(0,0,0,64);for(const [k,col] of stops)v.addColorStop(k,col);g.fillStyle=v;g.fillRect(0,0,32,64);g.globalCompositeOperation='multiply';const h=g.createLinearGradient(0,0,32,0);h.addColorStop(0,'#000000');h.addColorStop(.25,'#ffffff');h.addColorStop(.75,'#ffffff');h.addColorStop(1,'#000000');g.fillStyle=h;g.fillRect(0,0,32,64);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;this.textures.push(t);return t;},
  // stripes on a canvas: n bars across its width, each lit share `on` of its pitch, from colour a on b (blinds, their light on a floor)
  bars(n,on,a,b,fade=0) {const c=document.createElement('canvas');c.width=128;c.height=8;const g=c.getContext('2d');g.fillStyle=b;g.fillRect(0,0,128,8);for(let i=0;i<n;i++){g.globalAlpha=1-fade*i/n;const x0=i*128/n,w=128/n*on,q=g.createLinearGradient(x0,0,x0+w,0);q.addColorStop(0,b);q.addColorStop(.3,a);q.addColorStop(.7,a);q.addColorStop(1,b);g.fillStyle=q;g.fillRect(x0,0,w,8);}const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;this.textures.push(t);return t;},
  // a row of n windows on one canvas, their frames between: by day grey light in slats (blinds), by night dark glass with the street's
  // sodium in one line each (a few fine warm highlights, each a lamp outside)
  windows(n,day) {const c=document.createElement('canvas');c.width=64*n;c.height=32;const g=c.getContext('2d');g.fillStyle='#000000';g.fillRect(0,0,c.width,32);for(let i=0;i<n;i++){const x=i*64+5;if(day)for(let y=3;y<29;y+=4){g.fillStyle='#ffffff';g.fillRect(x,y,54,3);}else{g.fillStyle='#0d1014';g.fillRect(x,3,54,26);g.fillStyle='#ffc070';g.fillRect(x+2,10+(i*7)%9,50,2);}}const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;this.textures.push(t);return t;},
  // what the story lane's Chapter 7 stands on: the altar, the priest behind it (facing the door, +z), the door, the aisle's x; the pews'
  // sleepers [x, y, z, ry, 'sit'|'lie'] (the sheltered, asleep: sitting slumped facing the altar, a few lying along the walls); the break-ins
  // (the founders' hall since 2026-11-22, js/plans/chapel.js: its aisle on x 0, its doors at z -17 opening south onto the square; dz: how far
  // it stands from where the old chapel stood, for what was set down in that one's frame; w: its width)
  CHAPEL:PLANNED_PLACES?{altar:[0,-46],priest:[0,-47.6,0],door:[0,-17],aisle:0,dz:-58,w:14,outYaw:.12,breaks:['west','east','roof']} // (outYaw: the way the doors' spot faces, onto the square)
    :{altar:[-21,12],priest:[-21,10.4,0],door:[-21,41],aisle:-21,dz:0,w:20,outYaw:1.9,breaks:['west','east','roof']}, // (the old chapel's)
  // the town lunging in (the Storyboard: "breaking through the walls and the ceiling"): one of breaks, or all; the panels hold until then
  // (nothing touches this house till he calls the town), and go the way any wall goes (TownStructure.apply, synced)
  chapelBreak(k=null,power=12) {
    const ids=[];for(const [g,list] of Object.entries(this.chapelHold||{}))if(!k||g===k)for(const n of list){n.hold=false;ids.push(n.id);}
    const [x,z]=this.CHAPEL.altar;return ids.length?TownStructure.apply(ids,power,x,6,z+14):false;
  },
  chapelSleepers() {
    const out=[],x=this.CHAPEL.aisle;
    const C=this.CHAPEL,k=C.w/20,dz=C.dz;for(let zz=16;zz<39;zz+=4)for(const side of [-1,1])for(const dx of [-2.2,0,2.2]){if(((zz*7+dx*3+side*5)%5+5)%5===4)continue;out.push([x+(side*5+dx)*k,.45,zz-.05+dz,Math.PI,'sit']);}
    for(const [sx,zz] of [[-1,15],[1,19],[-1,27],[1,31],[-1,35],[1,37]])out.push([x+sx*(C.w/2-1.4),0,zz+dz,sx>0?Math.PI/2:-Math.PI/2,'lie']);
    return out;
  },
  // Chapel Square is built from its plan (js/plans/chapel.js: the founders' hall, designed 2026-11-22), every day of it; behind the switch
  // (PLANNED_PLACES) until the user has played it, the old square otherwise
  *chapel(G,L) { if(PLANNED_PLACES){yield* Plan.steps(PLANS.chapel,this,G,L);return;} this.chapelOld(G,L); },
  chapelOld(G,L) {
    // Wedding chapel: warm nave, repeated ribs, open doors and an antenna bell tower, beneath the industrial Heart.
    const x=-21,z=24;const roof=[],late=this.chapelLate(),hold=this.chapelHold={west:[],east:[],roof:[]},keep=late?{hold:true}:{};
    for(const side of [-1,1])for(let zz=12;zz<=39;zz+=4.5){const n=this.box(x+side*10,4.5,zz,.55,9,4.4,'cream',true,keep);if(late&&(zz===25.5||zz===30))hold[side<0?'west':'east'].push(n);this.attached(n,x+side*9.7,5.2,zz,.08,late?3.4:4.3,late?.35:2.2,'amber');if(side>0){const w=this.attached(n,x+side*10.31,5.2,zz,.06,3.4,.35,'amber');this.box(x+side*10.31,6.9,zz,.06,.25,.25,'amber',false,{supports:[n],hp:1,rx:Math.PI/4});this.glowAt(x+side*(late?11.8:11.2),5,zz,late?2.4:4.2,'#ffb066',w);}} // (the east wall's slits onto the square, each a pool of light on the wall that falls off: HQ 2026-10-29, the first thing a New Game shows)
    for(let zz=10;zz<=40;zz+=5)this.arch(x,0,zz,20,12,'copper');
    for(const side of [-1,1])for(let zz=12;zz<40;zz+=4){const n=this.box(x+side*5,10.7,zz,10,.22,3.95,'metal',true,{hp:3,...keep});if(late&&zz>=20&&zz<=28)hold.roof.push(n);}
    if(!late){
      // the wedding's pews as Day 4's: a seat at 0.45 with a back toward the door, a cream cap along it (they were 1.2 m solid blocks that hid
      // the guests and the parents standing between them, the prologue lane 2026-11-07)
      for(let zz=16;zz<39;zz+=4)for(const side of [-1,1]){const n=this.box(x+side*5,.225,zz,6,.45,.55,'copper');this.attached(n,x+side*5,.85,zz+.3,6,.8,.08,'copper');this.attached(n,x+side*5,1.27,zz+.3,6,.05,.12,'cream');}
      this.box(x,1,12,4,2,2,'cream');}
    else{
      // Day 4 inside: the pews dark, read by their edges, a seat at 0.45 with its back to the door (the sheltered sit facing the altar), the
      // light only candles: two on the altar, one at every other pew's aisle end, small pools (the lounge's lesson: no big wash on the seats)
      for(let zz=16;zz<39;zz+=4)for(const side of [-1,1]){const n=this.box(x+side*5,.225,zz,6,.45,.55,'dark');this.attached(n,x+side*5,.85,zz+.3,6,.8,.08,'dark');if((zz/4)%2===0){const c=this.attached(n,x+side*2.15,.5,zz-.1,.06,.12,.06,'amber');this.pool(x+side*2.3,.045,zz-.4,1.1,'#ffc47a',c,2.2);}}
      const alt=this.box(x,.55,12,3.2,1.1,1.2,'dark');for(const dx of [-1.2,1.2])this.attached(alt,x+dx,1.22,12.1,.07,.22,.07,'amber');this.pool(x,.045,13.2,1.8,'#ffc47a',alt,3.2);this.glowAt(x,1.6,12.6,2.6,'#ffd9a8',alt);
      // the house closed round them (its ends were open onto the town: from the aisle you saw the street): the wall behind the altar, and the
      // front with its door, the leaves standing open; the way to the door kept clear of the square's things
      for(let i=0;i<5;i++)this.box(x-8+i*4,4.5,9.75,3.98,9,.5,'cream',true,keep);
      for(const [cx,w] of [[-28.5,5],[-24.75,2.5],[-17.25,2.5],[-13.5,5]])this.box(cx,4.5,40.5,w,9,.5,'cream',true,keep);this.box(x,7.5,40.5,5,3,.5,'cream',true,keep);
      for(const s of [-1,1])this.box(x+s*3.3,3,41.8,.12,6,2.3,'dark',false,{ry:s*.35});(this.moveClear||(this.moveClear=[])).push([-27,-6,40,52]);
    }
    this.sign('THE CHAPEL',x,8.3,41,17,1.4);
    this.arch(x,0,41,10,10,'cream');if(!late)this.pool(x,.04,30,13,'#dc9d60',null,9.5); // (the nave's light kept inside its walls: at 23 m it lit the east wall's outside flat amber)
    const bell=this.tower(-23,-15,9,10,25,'','cream');for(let i=0;i<5;i++){const n=this.box(-26+i*1.4,29+i%2,-15,.1,8+i,.1,'metal',false,{supports:bell.roof});this.beam([-28,30+i,-15],[-19,30+i,-15],.08,'metal',n);}
    // the tower bristles with old antennas nobody ever looked at twice (the Storyboard; what goes out from it is never shown): junk of every
    // age bolted on, a bent mast, two dead dishes, whips round the parapet, a tangle of cable down the side; one red pilot, nothing that reads as working
    {const r=bell.roof,m=this.box(-19.3,31,-11.4,.12,7,.12,'metal',false,{supports:r});this.beam([-19.3,34.5,-11.4],[-17.6,36.2,-11],.06,'metal',m);
      for(const [dx,dz,a] of [[-3.6,3.9,.5],[3.1,-4.1,-.7]]){const d=this.cyl(-23+dx,26.4,-15+dz,.9,.12,'metal',false,{supports:r});this.box(-23+dx,26.4,-15+dz+(dz>0?.3:-.3),.08,.08,.6,'metal',false,{supports:[d],ry:a});}
      for(let i=0;i<7;i++){const a=i/7*TAU;this.box(-23+Math.cos(a)*4.3,26.5+i%3*1.4,-15+Math.sin(a)*4.8,.05,2.2+i%4*.9,.05,'metal',false,{supports:r});}
      for(let i=0;i<4;i++)this.beam([-27.6,25-i*5.5,-15+i*.7],[-27.6,22-i*5.5,-14.2+i*.7],.04,'dark',r[0]);this.attached(m,-19.3,34.6,-11.4,.08,.08,.08,'red');}
    this.tower(26,26,16,19,12,'REGISTRY','stone',true,late?.4:0);this.tower(27,-14,17,24,21,'TOMBAUGH','stone',true,late?.4:0);
    this.stairs(8,29,5,12,4.2);const p=this.deck(8,4.2,16,7,14);this.bridge(8,4.2,7,21,4,p);this.deck(13,8.4,-15,9,20);this.box(18,4.2,0,.5,8.4,20,'metal');
    this.square(0,-8);
    // the wedding night (Storyboard: "The chapel doors open onto Chapel Square at 23:57"): lanterns strung across the square from the chapel's
    // east wall, a flower stall shut by its doors, the guests who stayed out late, someone at the memorial, a couple walking
    if(!late){for(const zz of [20,2,-16])this.string(-10.4,17.6,zz,6.6,1.1,'#ffc47a',true);
    const stall=this.box(-6.4,1,28,2.4,2,1.4,'metal');this.attached(stall,-6.4,2.05,28.72,2.4,.1,.04,'rose');this.box(-6.4,.55,28.9,2.2,.2,.6,'dark',false,{supports:[stall]});this.pool(-6,.045,29.6,3.5,'#f1a0a8',stall);
    TownFolk.add(-5.6,33.4,-.9,{kind:'dancer'});TownFolk.add(-4.5,32.6,2.3,{kind:'gunner'});TownFolk.add(-6.4,26.7,0,{kind:'ronin'});TownFolk.add(1.6,-3.2,Math.PI,{kind:'dancer'});
    TownFolk.add(12,10,Math.PI,{kind:'gunner',walk:[12,-30]});TownFolk.add(12.8,11,Math.PI,{kind:'dancer',walk:[12.8,-29]});TownFolk.add(-6,-20,Math.PI/2,{kind:'ronin',walk:[14,-20],axis:'x'});}
    this.heart(0,-88);this.sign('TOMBAUGH',2,13,-43,26,3); // (its slogan under it gone, 2026-11-21: the town's name is enough)
  },
  // (a generator, so a place built ahead yields inside it: its towers and signs were one 60-90 ms step, docs/SEAMLESS.md stage 1b)
  *approach(G,L) {
    {const P=Plan.applies(L);if(P){yield* Plan.steps(P,this,G,L);return;}} // (the wedding night's street is built from its plan, js/plans/approach.js; its other days stand on this one until they're designed)
    // The Long Streets made long (the user, 2026-10-30, FB-1173: "The long streets aren't long at all"; HQ: "a real walk of several hundred
    // metres to the club, the amber signs leading you on, the street's life along it"): the street as it was in the middle (Day 2's evening
    // market is laid out on it, z -14 to 45), and on past both its ends: shopfronts lit and named, bridges overhead, and over the street the
    // club's own amber, MOTOR / OFF, counting the metres down to its door. 500 m, start to exit; the lamps along it are the town's (TownArt.build)
    this.street(G,L,false);const [,d]=L.size,ez=L.exit[1],q=this.quar(L);yield;
    const shops=['NOODLES / 24H','PAWN / CASH','KARAOKE','BATTERIES','SOBA','IMPLANTS / USED','LAUNDRY','CLINIC / NIGHT','TEA','ARCADE'];
    for(const sg of [1,-1])for(let i=0,zc=sg*100;Math.abs(zc)<d/2-12;i++,zc+=sg*25)for(const side of [-1,1]){yield;const k=i*2+(side>0?1:0)+(sg<0?5:0);this.tower(side*24,zc,14,19,8.4+((i+(side>0?1:0))%3)*4.2,q?'':shops[k%shops.length],k%2?'metal':'stone',!q);}
    for(const z of [130,205,-125,-195])this.bridge(0,8.4,z,33,4);yield;
    // the hours (the art lane, 2026-11-09; the brief: "the night's street unchanged ... nothing says noon"): by day the shops are open, a row of
    // cool lit shop windows down both sides' street walls at eye height (each its own brightness, a few still shut), their light out on the pavement, and the day shift's cold work tubes under
    // each bridge pooling across the street ahead (the walk at 12:17 goes down this stretch facing them); at night, Day 1's walk ("nearly empty", FB-1228), the street as it was
    if(this.hour(L)==='day'){const rooms=[];for(const sg of [1,-1])for(let zc=sg*100;Math.abs(zc)<d/2-12;zc+=sg*25)for(const side of [-1,1]){for(let dz=-7.5,j=0;dz<8;dz+=3,j++){const h=Math.sin((zc*.37+side*5.1+j*2.3)*12.9898)*43758.5,k=h-Math.floor(h),b=k<.18?0:.35+k*.65;if(b)for(const o of [-.6,.6])rooms.push([side*16.84,1.9,zc+dz+o,.04,1.7,1.08,b]);}this.glowAt(side*15.2,2.2,zc,8,'#b8c8da',{alive:true});}this.glowBoxes(rooms,'#6f7f92');
      const tubes=[];for(const z of [130,205,-125,-195])for(const x of [-9,0,9]){tubes.push([x,8.12,z,3.6,.08,.3]);this.pool(x,.045,z,4.2,'#93a8bf',null,8);}this.glowBoxes(tubes,'#dde8f3');}
    // the street's life: blade signs out from the facades, stacked down both sides as far as you can see, each lighting its own patch of street
    const blades=['RAMEN','PAWN','24H','IMPLANTS','KARAOKE','TEA','SOBA','REPAIR','BATTERIES','NOODLES','CLINIC','BAR','HOTEL','ARCADE','LAUNDRY','CASH'],hues=['#ffb65c','#f18b9a','#7adae6','#ffd9a0','#ff8a6a'];
    for(let z=d/2-18,k=0;z>-d/2+18;z-=9,k++)for(const side of [-1,1]){if(side<0&&k%8===7)yield;if((k+(side>0?1:0))%3===2)continue;const c=hues[(k*3+(side>0?2:0))%hues.length],y=3.4+((k+(side>0?1:0))%3)*1.3,sg=this.sign(blades[(k*7+(side>0?5:0))%blades.length],side*15.2,y+.6,z,4.6,1.2,q?'#2a2e36':c);if(k%2===0&&!q)this.glowAt(side*14,y,z+.6,6,c,sg);}
    // the street's lamps (the art lane, 2026-11-08, from real night streets, dev/refs/places/2026-11-08-long-streets: a shotengai reads long by
    // two lines of small lamps at one height and one spacing, stepping down into the haze): one every 6 m on a bracket off each side's shopfronts
    // on the two outer stretches, under the blade signs, none where a move's piece stands; every third pools on the pavement in front of the shops
    for(let z=d/2-8,k=0;z>-d/2+8;z-=6,k++){if(k%20===19)yield;if(Math.abs(z)<92)continue;for(const side of [-1,1]){if(this.MOVES.some(([mz,,sd])=>sd===side&&Math.abs(mz-z)<12))continue;const b=this.box(side*16.75,3.05,z,.7,.05,.05,'metal',false),l=this.attached(b,side*16.4,2.9,z,.28,.28,.28,'amber');if((k+(side>0?1:0))%3===0)this.pool(side*14.8,.045,z,2.4,'#ffc47a',l,6);}}
    // and its people: a few at the shopfronts at this hour, a few walking it (TownFolk); Day 2's evening market brings its own crowd to the middle
    const kinds=['gunner','dancer','ronin'];if(!q)[[215,-1],[172,1],[118,-1],[-70,1,15.9],[-118,-1],[-176,1],[-205,-1]].forEach(([z,side,x=12.8],i)=>TownFolk.add(side*x,z,side>0?-Math.PI/2:Math.PI/2,{kind:kinds[i%3]}));
    if(!q)[[-4,200,120],[5,140,60],[-6,-60,-150],[3,-110,-200]].forEach(([x,z0,z1],i)=>TownFolk.add(x,z0,Math.PI,{kind:kinds[(i+1)%3],walk:[x,z1]}));
    // stalls open at this hour along it, each its vendor behind the counter (HQ, 2026-10-30: "the street's life (people, the stalls open)")
    [[205,1,'#ffb65c'],[160,-1,'#f18b9a'],[115,1,'#7adae6'],[-65,-1,'#ffd9a0'],[-92,1,'#ffb65c'],[-137,-1,'#f18b9a'],[-185,1,'#ffd9a0'],[-230,-1,'#7adae6']].forEach(([z,side,c],i)=>this.stall(side*9.6,z,side,c,['gunner','dancer','ronin'][i%3],q));
    // the club at the street's end, seen from its start (HQ: "does it read as a few hundred metres?"): MOTOR / OFF's own tall sign over its door,
    // standing above the street's roofs, small at the far end of 500 m and growing as you walk
    // on a lattice mast 100 m up (at 80 its name only peeked over the bridge from the start) with a red beacon blinking at its top (HQ, 2026-10-30: "so it reads as a tower and not a floating sign ... Seen tiny
    // from the first step and growing as you walk, the sign is what makes the 490 m felt"): over the bridges' line from the start, clear of the fog
    {const mz=ez-2.5,H=100,a=.9,posts=[];for(const sx of [-1,1])for(const sz of [-1,1])posts.push(this.box(sx*a,H/2,mz+sz*a,.16,H,.16,'dark',false));
      for(let y=0,i=0;y<H-4;y+=5,i++)for(const [p,q] of [[[-a,0,-a],[a,0,-a]],[[a,0,-a],[a,0,a]],[[a,0,a],[-a,0,a]],[[-a,0,a],[-a,0,-a]]])this.beam([p[0],y+(i%2?5:0),mz+p[2]],[q[0],y+(i%2?0:5),mz+q[2]],.06,'dark',posts[0]);
      for(const [y,t] of [[94,'M O T O R'],[88.5,'O F F']]){const n=this.sign(t,0,y,mz+1,17,4.4,q?'#3a2a30':'#ff9ab8',0,false,posts[0]);this.palette[n.mat].fog=false;}if(!q)this.glowAt(0,16,ez+3,14,'#ff9ab8',posts[0]);
      const bm=new THREE.Mesh(new THREE.SphereGeometry(.7,10,8),Lit.track(new THREE.MeshBasicMaterial({color:'#ff3a28',fog:false}),'color'));bm.position.set(0,H+.8,mz);G.add(bm);this.blinkers.push(bm);}
    // the club's front (the art lane, 2026-11-08, the brief: the 500 m walk ended on a lone doorway in the open): a dark front across the
    // street's end with the door set into it, piers stepping it forward, a canopy over the door; the door's rose edges and its spill on the
    // ground pulse with the kick you hear through the wall (the music lane's ClubMusic.street, on the song's own clock, as the speakers play
    // it now), steady when the street's music isn't playing. Picture only: nothing waits on the beat (rule 6)
    {const fz=ez-.75;for(const s of [-1,1]){this.box(s*12.5,5,fz,19.2,10,.7,'dark',true,{hp:20});for(const px of [8,13,18])this.box(s*px,5,fz+.55,.9,10,.5,'dark',true,{hp:20});this.box(s*12.5,10.1,fz+.4,19.4,.3,1.3,'metal',false);}
      this.box(0,7.65,fz,5.8,4.7,.7,'dark',true,{hp:20});this.box(0,6.1,ez+2,8.4,.22,3.6,'metal',false);
      if(!q){const beat=()=>{const M=typeof ClubMusic!=='undefined'&&ClubMusic.clock&&ClubMusic.clock(),c=typeof Sound!=='undefined'&&Sound.ctx;if(!M||!M.playing||!c)return .55;const b=(c.currentTime-(c.outputLatency||c.baseLatency||0)-M.t0)/M.BEAT;return .4+1.2*Math.exp(-7*(b-Math.floor(b)));};
      const rose=new THREE.Color('#ff6fa0'),em=new THREE.MeshBasicMaterial({color:rose.clone()}),edges=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),em,3),m4=new THREE.Matrix4();
      [[0,6,ez+3.82,8.4,.06,.06],[-3.02,2.6,fz+.37,.06,5,.06],[3.02,2.6,fz+.37,.06,5,.06]].forEach(([x,y,z,w,h,d],i)=>edges.setMatrixAt(i,m4.makeScale(w,h,d).setPosition(x,y,z)));
      const sm=new THREE.MeshBasicMaterial({map:this.palette.pool.map,color:rose.clone(),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}),spill=new THREE.Mesh(new THREE.PlaneGeometry(9,7),sm);spill.rotation.x=-Math.PI/2;spill.position.set(0,.05,ez+3.4);
      edges.onBeforeRender=()=>{const k=beat()*Lit.k;em.color.copy(rose).multiplyScalar(k);sm.color.copy(rose).multiplyScalar(k*.9*Settings.get('townGlow'));};edges.name='clubPulse';spill.name='clubSpill';G.add(edges,spill);}}
    for(const [k,z] of [235,160,-90,-160,-225].entries()){this.arch(0,0,z,21,11,'metal');const sgn=this.sign('BLOCK '+(5-k),0,9,z,4.2,.8,q?'#2e2a26':'#ffb65c'); // (the street's own block numbers, counting down to the club, 2026-11-21: a club doesn't post its distance every 70 m; the arches' light still leads)
      if(!q)this.glowAt(0,7,z+1,9,'#ffb65c',sgn);}
    if(q)this.quarFloods('approach');yield;this.moveLine();
  },
  // The Long Streets' movement line (HQ, 2026-11-01, FB-1193, the user: "the whole point of long streets is to have a good long exploration of
  // movement abilities"; every ability is yours from New campaign, 3bed49ce): on the two outer stretches, where the street had nothing between
  // its paving and its roofs, the town's own things where a move uses them, in runs of two or three with plain street between (HQ: "Rhythm, not
  // a grid ... Each piece needs a reason in the town"): a noodle bar's awning the hook bites; a warehouse's blank front to run along; a sign
  // gantry's cable and its sign to hook and swing past; a fire escape's balconies a jump apart up onto a bridge (the charged jump, big air,
  // Clyde's blast jumps), and the bridge's 8.4 m to dive from with the wave; a loading bay's shutter half down to slide under (1 m clear: a
  // slide's body is 0.9, a walker's 1.8). Nothing in the bike's clear lane (|x| under 6.5: the 00:52 flight, cycle.js) nor on the walkers'
  // lines; the centre walkable end to end. Lit by small amber points along the fastest line, not lines like a course
  MOVES:[[231,'awning',-1],[222,'front',1],[200,'gantry',-1],[150,'escape',-1],[121,'bay',1],[-104,'escape',1],[-116,'gantry',-1],[-131,'bay',-1],[-180,'front',-1],[-203,'awning',1]],
  moveLine() {
    // each piece's approach kept clear of furnish's props (a crate in the run's lane stopped the body short of the front), as L.clear is
    const A='amber',pt=(x,y,z,p)=>this.attached(p,x,y,z,.1,.1,.1,A),lane=(x0,x1,z0,z1)=>(this.moveClear||(this.moveClear=[])).push([Math.min(x0,x1),Math.max(x0,x1),Math.min(z0,z1),Math.max(z0,z1)]);
    // [z, piece, side], walking from the start to the club. By the start: the awning, the front, the gantry by the 205 bridge; a breather (the
    // stall, the arch at 160, a walker); the fire escape up to the 130 bridge, its drop, the bay. By the club: the fire escape up to the -125
    // bridge with the gantry across it, its drop, the bay; a breather; the front and the awning short of the -195 bridge; plain street to the door
    for(const [z,k,sd] of this.MOVES) {
      if(k!=='gantry')lane(sd*7,sd*17,z+14,z-(k==='escape'?18:k==='front'?12:8));
      if(k==='awning'){const t=this.deck(sd*14.4,3.6,z,5.2,7,'copper');for(const dz of [-3.2,3.2])pt(sd*11.9,3.3,z+dz,t[0]);}
      // (eight dark panels, each its own edges: as one stone slab the shop light beside it lit it a flat pale wall; the run stitches the seams,
      // a face in one plane: wallFace)
      if(k==='front'){for(let i=0;i<8;i++)this.box(sd*13.6,2.6,z-8.75+i*2.5,.4,5.2,2.45,'dark');const cap=this.box(sd*13.6,5.3,z,.6,.2,20.2,'metal');for(const dz of [-7.5,-2.5,2.5,7.5])pt(sd*13.25,5.2,z+dz,cap);}
      if(k==='gantry'){const c=this.beam([-17,7.7,z],[17,7.7,z],.03,'dark');for(const dx of [-1.2,1.2])this.beam([sd*5+dx,7.7,z],[sd*5+dx,7,z],.02,'dark',c);const n=this.box(sd*5,6.3,z,3,1.4,.3,'dark',true,{supports:[c]});this.attached(n,sd*5,5.57,z,2.4,.05,.32,A);this.glowAt(sd*5,5,z,5,'#ffb65c',n);}
      if(k==='escape')for(let i=0;i<3;i++){const y=2.6*(i+1),t=this.deck(sd*15.5,y,z-i*7,3,4,'metal');pt(sd*13.95,y-.25,z-i*7,t[0]);}
      // (a roll shutter's slats, each its own edges: as one panel it was a flat black wall across the frame)
      if(k==='bay'){const x=sd*12.1,top=this.box(x,4.35,z,10.2,.3,.5,'dark');for(const dx of [-4.95,4.95])this.box(x+dx,2.2,z,.2,4.4,.4,'dark',true,{supports:[top]});let up=top;for(let i=0;i<6;i++)up=this.box(x,4.2-(i+.5)*.533,z,9.8,.5,.12,'metal',true,{supports:[up]});for(const dx of [-4.7,4.7])pt(x+dx,1.05,z,up);}
    }
  },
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
    if(quarantine)for(let z=36;z>-80;z-=26){if(z<-12&&z>-52)continue;this.box(-6,1.1,z,10,2.2,.5,'dark');this.box(8,1.1,z-9,7,2.2,.5,'dark');this.vessel(11,0,z-5);}
    if(heart)this.heart(-42,-151);
  },
  // the club is built from its plan (js/plans/club.js, by js/plan.js): designed before it was built, 2026-11-22
  club(G,L) { Plan.build(PLANS.club,this,G,L); },
  home(G,L) {
    const day=this.hour(L)==='day'; // (the hour: by day the lamps hang dark and the light is the windows', by night the windows are black and the lamps lit; HQ 2026-11-09)
    for(const side of [-1,1])for(let z=-8;z<26;z+=4)this.box(side*15,4,z,.35,8,3.95,'stone');
    // (a back way out to the yard and (0, -35), 6 m under the wall lamp: the wall ran unbroken from side to side, the way out was round
    // the building, and nothing showed it; the first-hour playthrough stood 89 s at it twice, HQ 2026-11-01)
    for(let x=-13.5;x<15;x+=3)if(Math.abs(x)!==1.5)this.box(x,4,-10,2.95,8,.35,'stone');else{const l=this.box(x,5.5,-10,2.95,5,.35,'stone');this.attached(l,x*1.93,2.9,-9.78,.1,.1,.1,'amber');}
    this.deck(0,8,8,30,36);this.stairs(12,16,4,12,4.2);const loft=this.deck(5,4.2,-3,19,12,'copper');this.rail(5,4.2,3,18,'x',loft[0]);
    for(const x of [-9,6]) {const bench=this.box(x,.85,0,7,1.7,2,'metal');this.attached(bench,x,1.75,0,7.3,.14,2.2,'cream');for(let i=0;i<4;i++){this.box(x-2.5+i*1.7,2.15,-.2,.7,.6,.7,'copper');const l=this.box(x-2.5+i*1.7,2.55,-.5,.6,.07,.6,'blue',false);this.lights.push({x:x-2.5+i*1.7,y:2.4,z:-.3,r:2.6,color:this.colors.blue,parent:l});}} // (the bench lamps light the bench: CS-029, a room lit by what is in it)
    this.sign('OFF THIS ROCK',8,2.8,0,1.3,.28); // (a label the size of the jar's; the garage's 8 m STUXNET sign gone, 2026-11-21: it named where the story goes)this.cyl(8,2.1,0,.25,.65,'glass');
    for(let y=1;y<6;y+=1.5){this.deck(-12,y,-5,4,6);for(let i=0;i<3;i++)this.box(-12,y+.4,-7+i*2,1,.8,1,'copper');}
    this.box(6,4.6,-5,5,.8,3,'cream');this.box(6,5,-6,4,.15,1,'rose');this.sign('VEE + CLYDE / REPAIRS',0,6.7,26,11,1);
    for(const x of [-8,8]){this.box(x,7,6,5,.12,.4,day?'metal':'white',false);if(!day)this.pool(x,.04,6,9,'#e3b982');}
    this.tower(-24,-26,12,19,12,'FOURTH STREET');this.tower(24,-26,12,19,16,'REPAIRS');this.vessel(-11,0,20);
    // their shop and their home, lived in (FB-1171, "drafty"): the job on the lift under its work lamp, the tools on the wall, the parts on the
    // shelves, cables slung from the roof, their corner at the back with its screen still on, and the jar on the bench lit
    const lift=[-1,1].map(s=>this.box(-6+s*2.6,.9,14,.3,1.8,.3,'copper',true,{hp:6}));const plat=this.box(-6,1.85,14,5.6,.16,2.4,'metal',true,{hp:6,supports:lift});
    const car=this.box(-6,2.45,14,4.4,.8,1.9,'metal',true,{hp:5,supports:[plat]});this.box(-6.3,3.05,14,2.2,.55,1.6,'glass',false,{supports:[car]});this.box(-3.6,3.15,14,1.4,.08,1.8,'metal',false,{rz:-.7,supports:[car]});
    for(const s of [-1,1])this.attached(car,-6,2.3,14+s*.97,4,.06,.04,'blue');
    this.hangLamp(-6,14,8,6.2,'#ffe2b8',3,day);this.hangLamp(-8,0,8,4.9,'#ffd2a0',2.2,day);
    const peg=this.box(-14.75,3.2,8,.08,2.6,8,'dark',false);for(let i=0;i<14;i++){const zz=4.6+i*.5,h=.3+(i%4)*.18;this.box(-14.68,3.4+(i%3)*.5,zz,.04,h,.06+(i%2)*.08,'dim',false,{supports:[peg]});}
    for(let y=.6;y<4;y+=1.2){const sh=this.box(14.4,y,13,1,.08,12,'metal',true,{hp:3});for(let i=0;i<8;i++){this.box(14.3,y+.25,7.8+i*1.5,.8,.42,1.2,'dark',false,{supports:[sh]});if((i+Math.round(y))%3===0)this.box(13.88,y+.32,7.8+i*1.5,.03,.05,.05,'amber',false,{supports:[sh]});}}
    for(const [a,b] of [[[-14,7.8,4],[2,6.9,10]],[[-2,7.8,20],[13,7,8]],[[-12,7.8,-6],[4,7.2,2]]])this.beam(a,b,.03,'dark');
    const couch=this.box(9,.45,21,3.4,.9,1.1,'dark',true,{hp:3});this.box(9,1.05,21.55,3.4,.9,.25,'dark',false,{supports:[couch]});for(const s of [-1,1])this.box(9+s*1.75,.7,21,.2,.6,1.1,'dark',false,{supports:[couch]});this.box(9,.3,19.3,1.6,.6,.8,'dark',true,{hp:2});
    const tv=this.box(9,2.6,24.85,2.8,1.6,.12,'dark',false);this.sign('NEWS  ·  24',9,2.6,24.78,2.5,1.3,'#6a9fc0',Math.PI,false,tv);this.glowAt(9,2,23,4.5,'#5f8fb0',tv); // (a dim coloured picture, its light on the couch: glowing blue it blew out to white)
    const jl=this.box(8,1.78,0,.6,.04,.6,'amber',false);this.glowAt(8,2.4,.4,3.2,'#ffc070',jl);
    // the back wall (it was a dark wall over the benches): their tool wall, lit by a lamp hung over the benches, a wiring diagram, a calendar
    const tw=this.box(-1,4.6,-9.75,26,3.4,.1,'dark',false);for(let i=0;i<30;i++){const tx=-13+i*.86,h=.35+(i%5)*.12;this.box(tx,4.2+(i%3)*.75,-9.68,.05+(i%2)*.05,h,.05,'dark',false,{supports:[tw]});}
    const wl=this.hangLamp(-1,-8.2,8,5.4,'#ffd8a8',2.4,day);if(!day){this.glowAt(-1,4.6,-9.1,6,'#ffd8a8',wl);this.glowAt(-1,1.6,-8.6,4,'#ffd8a8',wl);}this.sign('WIRING · BAY 2',4,5.9,-9.65,4.5,.7,'#c8a070',0,false,tw);this.sign('OCT 7755',-10,6,-9.65,2.6,.7,'#c89a70',0,false,tw); // (hung close to the wall and washing it: the tools' edges and the calendar catch it, not only the floor)
    // the benches' fronts (the art lane, 2026-11-09: a 7 m blank slab at the play camera): drawers and their pulls, both sides
    for(const x of [-9,6])for(const s of [-1,1])for(let i=0;i<4;i++){this.box(x-2.6+i*1.73,.8,s*1.03,1.55,1.3,.06,'dark',false);this.box(x-2.6+i*1.73,1.3,s*1.07,.45,.05,.04,'copper',false);}
    // the hours (HQ, 2026-11-09: "the shutters and the work light should say 'morning' at the play camera without a clock on screen"):
    // by day the front's shutter rolled up, the street's cold work light in at the door, the cold tubes on over the benches, grey morning
    // through the blinds by the couch and laid in bars on the floor (the storyboard: "Grey light from the reactor district through the
    // blinds"); by night the shutter down to head height with the door's caged lamp lit under it, the tubes dark, the blinds dark with the street's sodium in two lines, the warm
    // lamps alone. The night's lamps are the same both times: the day adds cold light, the night adds the shutter; the clerestory says it
    // first, high across the back wall
    // the clerestory over the tool wall, the room's own clock seen straight down it from the door: six windows under the roof
    this.box(0,7.75,-9.66,27.4,.1,.16,'metal',false);this.box(0,6.45,-9.66,27.4,.1,.16,'metal',false);this.panel(0,7.1,-9.68,27,1.2,0,0,day?'#c3d0de':'#ffffff',this.windows(6,day));
    if(day){this.glowAt(0,6.6,-8.4,8,'#c0d0e2',{alive:true});for(const [x,z] of [[-8,9],[6,15],[-2,2]])this.glowAt(x,5.5,z,10,'#aebfd4',{alive:true});
      // (HQ, 2026-11-09: "the clerestory's grey daylight thrown as long slat-shadows across the floor and up the far wall": a shaft down
      // from each pane, to the floor left of the loft and onto the loft's deck; the bars long on the floor and on the left wall)
      const sh=this.shaft();for(let i=0;i<6;i++){if(i===1)continue;const x=-11.25+i*4.5,y0=x<-4.5?0:4.25,dy=7.1-y0,dz=dy*1.15,L=Math.hypot(dy,dz);this.panel(x,y0+dy/2,-9.6+dz/2,3.6,L,-Math.atan2(dz,dy),0,'#8a9cb4',sh,true);}
      // (HQ, 2026-11-09: "let a shaft or two through the clerestory reach past the loft onto the floor in front of the player"): the second pane's
      // light, the one the loft doesn't stand under, thrown long, in two by its mullion, down past the loft's west edge to the floor 26 m out,
      // a few metres in front of the door; its dust carried faintly all the way down, fading toward the ground, so the beam and the patch are
      // one line; landing as two lit panes with the frame's bars across them in one soft falloff: the window's shape, not a lamp's ball
      const sl2=this.shaft([[0,'#ffffff'],[.4,'#8c8c8c'],[.9,'#3c3c3c'],[1,'#000000']]);for(const x of [-7.6,-5.75]){const dy=7.1,dz=26.5,L=Math.hypot(dy,dz);this.panel(x,dy/2,-9.6+dz/2,1.6,L,-Math.atan2(dz,dy),0,'#a8bad4',sl2,true);this.panel(x,.045,-9.6+dz,1.7,4.6,-Math.PI/2,0,'#c4d4e8',this.bars(4,.7,'#ffffff','#000000',.4),true);}
      this.panel(-6.7,.042,16.9,5.4,7.6,-Math.PI/2,0,'#7486a0',this.palette.pool.map,true);
      const sl=()=>this.bars(10,.42,'#ffffff','#000000',.4);this.panel(-9.4,.04,1,18,9.2,-Math.PI/2,Math.PI/2,'#c4d4e8',sl(),true);this.panel(4.6,.04,8,8,18.8,-Math.PI/2,Math.PI/2,'#a8bad0',this.bars(5,.42,'#ffffff','#000000',.4),true);
      this.panel(-14.7,2.4,-1,4.4,14,0,Math.PI/2,'#b4c6dc',sl(),true,Math.PI/2);}
    for(const s of [-1,1])this.box(s*14.55,3.95,25.6,.14,7.9,.22,'copper',false);this.box(0,7.6,25.6,29,.6,.6,'metal',false);
    this.box(14.72,3.35,21.8,.16,.1,3.5,'metal',false);this.box(14.72,1.45,21.8,.16,.1,3.5,'metal',false);
    if(day){this.pool(0,.045,28.5,4.5,'#7d90a6');
      this.panel(14.74,2.4,21.8,3.4,1.8,0,-Math.PI/2,'#c4d2e0',this.bars(9,.72,'#ffffff','#20262e'));this.glowAt(13.4,2.6,21.8,8,'#c8d8ea',{alive:true});
      this.panel(12.4,.04,21.8,4.4,3.2,-Math.PI/2,0,'#3a4859',this.bars(9,.55,'#ffffff','#000000',.7),true);
      for(const [x,y] of [[-9,7.84],[6,4.06]])this.box(x,y,0,4.4,.12,.36,'metal',false);}
    else{this.pool(0,.045,30,4,'#c98a52');this.box(0,5.75,25.6,28.9,4.3,.08,'metal',false);for(let y=4.1;y<7.6;y+=.45)this.box(0,y,25.55,28.9,.04,.05,'dark',false);this.box(0,3.62,25.55,28.9,.1,.12,'copper',false);
      this.panel(14.74,2.4,21.8,3.4,1.8,0,-Math.PI/2,'#1a1d22');this.box(14.7,2.0,21.8,.03,.03,3.3,'dim',false);this.box(14.7,2.75,21.8,.03,.03,3.3,'dim',false);
      for(const [x,y] of [[-9,7.84],[6,4.06]]){this.box(x,y,0,4.4,.12,.36,'metal',false);this.panel(x,y-.07,0,4.2,.2,Math.PI/2,0,'#ffa850');this.pool(x,.045,0,3.2,'#c98a52');}
      const dl=this.box(0,3.25,25.3,.3,.18,.18,'amber',false);this.glowAt(0,3.1,24.6,6,'#ffbe78',dl);}
  },
  // A lamp hung from a ceiling at `top` on a cable, its shade at y: its pool on the floor, its cone of light in the air (TownHaze)
  hangLamp(x,z,top,y,color,r,off=false) {
    this.beam([x,top,z],[x,y+.2,z],.02,'dark');const shade=this.box(x,y+.1,z,.9,.22,.9,'metal',false);this.attached(shade,x,y-.02,z,.7,.04,.7,off?'metal':'white');if(off)return shade; // (off: hung there dark, home by day)
    this.pool(x,.045,z,r*1.4,color,shade,r*1.8);TownHaze.cone(x,y-.05,z,y-.05,r,color,shade,this.lights[this.lights.length-1]);return shade;
  },
  yard(G,L) {
    for(let i=0;i<12;i++){const x=(i%2?1:-1)*(18+(i%3)*7),z=37-Math.floor(i/2)*17,h=2.6+(i%3)*2.6;const b=this.tower(x,z,9,11,h,'','metal');for(let zz=z-4;zz<z+5;zz+=1.2)this.box(x,h+.05,zz,8,.08,.12,'copper',false,{supports:b.roof});}
    const a=this.box(-30,12,-15,1.5,24,2,'copper',true,{hp:6}),b=this.box(30,12,-15,1.5,24,2,'copper',true,{hp:6});this.bridge(0,24,-15,63,4,[a,b]);
    const hook=this.box(0,17,-15,.16,14,.16,'metal',true,{supports:[a,b]});this.deck(0,10,-15,8,6,'copper',[hook]);
    for(const z of [24,-6,-37]){this.bridge(0,7.8,z,31,3);this.vessel(-9,0,z);this.vessel(10,0,z+3);}
    this.stairs(-15,49,6,12,5.2);this.sign("IF IT EXPLODES IT'S NOT FOR SALE",0,7.5,42,11,.8);this.heart(64,-105);
    // the yard to the bar (the art lane, 2026-11-09; brief dev/refs/lanes/2026-11-09-art-day2.md: "reads as another street: a clean tiled
    // floor, barrels and lamp posts"): the salvage itself, added round the layout (FB-1216). Piles of crushed blocks along both sides of the
    // way (|x| 8 to 12, clear of the lane, the vessels and the stairs; the furnishing's street props give way to them); a skyline of bigger
    // piles past the stacks, out of reach, leaning; the sign's clip lamps; and one floodlight on a mast over the far end, the yard's key
    // light, on in the day's shift (TownArt.hour) and dark at night, when the sign's lamps and the stacks' own lights are all there is
    let k=0;for(let z=44;z>-48;z-=7.5)for(const side of [-1,1]){k++;const x=side*(9+(k%3)*1.4);if([[-9,24],[-9,-6],[-9,-37],[10,27],[10,-3],[10,-34]].some(([vx,vz])=>Math.abs(vx-x)<3.5&&Math.abs(vz-z)<3.5)||(side<0&&z>40))continue;this.junk(x,z,2+(k*5%3),true,k);}
    for(let z=52;z>-60;z-=6.5)for(const side of [-1,1]){k++;this.junk(side*(44+(k%4)*2),z,5+(k%4),false,k,.8,1.7);}
    const sg=this.box(0,8.55,42.2,26,.08,.08,'metal',false);for(const x of [-10,0,10]){const l=this.box(x,8.45,42.5,.3,.18,.25,'amber',false,{supports:[sg]});this.glowAt(x,8,43.4,5,'#ffd9a0',l);}
    {const mx=24,mz=-42,mast=this.box(mx,8,mz,.45,16,.45,'copper',false),head=this.box(mx-.6,16.1,mz+.6,2.4,.5,1.2,'metal',false,{supports:[mast]});
      if(this.hour(L)==='day'){const f=this.attached(head,mx-.6,15.82,mz+.6,2.1,.06,.9,'white');this.pool(mx-6,.045,mz+8,9,'#d8c6a4',f,16);TownHaze.cone(mx-.6,15.7,mz+.6,15.6,9,'#e6d8bc',f,this.lights[this.lights.length-1]);}}
  },
  ring(G,L) {
    const q=this.quar(L);
    for(let i=0;i<5;i++)for(const side of [-1,1]){const x=side*29,z=55-i*28;this.tower(x,z,14,21,8.4+(i%3)*4.2);const legs=[this.box(side*14,1.6,z-3,.15,3.2,.15,'copper'),this.box(side*21,1.6,z+3,.15,3.2,.15,'copper')];const canopy=this.deck(side*17.5,3.2,z,9,8,'copper',legs);const ctr=this.box(side*17,1,z,4,2,2,'dark');const bulb=this.box(side*17.5,2.8,z,.22,.3,.22,q?'metal':'amber',false,{supports:[canopy[0]]});if(!q)this.glowAt(side*16.5,2.2,z,4.5,'#ffcf86',bulb); // (the counter dark, lit by its own bulb under the canopy: the material rule, HQ 2026-10-30)
      this.sign(i%2?'BREAD / FRESH':'HOT FOOD',side*17.5,3,z+4.2,7,1,q?'#2e2a26':'#ffce86',0,false,canopy[0]);if(!q)this.pool(side*17,.04,z+3,6,'#d89457');}
    this.stairs(-15,74,5,10,3.2);for(const z of [40,-16,-72])this.bridge(0,8.4,z,40,4);
    this.sign('LOWER RING',0,10,-28,19,2);this.sign('18:16',0,7.5,-28,7,1.3,'#ffdfb0',0,true);this.heart(0,-145);
    // its layers (HQ, 2026-10-30: "Keep its fight room clear at the play camera: the kit goes to the edges and the layers, nothing knee-high in
    // the middle where Hal's fight runs"; the square is def.clear): the ring's clock tower by its far door, the landmark you head for; lanterns
    // strung across outside the market (Day 2 strings its own over it)
    {const t=this.box(12,12,-63,5,24,5,'dark',true,{hp:20});this.box(12,24.4,-63,5.8,.8,5.8,'dark',false,{supports:[t]});const f=this.sign('18:16',12,20.5,-60.4,4.2,1.6,'#ffdfb0',0,true,t);this.glowAt(12,20,-58,9,'#ffdfb0',t);
      const bm=new THREE.Mesh(new THREE.SphereGeometry(.35,8,6),Lit.track(new THREE.MeshBasicMaterial({color:'#ff3a28',fog:false}),'color'));bm.position.set(12,25.2,-63);G.add(bm);this.blinkers.push(bm);}
    for(const z of [62,52,-40,-52])this.string(-13,13,z,6.4,1,'#ffc47a',false,q);if(q)this.quarFloods('ring');
    // three stallholders at their counters, outside the 18:00 scene's crowd and the fight room (HQ, 2026-10-30; the lore lane's lines find them by position: js/townlines.js)
    if(!q)[[-19.3,55,'gunner'],[19.3,-29,'dancer'],[-19.3,-57,'ronin']].forEach(([x,z,kind])=>TownFolk.add(x,z,x<0?Math.PI/2:-Math.PI/2,{kind}));
  },
  // ─── The chapters to come, in the night look (CS-029, HQ 2026-10-29: "so the story lanes dress finished places instead of grey layouts") ───
  // Built from Storyboard.md's own words, lit only by what is in them, their movement read by the edge lines; in production since FB-1153
  // (their old grey layouts gone). The routes, starts and exits pass the campaign check.
  NIGHT:['works','strip','port','line','roof'],
  glowAt(x,y,z,r,color,parent) {this.lights.push({x,y,z,r,color,parent});},
  // a pile of crushed blocks (the art lane, 2026-11-09, the scrapyard: "climb the salvage stacks"): n bales stacked and offset, each its own
  // size and metal, the same every build; solid ones stand square (what you bump into is what you see), far ones may lean (ry)
  junk(x,z,n,solid,seed,lean=0,S=1) {const r=(i,k)=>{const v=Math.sin((seed*7.31+i*3.17+k)*12.9898)*43758.5453;return v-Math.floor(v);};let y=0;
    for(let i=0;i<n;i++){const q=1-i*.12/n,w=(1.8+r(i,1)*1.8)*S*q,h=(.7+r(i,2)*.6)*S,d=(1.3+r(i,3)*.8)*S*q;this.box(x+(r(i,4)-.5)*(i?1.3:0)*S,y+h/2,z+(r(i,5)-.5)*(i?1.1:0)*S,w,h,d,['metal','copper','dark','cream','metal'][Math.floor(r(i,6)*5)],solid,{ry:lean*(r(i,7)-.5),hp:3});y+=h;}return y;},
  // A town square at (x, z): a ring of light inlaid in the paving round the settlers' memorial (a ring on a plinth, the Heart's own figure, lit
  // from below), benches facing it (FB-1171: a place you know you're in the middle of)
  square(x,z,R=9) {
    for(let i=0;i<40;i++){const a=i/40*TAU,b=(i+.6)/40*TAU;this.box(x+Math.cos((a+b)/2)*R,.025,z+Math.sin((a+b)/2)*R,.09,.03,R*(b-a),'amber',false,{ry:-(a+b)/2});}
    for(let i=0;i<24;i++){const a=i/24*TAU;this.box(x+Math.cos(a)*R*.62,.025,z+Math.sin(a)*R*.62,.06,.03,R*.62*TAU/24*.55,'dim',false,{ry:-a});}
    const plinth=this.cyl(x,.15,z,2.4,.3,'stone');for(let i=0;i<20;i++){const a=i/20*TAU,b=(i+1)/20*TAU,rr=2.1,cy=2.75;this.beam([x+Math.cos(a)*rr,cy+Math.sin(a)*rr,z],[x+Math.cos(b)*rr,cy+Math.sin(b)*rr,z],.22,'copper',plinth);} // (the plinth a step, walked onto: the way across the square runs over it)
    const lamp=this.box(x,.33,z,1.2,.06,.3,'amber',false,{supports:[plinth]});this.glowAt(x,1.4,z+.6,6,'#ffb460',lamp);this.pool(x,.045,z,5,'#d89a5c',lamp);
    for(let i=0;i<6;i++){const a=(i+.5)/6*TAU,bx=x+Math.cos(a)*(R+2.2),bz=z+Math.sin(a)*(R+2.2),seat=this.box(bx,.45,bz,2.2,.12,.6,'metal',false,{ry:-a+Math.PI/2});this.box(bx+Math.cos(a)*.3,.8,bz+Math.sin(a)*.3,2.2,.6,.08,'metal',false,{ry:-a+Math.PI/2,supports:[seat]});}
  },
  // Three layers in every place (HQ, 2026-10-30: "A landmark. A human-scale middle along every path ... no stretch of empty floor more than
  // about 5 m from something. An overhead layer: cables, signs, walkways, hung lights"). The landmark is the place's own; this is the rest, one
  // rule: the open floor on a 4.5 m grid, and wherever nothing at human height stands within 3.5 m, a thing a town leaves about (crates, a
  // vending machine and its glow, a bike, a planter, bins, barrels, bollards, parcel lockers), the way from the start to the exit kept clear
  // (|x| < 6: the bike rides round the flight's barricades out to 5 m, and stopped dead on a piece at 3, HQ 2026-10-30), within 16 m of it and the place's fight floors (L.clear: [x0, x1, z0, z1]); outdoors, cables slung across overhead with a bulb hung here and there
  furnish(L) {for(const _ of this.furnishSteps(L));},
  // (a slice at a time: the floor's flood grid row by row, the props a column at a time)
  *furnishSteps(L) {
    this.furnished=[];World.index(); // (the place's boxes indexed before the floor is read: the lookups saw the last place's)
    const [w,d]=L.size,clear=L.clear||[],hash=(a,b)=>{const v=Math.sin(a*127.1+b*311.7)*43758.5453;return v-Math.floor(v);};
    const busy=(x,z,r)=>{let hit=false;TownStructure.near(x,z,r+1,(n)=>{if(hit||n.ground||n.mat==='pool'||n.b.y0>2.6||n.b.y1<.15)return;const dx=Math.max(n.b.x0-x,0,x-n.b.x1),dz=Math.max(n.b.z0-z,0,z-n.b.z1);if(dx*dx+dz*dz<r*r)hit=true;});return hit;};
    const props=this.kit();if(Plan.owns(L)){this.moveClear=null;return;} // (a planned place's things are its plan's)
    // the floor you can walk: flooded from the start on a 1.5 m grid (ground at street level, nothing solid at body height), so nothing lands
    // behind a wall or outside the room
    const S=1.5,nx=Math.floor(w/S),nz=Math.floor(d/S),cx=(i)=>-w/2+(i+.5)*S,cz=(j)=>-d/2+(j+.5)*S,ok=new Uint8Array(nx*nz),seen=new Uint8Array(nx*nz),q=[];
    for(let i=0;i<nx;i++){if(i%2===1)yield;for(let j=0;j<nz;j++){const x=cx(i),z=cz(j);ok[i*nz+j]=Math.abs(World.groundAt(x,z,1.5))<.35&&!World.solidAt(x,1,z)&&!World.solidAt(x,.4,z)?1:0;}}
    {const i0=clamp(Math.floor((L.start[0]+w/2)/S),0,nx-1),j0=clamp(Math.floor((L.start[1]+d/2)/S),0,nz-1);if(ok[i0*nz+j0]){seen[i0*nz+j0]=1;q.push(i0*nz+j0);}}
    while(q.length){const c=q.pop(),i=Math.floor(c/nz),j=c%nz;for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1]]){const a=i+di,b=j+dj;if(a<0||b<0||a>=nx||b>=nz)continue;const k=a*nz+b;if(ok[k]&&!seen[k]){seen[k]=1;q.push(k);}}}
    for(let i=1;i<nx-1;i+=3){yield;for(let j=1;j<nz-1;j+=3){const x=cx(i),z=cz(j);if(!seen[i*nz+j])continue;
      if(Math.abs(x)<6||Math.abs(x)>Math.min(16,w*.32)||clear.some(([a,b,c,e])=>x>a&&x<b&&z>c&&z<e)||(this.moveClear||[]).some(([a,b,c,e])=>x>a-1&&x<b+1&&z>c-1&&z<e+1)||Math.hypot(x-L.start[0],z-L.start[1])<5||Math.hypot(x-L.exit[0],z-L.exit[1])<7)continue;
      if(busy(x,z,3.5))continue;
      const k=hash(x,z),kind=Math.floor(k*props.length)%props.length;props[kind](x,z,hash(z,x));this.furnished.push([x,z,kind]);
    }}
    this.moveClear=null;if(['club','home','port','works'].includes(L.id))return;
    for(let z=-d/2+8,i=0;z<d/2-6;z+=11,i++){const y=7+hash(i,3)*2.5,x0=-w/2*.45,x1=w/2*.45;this.beam([x0,y,z],[0,y-1.1,z+(hash(i,7)-.5)*4],.025,'dark');this.beam([0,y-1.1,z+(hash(i,7)-.5)*4],[x1,y+.3,z+(hash(i,9)-.5)*3],.025,'dark');
      if(i%3===0){const b=this.box(0,y-1.5,z+(hash(i,7)-.5)*4,.22,.3,.22,'amber',false);this.glowAt(0,y-2.4,z,5,'#ffc47a',b);}} // (cables slung across overhead, a bulb hung from every third)
  },
  // The middle layer's kit (HQ, 2026-10-30: "In our look a solid thing is a dark body drawn by its edges, like the hero and the walls, and only
  // real lights glow ... each piece has to read by silhouette alone at 5 m"): every body in the walls' dark, its shape in its edges (a crate's
  // slats and lid lip, a barrel's hoops, a bike's wheels), and a glow only where a thing is a light: a work lamp, a machine's panel, a locker's
  // screen, a barrel fire, a cart's lantern, each lighting what's round it. Each piece (x, z, k: a 0..1 variety)
  kit() {
    const D='dark';
    // the lockdown (the art lane, 2026-11-09, HQ on Chapter 7's walk): after the 21:30 alert a place under the quarantine key, and the line,
    // keep the town's power but not its people: "A lantern is lit by a person, and the people fled" (the carts' lanterns out); "Machines
    // don't flee" (the vending faces on), but "about one face in four dead, smashed or kicked dark", picked by the machine's position so both
    // co-op screens agree and every run repeats. Work lamps and barrel fires stay
    const lock=this.quar(this.L)||!!(this.L&&this.L.id==='line'&&typeof Campaign!=='undefined'&&(Campaign.clock||0)>=163800),dead=(x,z)=>{const v=Math.sin(x*91.7+z*47.3)*43758.5453;return lock&&v-Math.floor(v)<.25;};
    return [
      (x,z,k)=>{const n=1+Math.floor(k*3);let c;for(let i=0;i<n;i++){const cx=x+(i%2)*.8,cy=.39+Math.floor(i/2)*.8,cz=z+(i===1?.2:0);c=this.box(cx,cy,cz,.76,.76,.76,D,true,{hp:2});this.box(cx,cy+.4,cz,.84,.05,.84,D,false,{supports:[c]});
        for(const s of [-1,1])for(const dy of [-.18,.18])this.box(cx,cy+dy,cz+s*.39,.78,.08,.03,D,false,{supports:[c]});} // (crates: slats, a lid lip)
        if(k>.4){const l=this.box(x,.86+Math.floor((n-1)/2)*.8,z,.3,.08,.2,'amber',false,{supports:[c]});this.glowAt(x+.4,1.4,z+.6,4,'#ffc47a',l);}}, // (a work lamp left on them)
      (x,z,k)=>{const v=this.box(x,1,z,1,2,.8,D,true,{hp:4});this.box(x,2.04,z+.05,1.06,.1,.9,D,false,{supports:[v]});const off=dead(x,z),f=this.sign(k<.5?'DRINKS':'NOODLES',x,1.15,z+.42,.78,1.2,off?'#23272e':k<.5?'#7adae6':'#ffb65c',0,false,v); // (its front a lit face, not a lamp: as glow it blew out up close)
        this.box(x,.35,z+.42,.5,.14,.04,D,false,{supports:[v]});if(!off)this.pool(x,.045,z+1,2.2,k<.5?'#7adae6':'#ffb65c',f,3);}, // (a vending machine: its panel the light)
      (x,z,k)=>{for(const dz of [-.55,.55])this.cyl(x,.35,z+dz,.35,.05,D,false,{rz:Math.PI/2});this.beam([x,.35,z-.55],[x,.85,z+.05],.05,D);this.beam([x,.85,z+.05],[x,.35,z+.55],.05,D);this.beam([x,.85,z+.05],[x,.85,z-.35],.05,D);this.box(x,.92,z-.4,.1,.05,.25,D,false);this.beam([x-.25,1,z+.5],[x+.25,1,z+.5],.04,D);}, // (a bike: wheels, frame, bars)
      (x,z,k)=>{const p=this.box(x,.4,z,1.6,.8,.8,D,true,{hp:3});this.box(x,.82,z,1.7,.05,.9,D,false,{supports:[p]});for(let i=0;i<6;i++)this.beam([x-.6+i*.24,.82,z],[x-.75+i*.3,1.4+(i%3)*.3,z+(i%3-1)*.2],.035,D,p);const u=this.attached(p,x,.86,z+.43,1.3,.03,.03,'dim');this.glowAt(x,1.3,z+.8,3,'#e0a868',u);}, // (a planter, its uplight)
      (x,z,k)=>{for(let i=0;i<3;i++){const b=this.cyl(x+i*.72,.5,z,.3,1,D,true,{hp:2});this.cyl(x+i*.72,1.02,z,.33,.05,D,false,{supports:[b]});}}, // (bins, their lids)
      (x,z,k)=>{let b;for(let i=0;i<4;i++){const bx=x+(i%2)*.72,bz=z+Math.floor(i/2)*.72;b=this.cyl(bx,.45,bz,.3,.9,D,true,{hp:2});for(const y of [.22,.68])this.cyl(bx,y,bz,.32,.04,D,false,{supports:[b]});}
        if(k>.5){const f=this.cyl(x+.72,.93,z+.72,.24,.06,'amber',false,{supports:[b]});this.glowAt(x+.72,1.5,z+.72,5,'#ff9a48',f);this.pool(x+.72,.045,z+.72,3,'#e08848',f);}}, // (barrels, hooped; a fire in one)
      (x,z,k)=>{for(let i=0;i<3;i++){const b=this.cyl(x,.45,z-1.2+i*1.2,.16,.9,D,true,{hp:6});this.cyl(x,.93,z-1.2+i*1.2,.19,.06,D,false,{supports:[b]});}}, // (bollards)
      (x,z,k)=>{const l=this.box(x,1.1,z,.7,2.2,1.8,D,true,{hp:5});for(let i=0;i<6;i++)this.box(x+.36,.5+Math.floor(i/2)*.65,z-.45+(i%2)*.9,.02,.56,.8,D,false,{supports:[l]});const sc=this.attached(l,x+.37,1.75,z+.45,.02,.22,.3,'blue');this.glowAt(x+.9,1.6,z+.4,2.5,'#7adae6',sc);}, // (parcel lockers: their doors, one screen on)
      (x,z,k)=>{const c=this.box(x,.75,z,.9,.7,1.6,D,true,{hp:3});for(const dz of [-.55,.55])this.cyl(x+.5,.3,z+dz,.3,.06,D,false,{rz:Math.PI/2});for(const dz of [-.7,.7])this.box(x-.35,1.55,z+dz,.05,1.1,.05,D,false,{supports:[c]});this.box(x-.1,2.12,z,1.3,.05,1.8,D,false,{supports:[c],rz:.15});
        const lt=this.box(x-.1,1.85,z,.18,.22,.18,lock?'metal':'amber',false,{supports:[c]});if(!lock)this.glowAt(x+.4,1.6,z,4.5,'#ffc47a',lt);}, // (a cart: wheels, its canopy, its lantern)
    ];
  },
  // A street stall open at night (x, z; side: which side of the street it stands, its counter facing the middle): the counter, a canopy, bulbs
  // under it lighting the counter and the street in front, its vendor behind (TownFolk)
  stall(x,z,side,color,kind,shut=false) {
    const c=this.box(x,.55,z,1.1,1.1,2.8,'metal',true,{hp:3});this.attached(c,x-side*.56,.95,z,.04,.08,2.6,shut?'metal':'amber');
    for(const dz of [-1.3,1.3])this.box(x+side*.6,1.25,z+dz,.08,2.5,.08,'metal',false,{supports:[c]});const can=this.box(x-side*.1,2.55,z,2.2,.08,3.2,'copper',false,{supports:[c],rz:side*.12});
    for(const dz of [-.9,0,.9]){const b=this.box(x-side*.3,2.25,z+dz,.18,.22,.18,shut?'metal':'amber',false,{supports:[can]});if(!dz&&!shut)this.glowAt(x-side*1.4,1.6,z,5,color,b);}
    if(shut)return c;this.pool(x-side*1.6,.045,z,3,color,c);TownFolk.add(x+side*.95,z,side>0?-Math.PI/2:Math.PI/2,{kind});return c;
  },
  // A string of lanterns across a street or a square (x0 to x1 at z, hung at y, sagging by `sag`): every third one lights the ground below
  // (ground: its light a pool on the ground under it instead of round the lantern, HQ's reset 2026-11-07: hung at 6.6 m with a 6 m reach the
  // square's lanterns never reached the paving, so the lift had no light to come from)
  string(x0,x1,z,y,sag,color,ground=false,dark=false) {
    const N=Math.max(4,Math.round((x1-x0)/2.6));let prev=null;for(let i=0;i<=N;i++){const t=i/N,x=x0+(x1-x0)*t,yy=y-sag*4*t*(1-t);if(prev)this.beam(prev,[x,yy,z],.025,'metal');prev=[x,yy,z];
      if(i>0&&i<N){const l=this.box(x,yy-.22,z,.26,.32,.26,dark?'metal':'amber',false);if(i%3===1&&!dark){if(ground)this.pool(x,.045,z,2.6,color,l,6.5);else this.glowAt(x,yy-1,z,6,color,l);}}}
  },
  // Every exit reads as one (the user, 2026-10-30, FB-1172: "I also can't tell where to go in the club to get out of it"; HQ: one rule across
  // every place): a doorway at the place's exit, its inner edges lit warm white, the next place's name over it, its light pouring out onto the
  // ground toward you, a cone of it in the air, and a beacon over it you see from the place's start. The exit zone is the doorway itself
  // (walking through it is leaving: the co-op lane's walk-through exits, FB-1170). Each exit faces +z, back toward the start; a place whose way
  // out is broken open (the club's glass wall) has its doorway on the wall, L.gate, the exit behind it.
  // a place's way out through a connector, if it has one now (the Long Streets' vestibule to the club is Day 1's: Day 2's walk leaves by its gate)
  seamOut(L) {return L.seamOut&&(!L.seamDay1||typeof TownLife==='undefined'||TownLife.day1())?L.seamOut:null;},
  exitGate(L) {
    // (a steel door's frame sits a quarter of its width to the left, so the exit point is the middle of its open half, its shut leaf 1.17 m off
    // the line: centred on it, the leaf's edge was 2.5 cm from it and the bodies and the bike walked into it, HQ 2026-10-30)
    const W=L.gateW||4.6,st=L.gateStyle||'door',[ex,z]=L.gate||L.exit,x=ex-(st==='door'?W/4:0),H=L.gateH||4.4,c='#ffe2b8',name=(L.next==='chapel'?'CHAPEL SQUARE':(TOMBAUGH.find(p=>p.id===L.next)?.name||'CONTINUE')).toUpperCase();
    const posts=[-1,1].map(s=>this.box(x+s*(W/2+.3),H/2,z,.6,H,.8,'stone',true,{hp:12}));const lintel=this.box(x,H+.45,z,W+1.2,.9,.8,'stone',true,{hp:12,supports:posts});
    for(const s of [-1,1])this.attached(posts[s<0?0:1],x+s*W/2,H/2,z+.2,.08,H,.08,'white');this.attached(lintel,x,H-.02,z+.2,W,.08,.08,'white'); // (the doorway's inner edges, lit)
    // a real door in it, not a glowing panel (HQ, 2026-10-30: "the club's service door a steel door ajar with the corridor's light behind it; the
    // street's exit a roller shutter half up with light spilling under it; the chapel's a wrought gate you see the street through"): every place
    // without its own (L.gateStyle) gets the steel door; behind a door or a shutter, a short lit corridor (what you go into); a gate shows the way on
    const D=6,cl='#e8f2ff';let back=lintel;this.gateAt=[x,z,W]; // (the frame's own centre and width, for the checks)
    if(st!=='gate'&&!L.gate&&!this.seamOut(L)){for(const s of [-1,1])this.box(x+s*(W/2+.15),H/2,z-D/2-.5,.3,H,D,'stone',true,{hp:12}); // (no corridor behind a doorway on a wall you break through, the club's: its walls sealed the way round the glass)
     this.box(x,H+.1,z-D/2-.5,W+.6,.2,D,'stone',true,{hp:12});this.box(x,H/2,z-D-.5,W+.6,H,.3,'stone',true,{hp:12});
      back=this.box(x,H-.05,z-D/2-.5,.25,.06,D-.6,'white',false);this.glowAt(x,H-.8,z-D/2-.5,3,cl,back);this.pool(x,.045,z-D/2-.5,1.8,cl,back,3);} // (the corridor and its strip light, kept inside it: the slit you see through the open half)
    if(st==='door'){const lw=W/2-.05;this.box(x-W/4,H/2-.05,z,lw,H-.1,.12,'metal',true,{hp:10});const a=1.15,hx=x+W/2,cx=hx-Math.cos(a)*lw/2,cz=z-Math.sin(a)*lw/2; // (the left leaf shut, the right swung in on its hinge)
      this.box(cx,H/2-.05,cz,lw,H-.1,.12,'metal',false,{ry:a});this.box(x-W/4+.5,H*.45,z+.08,.06,.5,.06,'dim',false);}
    if(st==='shutter'&&!this.seamOut(L)){for(let y=H*.48;y<H;y+=.24)this.box(x,y+.1,z-.05,W,.2,.1,'metal',true,{hp:6});this.box(x,H+.05,z-.15,W+.3,.35,.4,'metal',false); // (rolled half up: light spilling under it)
      this.attached(posts[0],x,.04,z+.35,W-.2,.02,.5,'white');this.glowAt(x,.3,z+.6,2.2,cl,back);}
    if(st==='gate'){const bars=(x0,x1,zz,ry)=>{for(let i=0;i<=8;i++){const t=i/8,bx=x0+(x1-x0)*t,bz=zz+(ry?(x1-x0)*t*Math.tan(ry):0);this.box(bx,H/2-.1,bz,.07,H-.2,.07,'metal',false);}};
      bars(x-W/2+.1,x-.1,z,0);for(let i=0;i<=8;i++){const t=i/8,l=W/2-.2,a=-1.0;this.box(x+W/2-.1-Math.cos(a)*l*t,H/2-.1,z-Math.sin(a)*l*t,.07,H-.2,.07,'metal',false);} // (one leaf shut, one swung out: the way on through it)
      for(const y of [.5,H-.4])this.box(x-W/4,y,z,W/2-.2,.07,.07,'metal',false);const far=this.box(x+1.5,2.6,z-9,.14,5.2,.14,'metal',false);this.box(x+2.1,5.2,z-9,1.3,.12,.45,'amber',false,{supports:[far]});this.glowAt(x+1.8,3,z-8.5,8,'#ffc47a',far);this.pool(x+1.8,.045,z-8.5,5,'#d89a5c',far);} // (and a lamp of the street beyond, seen through the bars)
    // (no '→ THE NEXT PLACE' over a way out, 2026-11-21: the doorway is lit, a beacon stands over it, and real doors don't name the next level)
    // (the doorway is the light, its frame and the slit through it; the ground in front gets one pool at the threshold, the walls round it stay
    // black: a pool 6 m wide reaching 9 and a glow of 7 m washed the frame, the walls and the floor flat grey-white, HQ 2026-11-02, the strip's far exit)
    this.pool(x,.045,z+.9,1.6,c,lintel,2.6);TownHaze.cone(x,H-.1,z+.4,H-.1,1.2,c,lintel);
    if(!L.gate){const beacon=this.box(x,H+3.4,z,.12,5,.12,'metal',false,{supports:[lintel]});this.box(x,H+6,z,.8,.16,.8,'white',false,{supports:[beacon]});} // (seen from the start, over everything between)
    // each doorway part of its place's own architecture, the rule kept (HQ, 2026-10-30: "the club's service door, the chapel's gate, the street's arch")
    if(st==='gate'){for(const s of [-1,1]){const l=this.box(x+s*(W/2+.3),H+1.3,z,.5,.5,.5,'amber',false,{supports:[posts[s<0?0:1]]});this.glowAt(x+s*(W/2+.3),H+1.2,z+.6,5,'#ffc47a',l);} // (the chapel's gate: lanterns on its posts, a wrought arch over it)
      for(let i=0;i<12;i++){const a=i/12*Math.PI,b=(i+1)/12*Math.PI,R=W/2+.3;this.beam([x+Math.cos(a)*R,H+.9+Math.sin(a)*1.7,z],[x+Math.cos(b)*R,H+.9+Math.sin(b)*1.7,z],.1,'metal',lintel);}}
    if(st==='arch')this.arch(x,0,z+.3,W+5,10,'metal',lintel); // (the street's: one of its own arches over the door)
    if(st==='door')this.sign('EXIT',x+W/2-.6,H+1.2,z+.45,1.3,.45,'#7dffb0',0,false,lintel); // (a service door's green EXIT box)
    return {posts,lintel};
  },
  // ─── The connectors (CS-029 with the seamless lane, docs/SEAMLESS.md §5 and §6.3, stage 4; HQ 2026-11-04) ───
  // The short walks between places that hide a swap (HL2's rule: built into both places, at A's exit and before B's start). Each its own
  // shape, the place's (HQ's thinking room, 2026-11-04: "all seven are the same S-bend between blank grey walls ... Vary them by place"):
  // the club's curtains, the alley's dogleg under the fire escape, through the garage round its shelving, the lane into a house and out
  // its front door, the tunnel's curve, the braces' blast doors, the port's gate hall round its booth and its board; each one's detail at its
  // turn, in the turn's light. Its landmark (where the swap happens) the turn's middle: the play camera (about 5 m behind, 2 to 3 m up,
  // lagging on turns) sees neither opening from anywhere within 6 m of it along the way, nor either place's sky (the seamless lane). Dark
  // to lit by its geometry and its light, never by fog or black (the lifted night, GDD 16.6). connector(kind, x, z, yaw, end) builds it:
  // end 'a' in A's frame starting at A's exit (x, z), 'b' the same piece in B's frame ending at B's start, so the two copies coincide after
  // the rebase; yaw a quarter turn (0: on along -z). It hands back { landmark, out: [x, z, yaw] (B's start), path (its way through, world
  // points), gate (a door on the way, latent and open until the seam locks it behind you: HL2's one-way trigger, co-op's door both push),
  // ext: [x0, x1, z0, z1] (the ground it adds to its place), spots (its people) }. Its walls and roof hold: nothing breaks through to the
  // place it hides
  CONNECT:{
    vestibule:{W:3,out:[0,-14],H:3.4},  // the club's door (hop 3): two curtains, the coat check between them, the bass through the wall
    alley:{W:3.4,out:[9,-21],H:9},      // the club's service exit to Pod Row's corner (hop 4)
    garage:{W:2.6,out:[0,-10],H:3.4}, // Pod Row's roller door into Home (hops 5, and 9 walked back)
    lane:{W:3,out:[4.8,-19],H:7},       // Home's back lane, through the next house, out onto the Scrapyard's fence gap (hops 7 and 8)
    tunnel:{W:4,out:[-20.49,-8.49],H:4}, // the Lower Ring's service tunnel to the Outer Works, curving (hop 16)
    braces:{W:5.2,out:[0,-18],H:4.6},   // the Works' braces onto the Strip, past two blast doors (hop 17)
    gates:{W:3.2,out:[0,-16],H:7},    // the port's gate hall, round its booth and its board (hop 20; the road south is a ride, later)
  },
  connector(kind,x,z,yaw=0,end='a') {
    const C=this.CONNECT[kind],{W,H}=C,q=Math.round(yaw/(Math.PI/2))&3,cs=[1,0,-1,0][q],sn=[0,1,0,-1][q];
    if(end==='b'){const [ou,ov]=C.out;x-=ou*cs+ov*sn;z-=-ou*sn+ov*cs;} // (B's copy: the same piece, placed back from B's start)
    // local (u across, v along: on is -v) to the world, a quarter turn at a time, so every square piece stays square and keeps its edge lines
    const P=(u,v)=>[x+u*cs+v*sn,z-u*sn+v*cs],sw=q&1,hold={hold:true,hp:6};
    const B=(u,y,v,w,h,d,mat,solid=true,o={})=>{const [wx,wz]=P(u,v);return this.box(wx,y,wz,sw?d:w,h,sw?w:d,mat,solid,o);};
    const A=(n,u,y,v,w,h,d,mat)=>{const [wx,wz]=P(u,v);return this.attached(n,wx,y,wz,sw?d:w,h,sw?w:d,mat);};
    const pool=(u,v,r,c,parent,reach)=>{const [wx,wz]=P(u,v);return this.pool(wx,.045,wz,r,c,parent,reach);},glow=(u,y,v,r,c,parent)=>{const [wx,wz]=P(u,v);this.glowAt(wx,y,wz,r,c,parent);};
    const S3=(u,y,v)=>{const [wx,wz]=P(u,v);return [wx,y,wz];},face=[0,Math.PI/2,Math.PI,-Math.PI/2]; // (face[(q+k)&3]: a sign facing local +v, k=1 local +u... as the town's yaw)
    // a box along a local direction (a curve's piece): its length along (du, dv), turned to it in the world
    const R=(u,y,v,du,dv,len,h,thick,mat,solid=true,o={})=>{const [ax,az]=P(u,v),[bx,bz]=P(u+du,v+dv);return this.box(ax,y,az,thick,h,len,mat,solid,{...o,ry:Math.atan2(bx-ax,bz-az)});};
    // the ground (2 m tiles, the town's: the lifted floor lifts them), a roof, a wall run (2.5 m panels); all square to the piece
    const floor=(u0,u1,v0,v1)=>{const nu=Math.max(1,Math.round((u1-u0)/2)),nv=Math.max(1,Math.round((v0-v1)/2));for(let i=0;i<nu;i++)for(let j=0;j<nv;j++)B(u0+(i+.5)*(u1-u0)/nu,-.29,v0-(j+.5)*(v0-v1)/nv,(u1-u0)/nu-.02,.6,(v0-v1)/nv-.02,'pave',true,{hp:5,ground:true,seam:true});};
    const roof=(u0,u1,v0,v1,y=H)=>{const nu=Math.max(1,Math.round((u1-u0)/3)),nv=Math.max(1,Math.round((v0-v1)/3));for(let i=0;i<nu;i++)for(let j=0;j<nv;j++)B(u0+(i+.5)*(u1-u0)/nu,y+.12,v0-(j+.5)*(v0-v1)/nv,(u1-u0)/nu,.24,(v0-v1)/nv,'dark',true,hold);};
    const walls=[],run=(u0,v0,u1,v1,mat='stone',h=H)=>{const L=Math.hypot(u1-u0,v1-v0),n=Math.max(1,Math.round(L/2.5)),al=Math.abs(u1-u0)>Math.abs(v1-v0);for(let i=0;i<n;i++){const t=(i+.5)/n;walls.push(B(u0+(u1-u0)*t,h/2,v0+(v1-v0)*t,al?L/n-.02:.35,h,al?.35:L/n-.02,mat,true,hold));}};
    const box4=(u0,u1,v0,v1,mat,gapA,gapB,h=H)=>{ // a room's four walls, a gap in its near (v0) and far (v1) wall: [from, to] across
      if(gapA){run(u0,v0,gapA[0],v0,mat,h);run(gapA[1],v0,u1,v0,mat,h);}else run(u0,v0,u1,v0,mat,h);if(gapB){run(u0,v1,gapB[0],v1,mat,h);run(gapB[1],v1,u1,v1,mat,h);}else run(u0,v1,u1,v1,mat,h);run(u0,v0,u0,v1,mat,h);run(u1,v0,u1,v1,mat,h);};
    const door=(u,v,w)=>{const g=B(u,H/2-.2,v,w-.1,Math.min(H-.4,3),.14,'dark',true,{latent:true,hold:true,hp:9});g.alive=false;g.b.off=true;return g;};
    const spots=[];let path,lm,gate;
    if(kind==='vestibule'){
      // the club's door: a narrow room behind it, two heavy curtains from alternate sides (the dogleg is cloth); between them the coat
      // check (others' coats only: their suits go back on at the bar, HQ) in its one lamp, the bouncer by the second curtain, the bass
      // through the wall (spots.bass); the far curtain's gap lit pink from the floor beyond
      floor(-2.6,2.6,0,-14);roof(-2.6,2.6,0,-14);box4(-2.6,2.6,0,-14,'dark',[-1.5,1.5],[-1.5,1.5]);
      for(const [v,u0,u1] of [[-4.5,-2.6,1.2],[-9.5,-1.2,2.6]])for(let u=u0;u<u1-.01;u+=.6){const c=B(u+.3,H/2,v+((u*7)%2?.06:-.06),.58,H-.05,.1,'dark',true,hold);if(Math.abs(u-u1+.6)<.01||Math.abs(u-u0)<.01)A(c,u+.3,.1,v,.5,.03,.12,'rose');}
      const cc=B(-2.15,.55,-7,.8,1.1,2.4,'dark');A(cc,-2.1,1.13,-7,.6,.04,2.2,'dim');A(cc,-2.1,1.2,-6.2,.06,.12,.06,'amber');pool(-1.4,-6.6,1.3,'#ffcf86',cc,2.6);
      const rack=B(-2.45,2.1,-7,.05,.05,2.4,'metal',false);for(let i=0;i<6;i++)A(rack,-2.45,1.6,-8+i*.4,.08,.9,.3,'dark');
      for(const v of [-1,-3.6]){const s=B(-1,.5,v,.08,1,.08,'metal');A(s,-1,1.02,v,.14,.05,.14,'amber');}B(-1,.88,-2.3,.03,.03,2.6,'rose',false);
      spots.push({who:'bouncer',at:P(-1.8,-9),yaw:yaw+Math.PI/2});spots.bass=P(2.6,-12);
      const pk=B(0,.03,-12.6,2.6,.04,1.2,'rose',false);pool(0,-12.6,1.6,'#f18b9a',pk,3);glow(-1.8,1.2,-11.6,2.6,'#f18b9a',pk);
      path=[[0,0],[0,-2.5],[1.9,-4.5],[0,-7],[-1.9,-9.5],[0,-12],[0,-14]];lm=[0,-7];gate=door(0,-1.2,3);
    }
    if(kind==='alley'){
      // behind the club: a dogleg between its back wall and the next block, the fire escape across the turn overhead (the alley's roof),
      // bins and a back door's caged bulb at the turn; at its end the corner, lit, where "they turn a corner straight into a few friends"
      const w2=W/2;floor(-w2,w2,0,-10-w2);floor(-w2,9+w2,-10+w2,-10-w2);floor(9-w2,9+w2,-10,-21);
      run(-w2,0,-w2,-10-w2);run(-w2,-10-w2,9-w2,-10-w2);run(9-w2,-10-w2,9-w2,-21);run(9+w2,-21,9+w2,-10+w2);run(9+w2,-10+w2,w2,-10+w2);run(w2,-10+w2,w2,0);
      roof(-w2,9+w2,-10+w2,-10-w2,H);for(let i=0;i<3;i++){const y=2.8*(i+1),d=B(4.5,y,-10+w2+.6,6,.12,1.2,'metal',false);A(d,4.5,y+.5,-10+w2+1.1,6,.05,.05,'metal');}
      for(const u of [1.4,3.2])B(u,.55,-10-w2+.55,1.5,1.1,.9,'metal');const bd=B(6.2,1.2,-10+w2-.05,1.2,2.4,.1,'dark');A(bd,6.2,2.7,-10+w2-.2,.14,.14,.14,'amber');pool(6.2,-10,1.7,'#ffc47a',bd,3);
      const lamp=B(9,4.6,-19.5,.4,.2,.4,'metal',false);A(lamp,9,4.48,-19.5,.3,.03,.3,'amber');pool(9,-20,2.2,'#ffc47a',lamp,3.6);
      for(const [du,dv,a] of [[-.9,.4,2.6],[.6,-.3,3.6],[1.3,.7,4.4]])spots.push({who:'friend',at:P(9+du,-20.5+dv),yaw:yaw+a});
      path=[[0,0],[0,-10],[9,-10],[9,-21]];lm=[4.5,-10];gate=door(0,-8.5,W);
    }
    if(kind==='garage'){
      // through the garage: in at its door, round the end of the shelving wall that splits it, back along it to the house door behind the
      // roller door; the workbench at the turn with one lamp left on, the bike's bay beside the way in
      floor(-1.6,8.6,0,-10);roof(-1.6,8.6,0,-10);box4(-1.6,8.6,0,-10,'metal',[-1.3,1.3],[-1.3,1.3]);
      for(let u=-1.6;u<6;u+=1.9){const s=B(u+.95,1.4,-5,1.86,2.8,.6,'dark',true,hold);for(const y of [.8,1.6,2.4])A(s,u+.95,y,-4.68,1.7,.04,.04,'metal');}
      const bench=B(7.9,.5,-3,1.2,1,2.4,'dark');A(bench,7.6,1.05,-3.6,.12,.18,.12,'amber');pool(6.8,-3.6,1.4,'#ffcf86',bench,2.8);
      // (two tall cabinets, one by each door, so the turn sees neither: the garage's tool lockers)
      for(const [v0,v1] of [[0,-2.4],[-7.7,-10]]){const c=B(3,1.6,(v0+v1)/2,.6,3.2,Math.abs(v1-v0),'dark',true,hold);A(c,3.32,1.6,(v0+v1)/2,.03,2.8,.03,'metal');}
      spots.push({who:'bike',at:P(5.2,-1.6),yaw:yaw+Math.PI/2});
      const hd=B(0,1.1,-9.9,1.8,2.2,.1,'dark',false);A(hd,0,.04,-9.75,1.6,.04,.12,'amber');pool(0,-9,1.5,'#ffcf86',hd,2.8);
      path=[[0,0],[0,-3.6],[7.2,-3.6],[7.2,-6.5],[0,-6.5],[0,-10]];lm=[7.2,-5];gate=door(0,-.6,2.6);
    }
    if(kind==='lane'){
      // the back lane between fences, then through the house that fills its end (its back door, the hall's turn, the front door): their
      // sandbox's overflow leant on the fence (a wheel, an old door); in the hall, the neighbours' coats and a shoe rack in a ceiling lamp
      floor(-1.5,1.5,0,-8);run(-1.5,0,-1.5,-8,'metal');run(1.5,0,1.5,-8,'metal');
      floor(-2.5,7,-8,-17);roof(-2.5,7,-8,-17,3.4);box4(-2.5,7,-8,-17,'cream',[-1.2,1.2],[3.4,6.2],7);run(-2.5,-12.5,3,-12.5,'cream',3.4);
      floor(3.4,6.2,-17,-19);run(3.4,-17,3.4,-19,'metal');run(6.2,-17,6.2,-19,'metal');
      B(-1.3,.7,-4,.1,1.4,1.4,'copper',false,{rz:.1});B(0,.45,-7.6,.9,.9,.18,'dark',false);
      const ce=B(4.8,3.3,-10.5,.4,.08,.4,'metal',false);A(ce,4.8,3.24,-10.5,.3,.03,.3,'amber');pool(4.8,-10.5,1.6,'#ffcf86',ce,3);
      for(let i=0;i<4;i++)B(6.75,1.5,-9+i*.5,.12,1.1,.35,'dark',false);B(6.6,.2,-11.6,.6,.4,1.2,'dark');
      const fl=B(4.8,6.4,-19.6,.22,1.6,.22,'metal',false);A(fl,4.8,7.3,-19.6,.8,.3,.5,'white');pool(4.8,-18.2,2,'#ffe8c4',fl,3.6);
      path=[[0,0],[0,-10.5],[4.8,-10.5],[4.8,-19]];lm=[3,-10.5];gate=door(0,-8.2,2.4);
    }
    if(kind==='tunnel'){
      // the service tunnel curving away: two 135-degree turns of 6 m (the inner wall hides each end), its pipes along the outer wall,
      // caged bulbs, and at the bend between the turns the hatch marked BRACE ACCESS in the one warm light
      const Rr=6,pts=[];let px=0,pv=0,h=Math.PI;for(const turn of [1,-1])for(let i=0;i<18;i++){const a=turn*(Math.PI*.75)/18,nh=h+a,L=2*Rr*Math.sin(Math.abs(a)/2),mh=h+a/2,du=Math.sin(mh)*L,dv=Math.cos(mh)*L;pts.push([px,pv,du,dv,L]);px+=du;pv+=dv;h=nh;}
      // (a turned box collides as an unturned one, so the curve's pieces are drawn turned and not solid; what you stand on, walk into and
      // see the sky past is square: its floor and roof one slab each over its ground, its walls a column every half metre along the curve)
      for(const [u,v,du,dv,L] of pts){const nu=-dv/L,nv=du/L,cu=u+du/2,cv=v+dv/2;R(cu,-.29,cv,du,dv,L+.08,.6,W,'pave',false,{hp:5,ground:true,seam:true});R(cu,H+.12,cv,du,dv,L+.08,.24,W+.7,'dark',false,hold);
        for(const s of [-1,1])walls.push(R(cu+nu*s*(W/2+.18),H/2,cv+nv*s*(W/2+.18),du,dv,L+.1,H,.35,'stone',false,hold));
        for(const s of [-1,1])for(const t of [0,.5,1]){const [wx,wz]=P(u+du*t+nu*s*(W/2+.25),v+dv*t+nv*s*(W/2+.25));World.box({x0:wx-.3,x1:wx+.3,z0:wz-.3,z1:wz+.3,y0:0,y1:H});}}
      {let a0=1e9,a1=-1e9,c0=1e9,c1=-1e9;for(const [u,v] of pts){const [wx,wz]=P(u,v);a0=Math.min(a0,wx);a1=Math.max(a1,wx);c0=Math.min(c0,wz);c1=Math.max(c1,wz);}const m=W/2+.6;
        World.box({x0:a0-m,x1:a1+m,z0:c0-m,z1:c1+m,y0:-.6,y1:0});World.box({x0:a0-m,x1:a1+m,z0:c0-m,z1:c1+m,y0:H,y1:H+.24});}
      for(const k of [8,26]){const [u,v,du,dv,L]=pts[k],nu=-dv/L,nv=du/L;R(u+nu*(W/2-.3),H-.5,v+nv*(W/2-.3),du,dv,L*3,.18,.18,'copper',false);}
      const [mu,mv]=[px/2,pv/2];for(const k of [5,30]){const [u,v]=pts[k];const b=B(u,H-.12,v,.2,.14,.2,'metal',false);A(b,u,H-.22,v,.12,.06,.12,'amber');pool(u,v,1.3,'#ffc47a',b,2.4);}
      const hb=B(mu,H-.12,mv,.2,.14,.2,'metal',false);A(hb,mu,H-.22,mv,.12,.06,.12,'amber');pool(mu,mv,1.8,'#ffc47a',hb,3.2);
      spots.hatch=P(mu,mv);path=[[0,0],...pts.map(([u,v,du,dv])=>[u+du,v+dv])];lm=[mu,mv];gate=door(0,-1.2,W);
    }
    if(kind==='braces'){
      // the braces' way out: straight, the Works' copper ribs every two metres (silent: the finale's "every brace, every two metres"), two
      // blast doors left half shut from alternate sides; between them a gap in the shielding where the Heart's light comes through
      floor(-2.6,2.6,0,-18);roof(-2.6,2.6,0,-18);box4(-2.6,2.6,0,-18,'copper',[-2.2,2.2],[-2.2,2.2]);
      for(let v=-1;v>-18;v-=2)for(const s of [-1,1])B(s*2.42,H/2,v,.3,H,.3,'copper',true,{hp:7,hold:true});
      for(const [v,u0,u1] of [[-5.5,-2.6,.8],[-12.5,-.8,2.6]]){const d=B((u0+u1)/2,H/2,v,u1-u0,H,.5,'metal',true,hold);A(d,(u0+u1)/2,.6,v+.27,u1-u0-.2,.08,.04,'amber');}
      const gap=B(-2.2,2.4,-9,.05,3,.3,'white',false);glow(-1.6,2,-9,3.2,'#ff9a4a',gap);pool(-.8,-9,1.6,'#ff9a4a',gap,3);
      path=[[0,0],[0,-3.5],[1.55,-5.5],[0,-9],[-1.55,-12.5],[0,-15],[0,-18]];lm=[0,-9];gate=door(0,-1.6,4.4);
    }
    if(kind==='gates'){
      // the port's gate hall: in through the gates, round the security booth from the left, the queue barriers' lanes between it and the
      // departures board's wall from the right (still saying ALL DEPARTURES SUSPENDED, a luggage cart left by it), out through the far gate
      floor(-6,6,0,-16);roof(-6,6,0,-16);box4(-6,6,0,-16,'stone',[-1.6,1.6],[-1.6,1.6]);
      const bo=B(-1.7,2.2,-5,8.6,4.4,2.4,'dark',true,hold);A(bo,-1.7,4.6,-3.78,8,.3,.05,'dim');
      const wl=B(1.7,H/2,-11,8.6,H,.6,'dark',true,hold);this.sign('ALL DEPARTURES SUSPENDED',...S3(1.7,4.4,-10.68),6,.8,'#ff8f6a',face[q],false,wl);
      for(let i=0;i<3;i++){const v=-7.2-i*.8;for(let u=-3.6;u<3.7;u+=1.2){const p=B(u,.5,v,.06,1,.06,'metal',false);A(p,u,1,v,.12,.04,.12,'amber');}}
      const cart=B(4.6,.45,-9.6,1.6,.5,.9,'metal');A(cart,4.6,.85,-9.6,1.1,.4,.7,'dark');const hl=B(0,6.7,-8,.4,.16,.4,'metal',false);A(hl,0,6.6,-8,.3,.03,.3,'amber');pool(0,-8,2.4,'#ffcf86',hl,4.2);
      path=[[0,0],[0,-2],[4.4,-5],[4.4,-6.6],[-4.4,-9.4],[-4.4,-11],[0,-14],[0,-16]];lm=[0,-8];gate=door(0,-.6,3.2);
    }
    // (the town's props kept off it and its mouths: furnish read the yard's floor and left barrels in the doorway)
    const all=path.map(([u,v])=>P(u,v));let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const n of walls){x0=Math.min(x0,n.b.x0);x1=Math.max(x1,n.b.x1);z0=Math.min(z0,n.b.z0);z1=Math.max(z1,n.b.z1);}
    for(const [ax,az] of all){x0=Math.min(x0,ax-.5);x1=Math.max(x1,ax+.5);z0=Math.min(z0,az-.5);z1=Math.max(z1,az+.5);}
    (this.moveClear||(this.moveClear=[])).push([x0-3,x1+3,z0-3,z1+3]);
    // dark to lit: a low light just inside A's mouth (the turn has its own, B's mouth the next place's)
    pool(0,-1,1.1,'#c8a070',walls[0],2);
    const [ox,oz]=P(...C.out);return {landmark:P(...lm),out:[ox,oz,yaw],path:all,gate,ext:[x0,x1,z0,z1],spots};
  },
  // a working floodlight: pole, head, the light it throws (the line's checkpoints, the port's pads)
  flood(x,z,h=7,color='white',r=9,parent=null) {const p=this.box(x,h/2,z,.22,h,.22,'metal',true,{hp:3,supports:parent?[parent]:[]});this.attached(p,x,h,z,.9,.3,.5,'metal');this.attached(p,x,h-.2,z,.7,.06,.36,color);this.pool(x,.045,z,r,this.colors[color],p);TownHaze.cone(x,h-.25,z,h-.25,r*.55,this.colors[color],p,this.lights[this.lights.length-1]);return p;},
  // The Heart, near: the micro black hole is never drawn (LORE 22, PROJECT0: "fed matter and wrapped in radiators"); what shows is the plant,
  // heart.js. s scales the wash's height.
  core(x,z,s=1,glow=true) {
    // the plant at the place's own distance (heart.js), and its warm wash over the place (the ring and fins read as a sun or a gear, HQ 2026-10-29)
    Heart.place(this.G,x,z,this.L.id);if(glow)this.glowAt(x,45*s,z,Math.hypot(x,z)*1.45,'#ff9f55',this.box(x,-5,z,.1,.1,.1,'dark',false));
  },

  worksNight(G,L) {
    // "Service tunnels in the reactor's outer shielding: warm, humming, the Heart's light through the gaps." The braces every two metres
    // are the rhythm (lit edges in the dark); the light is the Heart's, through the gaps in the inner (east) shielding, and the crews' lamps.
    const bars=[];for(let z=-70;z<72;z+=2)for(const side of [-1,1]){
      const gap=side>0&&((z+70)%12===6), brace=this.box(side*12,5,z,.45,10,.3,'copper',true,{hp:7});this.box(side*10,9,z,.6,.6,1.9,'copper',true,{supports:[brace]});
      if(gap){this.box(side*12.9,5,z+1,.08,8.6,.5,'white',false);this.glowAt(side*11.2,1.5,z+1,8,'#ff8a3a',brace);bars.push(z+1);continue;} // (a gap: the Heart's light, a slit in the dark)
      this.box(side*12.3,5,z+1,.25,9,1.65,'metal',true,{hp:2});
    }
    for(const side of [-1,1])for(let z=-69;z<72;z+=6){const p=this.box(side*12.6,14,z,.5,8,5.9,'dark',false);this.beam([-12.6,18,z],[12.6,18,z],.3,'copper',p);}
    for(let z=-66;z<68;z+=12){this.arch(0,0,z,24,12,'metal');const f=this.deck(0,5,z,24,3);for(const k of [-1,1])this.rail(0,5,z+k*1.5,24,'x',f[0]);}
    for(const side of [-1,1])this.deck(side*9,5,0,5,138,'metal');this.stairs(-5,60.5,3,10,5);this.stairs(5,-48.5,3,10,5,0,1); // (beside the walkways, between two crossings, arriving on one, clear of the exit's sign: under a walkway they stopped a body 1.6 m short, FB-1152)
    for(const z of [35,0,-35]){this.vessel(7,0,z);this.box(-6,1,z,4,2,3,'metal');}
    // the way on above (the story lane, 2026-10-30, CS-032: the charged jump and big air given at the works' arrival, a reason to use them in the
    // first minute): a crews' gantry hung from the roof beams 12 m up, its start 2.5 m past the first crossing (5 m: the stairs take you there),
    // too high for a plain double jump and a mantle from it (11.1 m), not for a charged one; it runs 28 m toward her marks and ends short of
    // them, a drop back to the floor before the scorch; its edges lit warm, read from the start
    {const gx=-2.8,gy=12,z0=50,z1=22,hang=this.box(gx,18,(z0+z1)/2,2.4,.2,z0-z1,'dark',false),gd=this.deck(gx,gy,(z0+z1)/2,2.4,z0-z1,'metal',[hang]); // (hung: no posts from the floor to climb)
     for(let z=z0;z>=z1;z-=7)for(const s of [-1,1])this.beam([gx+s*1.15,gy,z],[gx+s*1.15,18,z],.05,'dark',gd[0]);
      for(const s of [-1,1])this.attached(gd[0],gx+s*1.22,gy-.18,(z0+z1)/2,.04,.06,z0-z1,'amber');this.glowAt(gx,gy+1,z0-2,6,'#ffb066',gd[0]);this.glowAt(gx,gy+1,z1+3,6,'#ffb066',gd[0]);
      const rod=this.box(-.5,11.6,z0+7,.06,12.8,.06,'amber',false,{supports:[hang]});this.sign('CREW WAY  ↑',-.5,5.2,z0+7,3,.75,'#ffb066',0,false,rod);this.glowAt(-.5,5,z0+8,5,'#ffb066',rod);} // (its sign hung from the roof before the first crossing, 5.2 m up, clear of the stairs: in the start's frame, the gantry itself above it, the crossing hid it further on)
    // the salvage crews' bay: cut segments stacked, the cutting rig, two work lamps (blue-white, the only cold light down here)
    for(const [x,z] of [[-7,24],[-6.5,-14]]){for(let i=0;i<3;i++)this.box(x+(i%2)*.4,.35+i*.7,z,3.6-i*.5,.7,1.6,i%2?'copper':'metal',true,{hp:3});const l=this.box(x+2.4,1.4,z+1.6,.14,2.8,.14,'metal',true,{hp:2});this.attached(l,x+2.4,2.8,z+1.6,.5,.07,.3,'white');this.pool(x+2,.045,z+1,4.5,'#cfe6ff',l);}
    // her first bad cut, on the west shielding where the story's camera stands; the seam she lays her hand on, beside it
    this.beam([-11.95,1.1,12.2],[-11.95,1.9,13.8],.05,'dim');this.box(-11.92,1.5,14.4,.04,.8,.04,'amber',false); // (at face and shoulder height, where a hand rests on them: the story lane, 2026-10-29)
    this.sign('OUTER SHIELDING / SALVAGE 04',0,8,50,19,1.4,'#c99a62');this.sign('RETIRED SEGMENTS / ISOLATED',0,7,-24,19,1.2,'#c99a62');{const sb=this.box(-11.97,2.45,13.7,.06,.8,4.7,'dark',false),sg=this.sign('BRACES EVERY 2 m',-11.9,2.45,13.7,4.6,.7,'#a87a4a',Math.PI/2,false,sb),b=sg.b,cx=(b.x0+b.x1)/2,cz=(b.z0+b.z1)/2,hw=(b.x1-b.x0)/2,hd=(b.z1-b.z0)/2;b.x0=cx-hd;b.x1=cx+hd;b.z0=cz-hw;b.z1=cz+hw;} // (on the west shielding over her marks, on a plate, no posts: hung across the tunnel at 3 m it stood in the camera behind you at the seam, its post between the two of them in the shot, the playthrough lane and HQ 2026-11-01; its box turned with it, add() boxes a plane unturned)
    this.core(70,-10,1.3); // (the Heart beyond the east shielding: its crown over the wall, its light through the gaps)
    // the Heart's light through each gap laid across the tunnel's floor, warm, fading toward the west wall (the art lane, 2026-11-09; the
    // brief: "The storyboard says 'warm, humming, the Heart's light through the gaps'. The frames are cool blue slate")
    {const t=this.shaft();for(const z of bars)this.panel(1,.04,z,1.6,22,-Math.PI/2,-Math.PI/2,'#a8582a',t,true);}
  },
  stripNight(G,L) {
    // "Hotel towers dark, heart-shaped pools frozen solid, a faded sign over all of it: LOVE TOWN." Dead twenty years: no window lit, the
    // street lamps out but three, the pools' underwater lamps still burning under the ice, the sign's tubes dead, catching the Heart.
    for(let i=0;i<5;i++)for(const side of [-1,1]){const x=side*(28+i%2*5),z=51-i*30;this.tower(x,z,17,21,8.4+(i%3)*8.4,'','cream',false,.55);}
    this.sign('HONEYMOON SUITES',-28,3.3,61.8,15,1.1,'#5b4038');this.sign('HOTEL / CLOSED',-28,3.3,1.8,15,1.1,'#5b4038');this.sign('HOTEL / CLOSED',28,3.3,1.8,15,1.1,'#4a3a38');
    for(const z of [30,-32]){this.sign('POOL / CLOSED',-12,1,z+9,4,.6,'#6f8a92');this.pool(0,-5.94,z,10,'#68abc3');const rim=this.box(0,.02,z+9.5,.1,.04,.1,'dark',false);this.glowAt(0,-.6,z,13,'#3fa7c4',rim);this.glowAt(0,-.6,z-6,8,'#5ac0d8',rim);}
    for(let z=-80;z<90;z+=23)for(const x of [-11,11]){const working=(z===-11&&x<0)||(z===35&&x>0)||(z===81&&x<0);if(working)this.lamp(x,z,5.4,'amber');else{const p=this.box(x,2.7,z,.18,5.4,.18,'metal',true,{hp:2});this.attached(p,x+.7,5.4,z,1.7,.16,.55,'metal');}}
    for(const z of [60,0,-60])this.bridge(0,8.4,z,44,4);
    for(const side of [-1,1]){this.stairs(side*15,76,5,15,8.4);for(const z of [37,-23,-65]){this.deck(side*16,8.4,z,8,21,'cream');this.box(side*20,5,z,.4,10,16,'metal');}}
    const p1=this.box(-20,9,66,.6,18,.6,'copper'),p2=this.box(20,9,66,.6,18,.6,'copper');const sign=this.sign('LOVE TOWN',0,16,66,35,4,'#6e4440');sign.supports=[p1,p2];p1.children.push(sign);p2.children.push(sign);
    // "A second Playground, made of ruins" (the Storyboard, Day 3 03:00; HQ, FB-1165): the old monorail down the middle of the strip, its
    // track fallen in one span, the anchors between the two rows of towers (the hook bites any solid box inside 25 m: movement.js updateAim;
    // from the decks, the track, the bridges and the towers' faces every next anchor is 12 to 20 m off). The promenade under it stays open
    // ground for the Counter tiers, the frozen pools with it.
    const py=[45,15,-15,-50].map(z=>{const p=this.box(0,6,z,1.2,12,1.2,'stone',true,{hp:8});this.box(0,11,z,6,.6,1.6,'metal',true,{supports:[p],hp:6});return p;});
    const track=(z0,z1,ps)=>this.box(0,11.95,(z0+z1)/2,4,1.5,Math.abs(z1-z0),'metal',true,{supports:ps,hp:6}); // (a deep girder and its walkway, 4 m: its sides the lip the hook pulls you up and over)
    const tn=track(47,13,[py[0],py[1]]);track(17,7,[py[1]]);const ts=track(-13,-52,[py[2],py[3]]);this.beam([.4,12,-13.5],[1.2,.6,-3],1.2,'metal',py[2]); // (the span between 7 and -13 down on the paving)
    // the old line's boards over the track, where the approved grapple lands a body (HQ, 2026-10-30: "boards or beams above and a little beyond
    // the landing ... A point the swing flings you past is moved, never the grapple"): 2.5 m over the track, clear of a head, 2.5 m past its near
    // edge; bitten from the bridge at z 60 and from the hotel decks either side, each landed by keys (dev/scenarios/strip-bite.js)
    const board=(id,x,z,alongX,yaw,text,on)=>{const y=12.7+2.5,b=this.box(x,y+.75,z,alongX?3:.3,1.5,alongX?.3:3,'dark',true,{hp:6,bite:id,supports:[on]});
      for(const e of [-1,1])this.box(alongX?x+e*1.4:x,13.95,alongX?z:z+e*1.4,.12,2.5,.12,'metal',false,{supports:[b]});
      const sg=this.sign(text,x+(alongX?0:Math.sin(yaw)*.17),y+.75,z+(alongX?Math.cos(yaw)*.17:0),2.7,1.1,'#7a5548',yaw,false,b);sg.bite=id;};
    board('bridge_track',0,44.5,true,0,'LOVE TOWN MONORAIL',tn);board('deck_track',-.5,28,false,Math.PI/2,'HEART POOLS',tn);board('deck_track_w',.5,-28,false,-Math.PI/2,'HOTEL ROW',ts);
    // the tunnels' far exit, where they come out of the works (the story lane, 2026-10-29): the service tunnel's mouth at the strip's north end,
    // the works' amber still burning inside it
    const mw=[-1,1].map(side=>this.box(side*4.4,2.9,90.5,.8,5.8,7,'stone',true,{hp:8}));this.box(0,6.1,90.5,9.6,.6,7,'stone',true,{supports:mw,hp:8});this.box(0,2.9,94,8,5.8,.4,'dark',true);
    const lintel=this.box(0,6.6,86.9,10.4,1,.4,'stone',true,{supports:mw,hp:8});this.sign('SERVICE TUNNEL 4 / OUTER WORKS',0,6.6,86.65,8.6,.75,'#7a5e48',0,false,lintel);
    const tl=this.box(0,5.7,90.5,.12,.06,6.4,'amber',false,{supports:[lintel]});this.glowAt(0,4.6,89.5,6,'#ff9a50',tl);this.pool(0,.045,87.5,4,'#c88a58',tl);
    this.core(-70,-175,1.1);
    // the reactor district past the strip's south end (the art lane, 2026-11-09): dark blocks, and at 06:00 its day shift (TownArt.hour's
    // 06:00 to 18:30) coming on, the hour told inside the place: their windows lit, two work floods at the strip's south end and the district's
    // glow over it pooling on the asphalt, between the broadcast at 05:30 and the wave at 06:17
    {const g=this.during(21600,66600),win=[];for(let i=0;i<9;i++){const x=-48+i*12,h=10+(i*7%4)*4,z=-106-(i%3)*4;this.box(x,h/2,z,10,h,8,'dark',false);
        for(let y=3;y<h-1;y+=2.2)for(let c=-1;c<=1;c++){const v=Math.sin((i*13+y*7+c*3)*12.9898)*43758.5;if(v-Math.floor(v)<.45)win.push([x+c*3,y,z+4.05,1.6,.9,.04]);}}
      this.timedMesh(g,this.glowBoxes(win,'#b9c9dc'));
      for(const x of [-16,16]){const m=this.box(x,4,-76,.22,8,.22,'metal',true,{hp:3});this.attached(m,x,8,-76,.9,.3,.5,'metal');this.timedMesh(g,this.panel(x,7.78,-76,.7,.36,Math.PI/2,0,'#eef4fb'));this.glowAt(x,6.5,-74,13,'#c8d6e6',g.p);}
      this.glowAt(0,9,-92,16,'#a9bccf',g.p);}
  },
  portNight(G,L) {
    // "The spaceport, grounded under quarantine": the hall on its night power (one tube in three), the seats empty, the gates shut red,
    // the departure board the brightest thing in it, and through the west glass the grounded ships on their pads under floodlights.
    const pane=this.palette.pane;pane.transparent=true;pane.opacity=.07;pane.depthWrite=false; // (the west glass you see the ships through; its frames read by the edge lines)
    for(const side of [-1,1])for(let z=-48;z<50;z+=8){const p=this.box(side*31,7,z,.5,14,.6,'cream',true,{hp:5});this.box(side*31,6,z+4,.2,11,7.7,side<0?'pane':'glass',true,{hp:1});if((z+48)%24===0)this.attached(p,side*30.65,7,z,.06,12,.1,'blue');}
    for(let z=-44;z<48;z+=12)this.arch(0,0,z,62,17,'cream');
    for(const side of [-1,1]){const deck=this.deck(side*24,5.4,0,12,85,'metal');this.rail(side*18,5.4,0,83,'z',deck[0]);this.stairs(side*24,49.5,7,14,5.4);} // (arriving at the deck's end, not under it: FB-1152)
    this.bridge(0,5.4,-33,48,6);
    // (the seats near black, read by their edges: copper and cream lit by the kiosk were the lounge's brightest planes, tan and flat; HQ 2026-11-02)
    for(const side of [-1,1])for(const z of [24,13,2,-9])for(let i=0;i<5;i++){const n=this.box(side*(13+i*2),.5,z,1.65,.25,1.2,'dark');this.attached(n,side*(13+i*2),1,z-.5,1.65,1,.15,'dark');}
    // the lounge's light: a kiosk still on over the west seats, where Rafe waits; a vending glow on the east. Each a small bright face and a
    // little light at its foot (a 2 m lightbox and a pool reaching 11 m blew out a quarter of the fight's frame, HQ 2026-11-02)
    const kiosk=this.box(-9,1.2,16,2.4,2.4,1.4,'metal');this.attached(kiosk,-9,2.1,16.72,1.1,.3,.04,'dim');this.pool(-9.4,.045,18.3,1.3,'#ffd9a8',kiosk,2.3);
    // Rafe's seat the one warm place in the dark hall ("Rafe sits alone"; HQ 2026-11-02: the eye goes to him at 12:14): a ceiling spot hung over
    // it, a 2 m pool and a narrow cone, the other seats left dark
    {const rod=this.box(-15,6.6,13.6,.05,4.4,.05,'metal',false),head=this.box(-15,4.35,13.6,.32,.14,.32,'metal',false,{supports:[rod]});this.attached(head,-15,4.27,13.6,.22,.02,.22,'amber');this.pool(-15,.045,14.5,1.5,'#ffc47a',head,3.8);this.glowAt(-15,1.5,13.9,2.2,'#ffc47a',head);this.glowAt(-15,.9,14.6,2.4,'#ffc47a',head);TownHaze.cone(-15,4.25,13.6,4.2,.55,'#ffc47a',head,this.lights[this.lights.length-1]);}
    const vend=this.box(9.5,1.1,-3,1.2,2.2,.9,'metal');this.attached(vend,9.5,1.3,-2.53,.6,1.1,.04,'blue');this.pool(9.5,.045,-1.9,1.2,'#7adae6',vend,2.4);
    // the board: every line suspended
    const board=this.sign('TOMBAUGH / DEPARTURES',0,11,29,29,2.2);this.glowAt(0,9.5,27.5,11,'#b06a4a',board); // (the board a light up high, the polished floor's mirror has something to hold: the art lane, 2026-11-09; a notch down after the first hour's run, and no pool under it: at 16 m and full, with a 7 m pool, it lifted the floor under it to 49% mean, the route's brightest, out of family; a board 11 m up throws no hot spot, and the floor mirror carries it now)
    [['07:40  MARS / ARES PORT','SUSPENDED'],['09:15  EUROPA','SUSPENDED'],['11:00  EARTH / LUNA RELAY','SUSPENDED'],['12:30  MARS / ARES PORT','SUSPENDED']].forEach(([a,b],i)=>{this.sign(a+'   '+b,0,8.9-i*.95,29.05,22,.8,i===3?'#ffd9a0':'#ff8a6a',0,false,board);});
    {const sus=this.sign('GATES 01 – 02',0,10,-34,9,1,'#ffb08a'); // (the hall's own header: the board at the other end already says every flight is suspended, 2026-11-21)
    this.glowAt(0,9.5,-32.5,14,'#ffb08a',sus);}this.sign('12:16',0,6.6,-33,7,1.3,'#ffe0ba',0,true);
    for(const side of [-1,1]){this.arch(side*21,0,-47,12,8,'cream');this.sign(side<0?'01 / EARTH':'02 / MARS',side*21,7,-46,12,1);const sh=this.box(side*21,2.6,-47.4,10.6,5.2,.3,'metal',true,{hp:6});this.attached(sh,side*21,5.4,-47.2,10.6,.12,.12,'red');this.sign('GATE CLOSED',side*21,2.4,-47.2,6,.7,'#ff6a5a',0,false,sh);this.pool(side*21,.045,-45,6,'#ff5a46',sh);}
    // the grounded ships, outside the west glass: long hulls on their pads, beacons red, the pads' floods white
    for(const [z,yaw] of [[18,.15],[-24,-.1]]){
      this.cyl(-56,5,z,5,38,'metal',false,{rx:Math.PI/2,ry:yaw});this.box(-56,5,z,26,.6,9,'dark',false,{ry:yaw});this.box(-56,9.6,z+8,3,2.4,6,'dark',false,{ry:yaw});
      for(const dx of [-13,13])this.box(-56+dx,5.6,z,.3,.3,.3,'red',false);this.box(-56,10.9,z+10,2.2,.12,.12,'white',false);
      for(const dz of [-10,10])this.flood(-46.5,z+dz,12,'white',7);
    }
    this.core(-60,-200,1,false); // (indoors: the hall is lit by its own night power, the Heart only seen through the glass)
    // the polished floor's mirror (the art lane, 2026-11-09, HQ's carried note: "the port's floor mirror"; the shader mirrors point lights
    // only, narrowly, so the boards' faces never reached the floor): each board's face laid on the floor where a mirror shows it from the
    // camera, found each frame from where the camera is (the board's lines reflected through the floor plane), soft and smeared toward you
    // the way a polished floor blurs, most of the board's own light, blurred. Picture only; under townLit and Town glow
    this.floorMirror(G,{x:0,y0:6,y1:12.1,z:29,w:26,rows:[['#ffcf95',.82,1],['#ff8a6a',.62,.72],['#ff8a6a',.47,.72],['#ff8a6a',.31,.72],['#ffd9a0',.16,.72]]});
    this.floorMirror(G,{x:0,y0:9,y1:11,z:-34,w:26,rows:[['#ffb08a',.5,1]]});
  },
  // a board's face mirrored in a polished floor: rows [colour, height up the face 0-1, brightness]; a quad on the floor placed each frame from
  // the camera (a point at height y above the floor at z mirrors to where the line from the camera to (z, -y) meets the floor), the face's foot
  // at its far edge, smeared on toward the camera, drawn
  // only from the board's lit side
  floorMirror(G,b) {
    const c=document.createElement('canvas');c.width=64;c.height=128;const g=c.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,64,128);g.filter='blur(2px)';
    for(const [col,h,k] of b.rows){g.globalAlpha=k;g.fillStyle=col;g.fillRect(10,h*32+2,44,3);}
    g.filter='none';g.globalAlpha=1;g.globalCompositeOperation='multiply';const v=g.createLinearGradient(0,0,0,128);v.addColorStop(0,'#ffffff');v.addColorStop(.4,'#b0b0b0');v.addColorStop(1,'#000000');g.fillStyle=v;g.fillRect(0,0,64,128);
    const h=g.createLinearGradient(0,0,64,0);h.addColorStop(0,'#000');h.addColorStop(.35,'#fff');h.addColorStop(.65,'#fff');h.addColorStop(1,'#000');g.fillStyle=h;g.fillRect(0,0,64,128);
    const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;this.textures.push(t);
    const m=new THREE.MeshBasicMaterial({map:t,color:new THREE.Color(0),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}),q=new THREE.Mesh(new THREE.PlaneGeometry(1,1),m);q.rotation.x=-Math.PI/2;q.frustumCulled=false;q.name='floorMirror';G.add(q);
    q.onBeforeRender=(r,sc,cam)=>{const P=cam.position,hc=Math.max(.5,P.y),dz=P.z-b.z;if(dz<1){m.color.setRGB(0,0,0);return;}
      const t0=hc/(hc+b.y0),t1=hc/(hc+b.y1),tm=(t0+t1)/2,za=P.z-dz*t0,zb=P.z-dz*t1,len=Math.max(.5,(zb-za)*3.6);
      q.position.set(P.x+(b.x-P.x)*tm,.046,za+len/2);q.scale.set(b.w*tm,len,1);m.color.setRGB(1,1,1).multiplyScalar(.7*Lit.k*Settings.get('townGlow'));};
  },
  // Chapter 5 on the line (agreed with the story lane, 2026-11-02): where its clock cards sit, the turn's centre, the fight floor [x0, x1, z0,
  // z1], the two kerb seats against the line (seat height 0.45, facing +z, back up the road they came), the hazard lamp's light over them
  // [x, y, z, colour] (the story lane warms their rims from it, as Rafe's)
  LINE:{cards:{'15:00':[0,95],'16:30':[0,12],'18:10':[0,-12]},turn:[0,-32],floor:[-16,16,-50,-14],seats:[[3.3,-63.3],[4.5,-63.3]],lamp:[4.2,2.045,-62.6,'#ffc47a']},
  // their customers standing in the streets between waves, all facing the centre of town (-z, the hub: "waiting for the clock"), [x, y, z, ry];
  // sparse at the kerbs on the first leg, thick on the second, up on the terraces round the fight floor, thickest at the line and past it; a
  // path left through them (|x| > 2.5), nobody on the street from the fight floor to the line (where they sit). Read after the place is built (the floor is World's)
  lineCrowd() {
    const out=[],F=this.LINE.floor,h=(a,b)=>{const v=Math.sin(a*127.1+b*311.7)*43758.5453;return v-Math.floor(v);};
    for(let z=50;z>-96;z-=1.4)for(let x=-16;x<=16.01;x+=1.4){
      const xx=x+(h(x,z)-.5)*.8,zz=z+(h(z,x)-.5)*.8,band=zz>15?.1:zz>-12?.35:zz>-55?.5:.45;
      if(Math.abs(xx)<2.5||h(x*3.1,z*7.3)>band||Math.hypot(xx-3.9,zz+63.3)<3)continue;
      const y=World.groundAt(xx,zz,12);if(!(y>-.5)||(y<1&&xx>F[0]&&xx<F[1]&&zz>-64.6&&zz<F[3])||World.solidAt(xx,y+1,zz)||World.solidAt(xx,y+.4,zz))continue;
      out.push([xx,y,zz,Math.PI+(h(x*5,z)-.5)*.6]);
    }
    return out;
  },
  lineNight(G,L) {
    // "Long streets past barricades toward the AI hub": the Long Streets' bones (the town is one town), shut: the street lamps dead, the
    // checkpoints' floods white and their strobes red, the jersey barriers, the hub at the end of every street, the Heart off to the side.
    this.street(G,L,true,false);
    // Chapter 5's road (HQ 2026-11-02, CS-029 with CS-030; Storyboard: "the hub is on the far side of the quarantine line, and every street
    // toward it is long"): three legs, each shut by its checkpoint (15:00 from the port's gates, 16:30 at z 12, 18:10 where the street opens at
    // -12); the fight floor kept clear for the turn's eight (furnish leaves it bare, the street's barricades skip it); the line itself across
    // the road at -64, where the two of them drop and sit. The crowd's spots: lineCrowd()
    // (the checkpoints' barricades near black, read by their edges, each flood a small pool at its foot: an 8 m white pool and the cream and
    // copper walls lit the 16:30 leg flat tan like daylight, HQ 2026-11-02)
    const night=this.during(66600,21600); // (the art lane, 2026-11-09, HQ: "give it home's treatment (what's lit, not colour)": the floods are the night's lamps, out by day as home's are)
    for(const z of [60,10]){for(const side of [-1,1]){const f=this.timedFlood(night,side*9.5,z+1.5,8,'white',3);this.attached(f,side*9.5,8.4,z+1.5,.2,.2,.2,'red');}for(const x of [-6,-2.6])this.box(x,.55,z-2,3.2,1.1,.6,'dark',true,{hp:6});this.box(7,.55,z-2,4,1.1,.6,'dark',true,{hp:6});}
    {const F=this.LINE.floor;(this.moveClear||(this.moveClear=[])).push(F,[1,8,-66,-60]);
      // the line: jersey barriers across the avenue, the boom up over a 4.3 m gap (the flight and the way on ride through it); a white flood and
      // its red strobe on the far side; on theirs a dead flood and one hazard lamp on the barrier, a small warm pool on the kerb they sit on
      const blocks=[];for(const x of [-3.7,-7,-10.3,-13.6,3.8,7.1,10.4,13.7])blocks.push(this.box(x,.55,-64,3.2,1.1,.6,'dark',true,{hp:6})); // (near black, read by its edges: in stone the kerb lamp lit the face behind the two of them flat tan, HQ 2026-11-03, the sit at 00:16)
      const boom=this.box(2.45,2.4,-64,.14,3.6,.14,'metal',true,{hp:3});this.attached(boom,2.45,4.1,-64,.16,.2,.16,'red');
      const f=this.timedFlood(night,-9.5,-65.6,8,'white',8);this.attached(f,-9.5,8.4,-65.6,.2,.2,.2,'red');
      const dead=this.box(7.2,4,-65.4,.22,8,.22,'metal',true,{hp:3});this.attached(dead,7.2,8,-65.4,.9,.3,.5,'dark');
      this.box(3.9,.225,-63.3,3.2,.45,.8,'stone',true,{hp:6});this.attached(blocks[4],5.2,1.16,-64,.16,.1,.16,'dim');this.pool(4.2,.045,-62.6,1.6,'#ffc47a',blocks[4],2.6);}
    for(const z of [22]){const a=this.box(-17.4,6,z,.2,1.4,10.4,'metal',false);this.sign('REMAIN INDOORS',-17.25,6,z,10,1,'#ff8f6a',Math.PI/2,false,a);}
    const wall=this.box(17.4,7,-2,.2,1.5,22.4,'metal',false);this.sign('HEALTH ORDER IN EFFECT',17.25,7,-2,9,.8,'#ffb38a',-Math.PI/2,false,wall);
    // the hub: the planet AI's regional tower, past the line, at the end of the street; a blue seam from foot to crown
    this.box(0,32,-150,22,64,22,'dark',false);this.box(0,32,-138.9,1.1,62,.1,'blue',false);for(let y=10;y<64;y+=9)this.box(0,y,-138.9,22,.2,.1,'dim',false);this.cyl(0,66,-150,13,1.4,'blue',false);
    this.sign('REGIONAL HUB',0,12,-138.6,18,2,'#9ae6ef');
    this.core(-75,-185,1.15);
    // the road's afternoon (the art lane, 2026-11-09, HQ's (a): the line runs 15:00 to 00:16 in one place): the reactor district past the
    // hub on its day shift, its blocks' windows lit, the street's own towers' windows lit above the terraces (people kept in), and its grey work light down the street, until 18:30, when they go out (the fight
    // after 18:17 under way); then only the checkpoints' floods and strobes. Intensity only, built up front (TownArt.during)
    {const g=this.during(21600,66600),win=[];for(const side of [-1,1])for(let i=0;i<5;i++){const x=side*(30+(i%2)*10),z=-120-i*16,h=14+(i*5%3)*6;this.box(x,h/2,z,12,h,10,'dark',false);
        for(let y=3;y<h-1;y+=2.4)for(let c=-1;c<=1;c++){const v=Math.sin((i*17+y*5+c*7+side*3)*12.9898)*43758.5;if(v-Math.floor(v)<.5)win.push([x+c*3.5,y,z+5.05,2,1,.04]);}}
      for(let i=0;i<7;i++)for(const side of [-1,1])for(const y of [5.8,10])for(let dz=-6,j=0;dz<7;dz+=3,j++){const v=Math.sin((i*11+side*3+y*2+j*5)*12.9898)*43758.5,k=v-Math.floor(v);if(k>.3)win.push([side*16.84,y,75-i*25+dz,.04,1.4,2.4,.45+k*.55]);}
      this.timedMesh(g,this.glowBoxes(win,'#b9c9dc'));for(const z of [70,30,-10,-50])this.glowAt(0,12,z,28,'#a9bcd0',g.p);}
    // the last dance (the art lane, 2026-11-09; HQ: "a breath, not a beat. In the club the pulse was a party. Here it's a memory of one"):
    // from the chorus to the cut (Chapter6's phases chorus, glance, last) the club's rose and teal come back as light on the ground, rose round
    // her and teal round him, faded in over 2.5 s, low and soft, swelling gently toward each downbeat of the Last Dance's score (its bar on
    // StoryMusic's clock, a cosine, never a strobe; Flashes takes the swell down to steady at 0), out at once with the cut, as the club's was.
    // Under townLit (a parry still blacks it out, rule 3) and Town glow. Picture only, nothing waits on it (rule 6); always drawn, black when
    // off, so nothing compiles at the chorus
    {const mk=(c,nm)=>{const m=new THREE.MeshBasicMaterial({map:this.palette.pool.map,color:new THREE.Color(0),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}),q=new THREE.Mesh(new THREE.PlaneGeometry(10,10),m);q.rotation.x=-Math.PI/2;q.position.y=.05;q.frustumCulled=false;q.name=nm;q.userData.c=new THREE.Color(c);G.add(q);return q;};
      const R=mk('#ff6fa0','lastDanceRose'),T=mk('#2fd8e6','lastDanceTeal');let a=0,t0=0;
      const step=()=>{const S=typeof Chapter6!=='undefined'&&Chapter6.scene,f=S&&S.f,V=f&&Chapter6.vee(),e=S&&S.boss&&S.boss.alive?S.boss:null,on=!!(V&&e&&(f.ph==='chorus'||f.ph==='glance'||f.ph==='last')&&Campaign.place==='line'),now=Time.real,dt=Math.max(0,Math.min(.1,now-t0));t0=now;
        if(!on){if(a){a=0;R.material.color.setRGB(0,0,0);T.material.color.setRGB(0,0,0);}return;}
        const k0=a?Math.min(1,dt*3):1;a=Math.min(1,a+dt/2.5);R.position.x+=(V.x-R.position.x)*k0;R.position.z+=(V.z-R.position.z)*k0;T.position.x+=(e.x-T.position.x)*k0;T.position.z+=(e.z-T.position.z)*k0;
        const M=typeof StoryMusic!=='undefined'&&StoryMusic.score==='last'&&StoryMusic.t0!=null?StoryMusic:null,c=typeof Sound!=='undefined'&&Sound.ctx,BAR=240/124,b=M?(M.now-(c&&(c.outputLatency||c.baseLatency)||0)-M.t0)/BAR:now/BAR,
          sw=1-.35*Math.min(1,Math.max(0,Settings.get('flashes')))*(.5-.5*Math.cos(2*Math.PI*(b-Math.floor(b)))),k=a*a*(3-2*a)*sw*1.2*Lit.k*Settings.get('townGlow');
        R.material.color.copy(R.userData.c).multiplyScalar(k);T.material.color.copy(T.userData.c).multiplyScalar(k);};
      R.onBeforeRender=step;}
  },
  // A plain block for the roof: walls in panels with their window bands, a roof of 2 m tiles at h (skip(x, z): a tile left out), what it hands back to stand on
  block(x,z,w,d,h,mat='stone',skip=null,lit='amber') {
    const nx=Math.round(w/2),nz=Math.round(d/2),walls=[],tiles=[];
    for(const side of [-1,1]){for(let i=0;i<nx;i++){const xx=x-w/2+(i+.5)*w/nx;walls.push(this.box(xx,h/2,z+side*d/2,w/nx-.02,h,.35,mat,true,{hp:4}));}for(let j=0;j<nz;j++){const zz=z-d/2+(j+.5)*d/nz;walls.push(this.box(x+side*w/2,h/2,zz,.35,h,d/nz-.02,mat,true,{hp:4}));}}
    for(let y=2.6;y<h-1;y+=4.2)for(const side of [-1,1]){if(lit)this.box(x,y,z+side*(d/2+.2),w*.7,.06,.04,(Math.round(y)%3)?lit:'dim',false,{supports:[walls[0]]});this.box(x+side*(w/2+.2),y,z,.04,.06,d*.7,'dim',false,{supports:[walls[0]]});}
    for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){const xx=x-w/2+(i+.5)*w/nx,zz=z-d/2+(j+.5)*d/nz;if(skip&&skip(xx,zz))continue;tiles.push(this.box(xx,h-.15,zz,w/nx-.02,.3,d/nz-.02,'stone',true,{supports:walls.filter(n=>Math.abs(n.x-xx)<w/2+1&&Math.abs(n.z-zz)<d/2+1).slice(0,4),minSupport:1,hp:3}));}
    return {walls,tiles};
  },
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
    this.stairs(-21.2,0,2,12,5);this.deck(-21.2,5,-7,2,2,'metal');this.stairs(-13.2,14,2,10,3,5);this.deck(-13.2,H,8,2,2,'metal');this.deck(-10.6,H,9,3.2,4,'metal'); // (a landing at each top)
    this.stairs(10.5,3.5,2,11,H,0,1);this.deck(10.4,H,10,2.4,2,'metal',home.walls.filter(n=>n.x>8.5).slice(0,2)); // (its landing flush with the roof: a body steps up its lips, World.STEP) and from the gap's mouth up the east alley to the home roof: knocked into the gap, back in the fight; the story lane, 2026-10-29)
    // the street far below: its lamps, amber; the skyline and stars are build()'s
    for(let z=-40;z<46;z+=17)for(const x of [-25,25])this.lamp(x,z,5.4,'amber');
    Heart.place(G,40,-300,'roof',false); // (the plant on the skyline over Noor's roof, dark: no emblem by now)
  },
};

// Chapter 3's roof (CS-029 with the story lane, CS-030; 2026-10-29): where the scene puts everyone, place-local metres with the height
// they stand at, and the floor that gives way under Clyde. Roof.giveWay() breaks the panel (its whole node, through TownStructure, so a
// co-op guest sees it go) and hands back the edge he hangs from: the hole's back edge, the roof's top, world metres.
// Chapter 4's 03:00 beat, the old strip (CS-030; agreed with the story lane 2026-10-29): out of the works' tunnel mouth at the north end, a
// glance up at LOVE TOWN 14 m off (from here the sign's letters clear the bridge at z 60), and the sparring bodies' spots: on the promenade and
// the frozen pools, the hotel decks, the monorail's track; the way on, south
const Strip = {
  at: { start: [0, 0, 85], sign: [0, 0, 80], vee: [-1.3, 0, 83], clyde: [1.3, 0, 83], exit: [0, 0, -80],
    spar: [[0, 0, 30], [-6, 0, 10], [6, 0, -7], [0, 0, -32], [16, 8.4, 37], [-16, 8.4, -23], [16, 8.4, -65], [0, 12.7, 32]] },
};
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
// look (a scale) and Wet ground (a scale); in production since FB-1153 (HQ, 2026-10-29). Town visibility (townLight) still scales all of it.
const TownLook = {
  k: -1, m: 1, room: null, flash: new THREE.Color(0),
  // Look D, the lifted floor (HQ, 2026-11-04, FB-1215; the user: "confliction between our black characters and even darker envoirnment",
  // then on the style frames: "Why's the floor black to begin with???"; the reference: Hornet in 3D, a pale ground under a dark figure):
  // the play camera looks mostly at the ground, so the ground is what a figure is read against. Every walkable face a cool wet slate about
  // 28% value on screen; walls, fronts and sky as they were, the figures untouched. Its own light and value: lighter in the lamps' pools,
  // darker toward a wall or a drop and into the distance, each slab a little different and worn in broad patches, its puddles darker and mirroring every
  // practical, a soft shadow under each figure; all of it under townLit (a parry still blacks it out, rule 3). Town floor scales it (0: off)
  floorC: new THREE.Color('#46546a'), floorK: { value: 1 }, art: { value: 0 }, feet: Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, 0, 0)),
  // each place's own ground at D's value (HQ, 2026-11-04: "the same value band and gradient, different material and reflection"): the
  // colour (about the slate's luminance), P = (tile size in m, how much tiles differ, fine grain, gloss: how much the practicals mirror in it),
  // Q = (kind: 0 the slate's own tiles, 1 panels, 2 laid stone, 3 polished tiles, 4 gravel, 5 asphalt; cracks; seams; puddles), and the two
  // colours a panel can catch
  GROUND: {
    slate: ['#46546a', [1, 0, 0, 1], [0, 0, 0, 1]],
    home: ['#4f463e', [1, 0, 0, 1], [0, 0, 0, 1]], // home by night: a warm dark slate the lamps' pools lift (the art lane, 2026-11-09)
    'home:day': ['#4c5a72', [1, 0, 0, 1], [0, 0, 0, 1]], // home by day: the grey morning's cold
    club: ['#4a4566', [1.2, .5, .08, 2.6], [1, 0, .9, .4], '#ff3fa0', '#2fd8e6'], // the dance floor: dark glossy panels catching the club's pink and teal
    chapel: ['#645e59', [.62, .55, .55, .5], [2, .25, .85, .8]], // the square's old stone, laid in courses, worn and uneven, a little warm
    'chapel:late': ['#5d5752', [.62, .3, .3, .8], [2, .12, .3, .8]], // the square at 00:58 on Day 4 (the art lane, 2026-11-09): the same stone, its joints soft (the seams .85 to .3: at the play camera they read as a black brick grid, 17% of the aisle under 15%), its pools from its own lights
    port: ['#4e5866', [3.2, .08, .05, 2.0], [3, 0, .22, .6]], // the terminal's polished floor: big pale tiles that mirror every light (the art lane, 2026-11-09: 2.4 m tiles with seams at .5 read as a showroom grid; 3.2 m, the seams .22)
    works: ['#62574c', [1.6, .15, .3, .6], [1, .08, .3, .3]], // the outer works' deck: steel plates, warm with the Heart's light, worn (the art lane, 2026-11-09)
    roof: ['#5d5b56', [1, 0, .3, .35], [4, 0, 0, 1.2]], // (the speckle .95 to .3, the art lane 2026-11-09: at the play camera .95 read as TV static, as the yard's first try did) // tar and gravel: no tiles, a fine stone speckle, matte, pooled water
    strip: ['#5d5f66', [1, 0, .3, .8], [4, .08, 0, 1.4]], // cracked asphalt: cracked, puddled (the art lane, 2026-11-09: the patches read as camouflage contours at the play camera; kind 4, the cracks .55 to .08)
    ring: ['#585c63', [1.1, .18, .25, 1.4], [2, .12, .35, 1.4]], // the Lower Ring's market stones: laid, trodden, wet, the stalls' light in the puddles (the art lane, 2026-11-09)
    yard: ['#5e5a53', [1, 0, .3, .45], [4, 0, 0, 1.3]], // the scrapyard's packed gravel: no tiles, a fine speckle, oil in the puddles (the art lane, 2026-11-09)
  },
  // the rest of the place a notch up (the user, 2026-11-04, FB-1216: "Whilst I do want a night look, it doesn't mean at all that I want
  // everything to be black ... We can't even explain lore wise why everything is black. Doesn't make sense for Plutos"): walls, fronts,
  // props, ceilings never pure black: about 8 to 12% value on screen, darker than the ground, their own colour kept a little, under
  // townLit (a parry still blacks it out) and the fog (distance still falls away); Town floor scales it with the floor
  wallC: new THREE.Color('#2a2f38'), wall0: new THREE.Color('#2a2f38'),
  // per place and hour ('home:' is home by night), the walls' share of the lift: the night's room darker between its lamps, never black
  WALLK: { 'home:': .6 },
  // the first hour's places to the bar (HQ's reset, 2026-11-07; the user: "it's all looking very drafty", FB-1171; the bar: the opening shot,
  // light with a source, the brightest things small): per place, 0 to 1, the lift made by the lights (the ground darker away from them,
  // brighter in their pools, its average kept, never under ~15% where you walk) and the faint line kept only on top edges and silhouettes
  ART: { chapel: 1, home: () => World.variant === 'day' ? 1 : 1.5, yard: 1, ring: 1, roof: 1, works: 1, strip: 1, port: 1 },
  gP: new THREE.Vector4(1, 0, 0, 1), gQ: new THREE.Vector4(0, 0, 0, 1), gA: new THREE.Color(0), gB: new THREE.Color(0), gId: '',
  // how far the room's light is kept at full night: a trace for silhouettes, the rest is practical light
  ROOM: .16,
  // HQ, 2026-10-29 (FB-1097): the user set Town visibility to its maximum, so they want to see where they go, and the night left the
  // ground they run on black. The ink figure's law for the world: near-black surfaces, crisp lit edges. Every box's top edges (walkable
  // edges, ledges, stair noses, wall tops) a thin line in the place's own light, its corners fainter, a round side its silhouette, the ground's paving none; Town
  // visibility takes them from faint at 0 to clear at 2. In the box's own frame (unit geometry scaled per instance), about a pixel wide.
  // a box's sides that meet a neighbour at its top's height (floor tiles, deck tiles, wall panels in a row), as bits: 1 -x, 2 +x, 4 -z,
  // 8 +z. Their edges are seams, not where you can go, so no line. Built once a place (a broken neighbour keeps its seam unlit).
  // the walkable faces (look D, the lifted floor, HQ 2026-11-04): a box's top you stand on, the ground's paving, a deck's or a roof's tiles,
  // a bridge: wide (1.5 m both ways) and thin (a slab, not a counter's or a bench's top), never a glowing face; the bit 16 of the attribute
  floor(n) { return !n.seam && n.shape === 'box' && !n.rx && !n.rz && !['amber', 'dim', 'blue', 'rose', 'white', 'red', 'pool'].includes(n.mat) && !String(n.mat).startsWith('sign') && n.w >= 1.5 && n.d >= 1.5 && (n.h <= .6 || n.ground) ? 16 : 0; },
  // every box's seam bits at once (docs/SEAMLESS.md, stage 0, 2026-11-04): the same bits hide's neighbour walk finds, from faces hashed by
  // their top's height (bins a hair over its .06), their line (bins of .2 m) and the 8 m cell along them, so a place's build is linear in its
  // nodes. The walk visited every node within nine 8 m cells for each node: about 490 of the Long Streets' 790 ms. Bit for bit the same
  // (dev/scenarios/seams-same.js, every place)
  seams(nodes) { const it = this.seamSteps(nodes); let r; while (!(r = it.next()).done); return r.value; },
  // (a slice at a time for the Streamer, js/streamer.js: a yield every 2048 nodes; the Long Streets' whole pass is ~60 ms)
  *seamSteps(nodes) {
    let k = 0; const out = new Uint8Array(nodes.length), X = new Map(), Z = new Map(), H = .0601, B = .2, at = (M, t) => { let q = M.get(t); if (!q) M.set(t, q = new Map()); return q; };
    const put = (q, k, m) => { const a = q.get(k); if (a) a.push(m); else q.set(k, [m]); }, ok = (m) => m.shape === 'box' && !m.rx && !m.ry && !m.rz;
    // a face is keyed by its line; its cells run along it (an x face spans z, a z face spans x); key = line bin * 4096 + cell (both small ints)
    for (const m of nodes) { if ((++k & 2047) === 0) yield; if (!m.alive || !ok(m)) continue; const t = Math.round((m.y + m.h / 2) / H), qx = at(X, t), qz = at(Z, t), a0 = m.x - m.w / 2, a1 = m.x + m.w / 2, c0 = m.z - m.d / 2, c1 = m.z + m.d / 2;
      for (let c = Math.floor(c0 / 8), ce = Math.floor(c1 / 8); c <= ce; c++) { put(qx, Math.floor(a0 / B) * 4096 + c, m); put(qx, Math.floor(a1 / B) * 4096 + c, m); }
      for (let c = Math.floor(a0 / 8), ce = Math.floor(a1 / 8); c <= ce; c++) { put(qz, Math.floor(c0 / B) * 4096 + c, m); put(qz, Math.floor(c1 / B) * 4096 + c, m); } }
    let stamp = 0;
    for (const n of nodes) { if ((++k & 2047) === 0) yield; if (!ok(n)) continue;
      const x0 = n.x - n.w / 2, x1 = n.x + n.w / 2, z0 = n.z - n.d / 2, z1 = n.z + n.d / 2, y1 = n.y + n.h / 2, t = Math.round(y1 / H), cz = Math.floor(n.z / 8), cx = Math.floor(n.x / 8); let h = 0; stamp++;
      for (let dt = t - 1; dt <= t + 1; dt++) { const qx = X.get(dt), qz = Z.get(dt);
        for (let f = 0; f < 4; f++) { const q = f < 2 ? qx : qz; if (!q) continue; const e = f === 0 ? x0 : f === 1 ? x1 : f === 2 ? z0 : z1, c = f < 2 ? cz : cx;
          for (let b = Math.floor((e - .12) / B), be = Math.floor((e + .12) / B); b <= be; b++) { const L = q.get(b * 4096 + c); if (!L) continue;
            for (let i = 0; i < L.length; i++) { const m = L[i]; if (m === n || m._seam === stamp || !m.seam !== !n.seam || Math.abs(m.y + m.h / 2 - y1) > .06) continue; m._seam = stamp;
              const a0 = m.x - m.w / 2, a1 = m.x + m.w / 2, c0 = m.z - m.d / 2, c1 = m.z + m.d / 2, inZ = c0 <= n.z && n.z <= c1, inX = a0 <= n.x && n.x <= a1;
              if (inZ && a1 >= x0 - .12 && a1 <= x0 + .05) h |= 1; if (inZ && a0 <= x1 + .12 && a0 >= x1 - .05) h |= 2;
              if (inX && c1 >= z0 - .12 && c1 <= z0 + .05) h |= 4; if (inX && c0 <= z1 + .12 && c0 >= z1 - .05) h |= 8; } } } }
      out[n.id] = h; }
    for (const n of nodes) n._seam = 0;
    return out;
  },
  hide(n, S) {
    if (n.shape !== 'box' || n.rx || n.ry || n.rz) return this.floor(n);
    const x0 = n.x - n.w / 2, x1 = n.x + n.w / 2, z0 = n.z - n.d / 2, z1 = n.z + n.d / 2, y1 = n.y + n.h / 2; let h = 0;
    if (S) h = S[n.id]; else TownStructure.near(n.x, n.z, Math.max(n.w, n.d) / 2 + 1, (m) => {
      if (m === n || !m.alive || m.shape !== 'box' || m.rx || m.ry || m.rz || !m.seam !== !n.seam || Math.abs(m.y + m.h / 2 - y1) > .06) return;
      const a0 = m.x - m.w / 2, a1 = m.x + m.w / 2, c0 = m.z - m.d / 2, c1 = m.z + m.d / 2, inZ = c0 <= n.z && n.z <= c1, inX = a0 <= n.x && n.x <= a1;
      if (inZ && a1 >= x0 - .12 && a1 <= x0 + .05) h |= 1; if (inZ && a0 <= x1 + .12 && a0 >= x1 - .05) h |= 2;
      if (inX && c1 >= z0 - .12 && c1 <= z0 + .05) h |= 4; if (inX && c0 <= z1 + .12 && c0 >= z1 - .05) h |= 8;
    });
    return h | this.floor(n);
  },
  EDGE: `float townEdgeLine(float d){float fw=fwidth(d); return 1.-smoothstep(.012+fw*.6,.012+fw*1.6,d);}`,
  get night() { return clamp(Settings.get('townNight') ?? 1, 0, 1); },
  glsl: `float nk=townNight; vec3 localLight=vec3(0.),wetLight=vec3(0.);
vec3 tN=normalize(cross(dFdx(townP),dFdy(townP))); vec3 tV=normalize(cameraPosition-townP); if(dot(tN,tV)<0.)tN=-tN;
float tUp=smoothstep(.8,.97,tN.y)*townWet*nk; vec3 tR=reflect(-tV,vec3(0.,1.,0.));
vec2 pq=townP.xz*.21; vec2 pi=floor(pq),pf=fract(pq); pf=pf*pf*(3.-2.*pf);
float h00=fract(sin(dot(pi,vec2(127.1,311.7)))*43758.5),h10=fract(sin(dot(pi+vec2(1.,0.),vec2(127.1,311.7)))*43758.5),h01=fract(sin(dot(pi+vec2(0.,1.),vec2(127.1,311.7)))*43758.5),h11=fract(sin(dot(pi+vec2(1.,1.),vec2(127.1,311.7)))*43758.5);
float puddle=smoothstep(.35,.7,mix(mix(h00,h10,pf.x),mix(h01,h11,pf.x),pf.y));
float fall=mix(2.,3.2,nk);
for(int i=0;i<32;i++){vec3 D=townSources[i].xyz-townP; float dl=length(D), r=max(1.,townSources[i].w); float a=max(0.,1.-dl/r), sh=1.;
  if(i==townShadeI){vec4 sc=townShadeM*vec4(townP,1.); vec3 c=sc.xyz/sc.w*.5+.5; if(sc.w>0.&&c.x>0.&&c.x<1.&&c.y>0.&&c.y<1.&&c.z<1.){sh=0.; for(int k=0;k<4;k++){vec2 o=vec2(k==0||k==2?-.6:.6,k<2?-.6:.6)/1024.; sh+=step(c.z-.0008,dot(texture2D(townShadeTex,c.xy+o),vec4(255./256.,255./65536.,255./16777216.,1./16777216.)));} sh*=.25;}}
  localLight+=townColors[i]*pow(a,fall)*sh;
  if(tUp>0.){float m=max(0.,dot(tR,D/max(dl,.01))); wetLight+=townColors[i]*(pow(m,mix(60.,220.,puddle))*mix(.25,1.,puddle))*clamp(r/dl-.6,0.,1.);}}
float amb=mix(.72,.09,nk), gain=mix(2.2,1.7,nk);
vec3 FD=townFlashP-townP; float fd=max(length(FD),.05), fatt=pow(clamp(1.-pow(fd/12.,4.),0.,1.),2.)/max(fd*fd,.01); vec3 fL=FD/fd;
vec3 flashLight=townFlashC*fatt*max(dot(tN,fL),0.)*RECIPROCAL_PI*(.72-amb);
wetLight+=townFlashC*fatt*pow(max(dot(tR,fL),0.),mix(30.,120.,puddle))*.35;
diffuseColor.rgb*=1.-tUp*puddle*.35;
outgoingLight=(outgoingLight*amb+diffuseColor.rgb*(localLight*gain+flashLight)+wetLight*tUp*.8)*townLit*townLight;
if(townFloorK>0.){float wu=townFl>.5?1.-smoothstep(.8,.97,tN.y):1.; if(wu>0.){vec3 wc=townWallC*mix(vec3(1.),diffuseColor.rgb*2.2,.3)*(.85+.3*mix(mix(h00,h10,pf.x),mix(h01,h11,pf.x),pf.y))*(.75+.25*smoothstep(-.3,.6,tN.y));
  outgoingLight+=(wc+wc*localLight*gain*.5)*wu*townFloorK*townLit*townLight;}} // (the value floor: what isn't the ground, a notch above black)
if(townFl>.5&&townFloorK>0.){float fu=smoothstep(.8,.97,tN.y); if(fu>0.){
  vec2 sq=floor((townP.xz-townL.xz*townS.xz)*4.+.5); float slab=.86+.26*fract(sin(dot(sq,vec2(12.9898,78.233)))*43758.5), grain=mix(mix(h00,h10,pf.x),mix(h01,h11,pf.x),pf.y);
  vec2 wq=townP.xz*.07; vec2 wi=floor(wq),wf=fract(wq); wf=wf*wf*(3.-2.*wf); float wa=fract(sin(dot(wi,vec2(41.3,289.1)))*43758.5),wb=fract(sin(dot(wi+vec2(1.,0.),vec2(41.3,289.1)))*43758.5),wc=fract(sin(dot(wi+vec2(0.,1.),vec2(41.3,289.1)))*43758.5),wd=fract(sin(dot(wi+vec2(1.,1.),vec2(41.3,289.1)))*43758.5); float wear=.85+.3*mix(mix(wa,wb,wf.x),mix(wc,wd,wf.x),wf.y), joint=0.;
  vec3 fD=(.5-abs(townL))*townS; float wx=(townL.x<0.?townH.x:townH.y)>.5?9.:fD.x, wz=(townL.z<0.?townH.z:townH.w)>.5?9.:fD.z; float wall=.55+.45*smoothstep(0.,2.4,min(wx,wz));
  float far=mix(1.,.4,smoothstep(14.,75.,length(cameraPosition-townP))), sh=1.;
  for(int i=0;i<8;i++){vec4 f=townFeet[i]; if(f.z<=0.)continue; vec2 d=townP.xz-f.xy; sh*=1.-.75*exp(-dot(d,d)/(f.z*f.z)*2.)*smoothstep(1.2,0.,abs(townP.y-f.w));}
  float gk=townGQ.x; vec3 gTint=vec3(0.); if(gk>.5){ // (the place's own ground: its tiles or none, its grain, its cracks, its seams)
    vec2 gq=townP.xz/townGP.x; if(gk>1.5&&gk<2.5)gq.x+=.5*mod(floor(gq.y),2.); vec2 gi=floor(gq),gf=fract(gq); float tv=fract(sin(dot(gi,vec2(12.9898,78.233)))*43758.5);
    float sd=min(min(gf.x,1.-gf.x),min(gf.y,1.-gf.y))*townGP.x, fw=fwidth(sd), seam=gk>3.5?1.:1.-townGQ.z*(1.-smoothstep(.012,.03+fw,sd));
    vec2 sp=floor(townP.xz*38.); float spk=fract(sin(dot(sp,vec2(27.1,61.7)))*43758.5), spec=mix(1.,.6+.8*spk,townGP.z);
    vec2 cq=townP.xz*.9; vec2 ci=floor(cq),cf=fract(cq); cf=cf*cf*(3.-2.*cf); float c00=fract(sin(dot(ci,vec2(91.7,23.3)))*43758.5),c10=fract(sin(dot(ci+vec2(1.,0.),vec2(91.7,23.3)))*43758.5),c01=fract(sin(dot(ci+vec2(0.,1.),vec2(91.7,23.3)))*43758.5),c11=fract(sin(dot(ci+vec2(1.,1.),vec2(91.7,23.3)))*43758.5);
    float cn=mix(mix(c00,c10,cf.x),mix(c01,c11,cf.x),cf.y), cfw=fwidth(cn), crack=1.-townGQ.y*(1.-smoothstep(.0015+cfw*.4,.005+cfw,abs(cn-.5)))*.9, patchK=gk>4.5?mix(.88,1.1,step(.62,cn)):1.;
    slab=(1.-townGP.y*.5+townGP.y*tv)*seam*spec*crack*patchK; if(townGA.r+townGA.g+townGA.b>0.)gTint=mix(townGA,townGB,step(.5,tv))*(.25+.75*smoothstep(.55,1.,fract(tv*7.31)))*seam;}
  float lit=dot(localLight,vec3(.2126,.7152,.0722)), pool=mix(1.,mix(.88,1.5,smoothstep(.0,.3,lit)),townArt);
  float shade=max(wear*(.92+.16*grain)*(1.-.32*puddle*townGQ.w)*wall*far*pool,.6*townArt); // (HQ, 2026-11-07: the lift from the lights never takes a patch you walk under about 15%, the dark the user called "terrible" for accessibility)
  vec3 base=townFloorC*townFloorK*fu*slab*shade*sh+gTint*townFloorK*fu*.05*wall*far*sh;
  outgoingLight+=(base+base*localLight*gain*.7+wetLight*tUp*1.1*townFloorK*townGP.w*mix(1.,1./max(.4,mix(.25,1.,puddle)),step(1.5,townGP.w)))*townLit*townLight;}}
if(townEdge>0.){vec3 eA=abs(townLN); float al=step(.99,max(eA.x,max(eA.y,eA.z))), side=1.-step(.5,eA.y); vec3 eD=(.5-abs(townL))*townS;
  float ex=1.-(townL.x<0.?townH.x:townH.y), ez=1.-(townL.z<0.?townH.z:townH.w); // (a side with a neighbour at the same height: a seam, not an edge)
  float lx=al*step(eA.x,.5)*townEdgeLine(eD.x)*ex, lz=al*step(eA.z,.5)*townEdgeLine(eD.z)*ez, ly=side*townEdgeLine(eD.y)*(eA.x>.5?ex:eA.z>.5?ez:1.);
  float rim=townL.y>0.?1.:.25, top=eA.y>.5?(townL.y>0.?1.:.25):.45;
  float nv=abs(dot(normalize(normal),normalize(vViewPosition))), fn=fwidth(nv); float curve=(1.-al)*(1.-smoothstep(fn*1.2,fn*2.6+.004,nv))*.8; // (a pod's round side has no edge: its silhouette instead)
  float ed=smoothstep(.03,.12,townP.y)*smoothstep(70.,25.,length(cameraPosition-townP)), e=max(max(max(lx,lz)*top,ly*rim),curve)*ed;
  float eT=max(max(max(lx,lz)*step(.5,eA.y),ly)*step(0.,townL.y),curve)*ed; // (the art pass, HQ's reset 2026-11-07, "drafty": the faint line only on a top edge or a round silhouette, where you can stand or a shape meets the sky; every other edge only where light falls on it)
  vec3 eF=vec3(.035,.05,.075)*(1.+townLight), eC=min(localLight*gain*1.4+eF*(1.-townArt),vec3(1.4))*e+eF*eT*townArt;
  outgoingLight+=eC*townEdge*mix(.2,1.,clamp(townLight*.5,0.,1.))*townLit;}`,
  tick() {
    const k = this.night; TownArt.night.value = k; TownArt.wet.value = clamp(Settings.get('townWet') ?? 1, 0, 1.5); TownArt.edge.value = k * clamp(Settings.get('townEdges') ?? 1, 0, 1.5);
    if (k === this.k) return; this.k = k;
    // the fog: the town's deep blue at k 0, near black (a hint of blue for depth) at full night, a little thicker so distance falls into it
    World.fogBaseTarget.setRGB(lerp(.016, .004, k), lerp(.022, .006, k), lerp(.036, .011, k)); World.fogDensityTarget = lerp(.0018, .0042, k);
  },
  // the room's lights (render.js: the hemisphere, the moon and the fire) down in the town at night, back elsewhere; through Lit's bases,
  // so a parry's blackout and the club's own night (club.js night(), which scales the same bases) still multiply on top
  frame() {
    TownHaze.frame();
    if (!this.room) this.room = Lit.items.filter((it) => it.o && it.o.isLight && typeof it.base === 'number' && (it.o.parent === R.scene || it.o.parent === R.world));
    const k = !R.gpu && (TownStructure.active || World.arenaNight) ? this.night : 0, m = 1 - (1 - this.ROOM) * k; // (the arcade's night rooftop too: world.js buildArenaNight) // (every frame while on: Lit.apply rewrites them on a blackout)
    if (m === 1 && this.m === 1) return; this.m = m; for (const it of this.room) it.o.intensity = it.base * Lit.k * m;
    // the parry's own light (render.js's flash point light, fi × 10 over 12 m): the night layer keeps the room's light to a trace, so the
    // town shader adds the flash back at its old weight itself, and mirrors it in the wet floor (the welding light on the street)
    this.flash.copy(LightRig.flashColor).multiplyScalar(LightRig.flashI * 10 * k);
    // the lifted floor's setting, and the bodies standing on it (the heroes, the partner, the nearest of the rest) for their soft shadows
    this.floorK.value = clamp(Settings.get('townFloor') ?? 1, 0, 1.5) * k; const F = this.feet; let n = 0;
    { const hv = typeof Campaign !== 'undefined' && this.GROUND[Campaign.place + ':' + World.variant] ? Campaign.place + ':' + World.variant : null, id = hv || (typeof Campaign !== 'undefined' && this.GROUND[Campaign.place] ? Campaign.place : 'slate');
      { const a = typeof Campaign !== 'undefined' && this.ART[Campaign.place]; this.art.value = (typeof a === 'function' ? a() : a || 0) * k; } // (a place's ART may read its hour: home's night pools deeper)
      { const wk = this.WALLK[(typeof Campaign !== 'undefined' ? Campaign.place : '') + ':' + World.variant] ?? 1; if (wk !== this.wk) { this.wk = wk; this.wallC.copy(this.wall0).multiplyScalar(wk); } }
      if (id !== this.gId) { this.gId = id; const [c, p, q, a, b] = this.GROUND[id]; this.floorC.set(c); this.gP.set(...p); this.gQ.set(...q); this.gA.set(a || 0); this.gB.set(b || 0); } }
    const put = (b) => { if (n < 8 && b && b.alive !== false && b.x !== undefined) F[n++].set(b.x, b.z, .55, b.y || 0); };
    put(Player); if (typeof Partner !== 'undefined' && Partner.here) put(Partner); for (const e of Enemies.list) put(e); for (const w of TownFolk.list) put(w); for (; n < 8; n++) F[n].set(0, 0, 0, 0);
  },
};
// Light in the air (HQ, 2026-10-30, FB-1168; the desktop first, FB-1167): the lamps' and floods' cones from their heads to the ground, a haze
// round each sign in its own colour, and nowhere else: no fog over the place, the black stays black ("tiny, very bright highlights in black";
// a grey veil is the failure). Each volume an instance drawn on its back faces (what stands in front cuts it, the floor bounds it), marched
// inside only, out with its fixture, cut with the world's light on a parry (Lit.k). Settings → Light in the air (townHaze); 0 is the look before.
const TownHaze = {
  list: [], meshes: [], u: { uK: { value: 0 } },
  cone(x, y, z, h, r, color, parent, light) { this.list.push({ k: 0, x, y, z, h, r, color, parent, light }); },
  glow(x, y, z, w, h, yaw, color, parent) { this.list.push({ k: 1, x, y, z, w, h, yaw, color, parent }); },
  clear() { for (const m of this.meshes) { m.parent && m.parent.remove(m); m.geometry.dispose(); m.dispose(); } this.meshes = []; this.list = []; },
  VERT: `attribute vec3 hc; varying vec3 vW; varying vec3 vC; flat varying mat4 vM; flat varying mat4 vI;
void main(){ vM = modelMatrix * instanceMatrix; vI = inverse(vM); vec4 w = vM * vec4(position, 1.); vW = w.xyz; vC = hc; gl_Position = projectionMatrix * viewMatrix * w; }`,
  // the march: from where the ray enters the volume's bounding sphere to the back face (or what stands in front of it), jittered per pixel
  FRAG: (cone) => `uniform float uK; varying vec3 vW; varying vec3 vC; flat varying mat4 vM; flat varying mat4 vI;
void main(){ vec3 ro = cameraPosition, rd = vW - ro; float tF = length(rd); rd /= tF;
  vec3 c = vM[3].xyz${cone ? ' - vec3(0., length(vM[1].xyz) * .5, 0.)' : ''}; float R = ${cone ? 'length(vec2(length(vM[0].xyz), length(vM[1].xyz) * .5))' : 'max(length(vM[0].xyz), max(length(vM[1].xyz), length(vM[2].xyz)))'};
  vec3 oc = ro - c; float b = dot(oc, rd), q = dot(oc, oc) - R * R, D = b * b - q; if (D <= 0.) discard; float tN = max(0., -b - sqrt(D)); tF = min(tF, -b + sqrt(D)); if (tF <= tN) discard;
  float j = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453), dt = (tF - tN) / 10., acc = 0.;
  for (int i = 0; i < 10; i++) { vec3 p = (vI * vec4(ro + rd * (tN + (float(i) + j) * dt), 1.)).xyz;
    ${cone ? `float h = -p.y; if (h <= 0. || h >= 1.) continue; float rr = length(p.xz) / max(h, .001); acc += pow(max(0., 1. - rr), 1.6) * pow(1. - h, 1.8) * (.5 + .5 * exp(-h * 4.));`
    : `float d2 = dot(p, p); if (d2 >= 1.) continue; float f = 1. - d2; acc += f * f;`} }
  gl_FragColor = vec4(vC * acc * dt * uK, 1.); }`,
  build(G) {
    if (!this.list.length) return;
    const make = (k, geo) => { const L = this.list.filter((v) => v.k === k); if (!L.length) return;
      const mat = window.WGPU ? WGPU.Looks.haze(this.u, !k) : new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: this.VERT, fragmentShader: this.FRAG(!k), side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }); // (on WebGPU written natively: js/webgpu/looks.js)
      const m = new THREE.InstancedMesh(geo, mat, L.length), hc = new Float32Array(L.length * 3), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), c = new THREE.Color();
      L.forEach((v, i) => { c.set(v.color); // (strength per kind: a cone's light is its lamp's; a sign's haze is its letters', fainter)
        const s = k ? .26 : 2.6; hc[i * 3] = c.r * s; hc[i * 3 + 1] = c.g * s; hc[i * 3 + 2] = c.b * s;
        if (k) M.compose(new THREE.Vector3(v.x, v.y, v.z), Q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), v.yaw || 0), new THREE.Vector3(v.w * .62, v.h * .5 + 1.1, 1.3));
        else M.compose(new THREE.Vector3(v.x, v.y, v.z), Q.identity(), new THREE.Vector3(v.r, v.h, v.r));
        m.setMatrixAt(i, M); v.i = i; v.m = m; v.M = M.clone(); });
      geo.setAttribute('hc', new THREE.InstancedBufferAttribute(hc, 3)); m.frustumCulled = false; m.renderOrder = 5; m.visible = false; G.add(m); this.meshes.push(m); };
    make(0, new THREE.ConeGeometry(1, 1, 20, 1, true).translate(0, -.5, 0)); make(1, new THREE.SphereGeometry(1, 16, 10));
  },
  frame() {
    const k = TownStructure.active || World.arenaNight ? clamp(Settings.get('townHaze') ?? 0, 0, 2) * TownLook.night : 0;
    this.u.uK.value = k * Lit.k; for (const m of this.meshes) m.visible = k > 0;
    if (k > 0 && (this.t = (this.t || 0) + 1) % 12 === 0) { const Z = new THREE.Matrix4().makeScale(0, 0, 0); // (a broken lamp or sign loses its light in the air too)
      for (const v of this.list) if (v.m && v.dead !== !v.parent.alive) { v.dead = !v.parent.alive; v.m.setMatrixAt(v.i, v.dead ? Z : v.M); v.m.instanceMatrix.needsUpdate = true; } }
  },
};
// The heroes in their pool (HQ, 2026-10-30, FB-1168, step 2): the practical nearest them casts: a depth map from the lamp's head looking down
// (the town and the figures, nothing else), sampled by the town shader for that lamp's own light, so a body's shadow falls in its pool and a
// wall between the lamp and a floor stops the light. One map, following the heroes; three's shadow lights stay out of it (they'd light and
// recompile every material). Settings → Bodies in the light (townShade); 0 is the look before.
const TownShade = {
  S: 1024, rt: null, cam: null, mat: null, off: [], cc: new THREE.Color(), // (reused every frame: AGENTS §4.2)
  hideCb(o) { if (o.material && (o.material.transparent || o.material.blending === THREE.AdditiveBlending || o.isPoints)) TownShade.off.push(o); },
  u: { tex: { value: null }, M: { value: new THREE.Matrix4() }, i: { value: -1 } },
  frame() {
    if (R.gpu) return; // (?gpu=1: real shadow maps from the place's spots, js/webgpu/light.js)
    const k = TownStructure.active || World.arenaNight ? clamp(Settings.get('townShade') ?? 0, 0, 1) * TownLook.night : 0; this.u.i.value = -1; if (!k) return;
    const hx = [Player.x], hz = [Player.z]; if (typeof Partner !== 'undefined' && Partner.here) { hx.push(Partner.x); hz.push(Partner.z); }
    let best = null, bd = 1e9; for (const v of TownHaze.list) { if (v.k || !v.light || v.dead || !v.parent.alive) continue; for (let j = 0; j < hx.length; j++) { const d = Math.hypot(v.x - hx[j], v.z - hz[j]) / v.r; if (d < bd) { bd = d; best = v; } } }
    if (!best || bd > 1.6) return; const idx = TownArt.lights.indexOf(best.light); if (idx < 0 || idx >= 32) return;
    if (!this.rt) { this.rt = new THREE.WebGLRenderTarget(this.S, this.S); this.cam = new THREE.PerspectiveCamera(90, 1, .5, 12); this.mat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); this.u.tex.value = this.rt.texture; } // (depth packed in colour: read back by checks)
    const c = this.cam; c.position.set(best.x, best.y, best.z); c.up.set(0, 0, -1); c.lookAt(best.x, 0, best.z); c.fov = Math.min(140, 2 * Math.atan(best.r * 1.7 / Math.max(1, best.h)) * 180 / Math.PI); c.far = best.h + 2; c.updateProjectionMatrix(); c.updateMatrixWorld();
    const sc = R.scene, rr = R.renderer, prev = rr.getRenderTarget(), bg = sc.background, fx = R.fxGroup.visible; sc.overrideMaterial = this.mat; sc.background = null; R.fxGroup.visible = false; for (const m of TownHaze.meshes) m.visible = false;
    const off = this.off; off.length = 0; R.world.traverseVisible(this.hideCb); for (const o of off) o.visible = false; // (the pools' washes, the signs, the glass: no shadow; the pools lie 4.5 cm over the floor and shadowed it all)
    const cc = rr.getClearColor(this.cc), ca = rr.getClearAlpha(); rr.setRenderTarget(this.rt); rr.setClearColor(0xffffff, 1); rr.clear(); rr.render(sc, c); rr.setClearColor(cc, ca); rr.setRenderTarget(prev); for (const o of off) o.visible = true; sc.overrideMaterial = null; sc.background = bg; R.fxGroup.visible = fx; for (const m of TownHaze.meshes) m.visible = TownHaze.u.uK.value > 0;
    this.u.M.value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); this.u.i.value = idx;
  },
};
// The places' own people (the user, 2026-10-30, FB-1171: "it's all looking very drafty": a place is finished when it's lived in): townsfolk
// the builders set down (TownFolk.add: where, which way, a kind of body, standing or walking a line and back), made with the place (Day 2's
// townsfolk bodies: an enemy type's build, a pale rim, no blue eyes), stepped each frame, gone with it. The story's own scenes keep theirs.
const TownFolk = {
  spots: [], list: [],
  add(x, z, yaw, o = {}) { this.spots.push({ x, z, yaw, ...o }); },
  clear() { for (const w of this.list) w.dispose(); this.list = []; this.spots = []; },
  build() {
    if (typeof Day2 === 'undefined' || Game.mode === 'arcade') return; // (a place's people in the story and exploring it; the arcade's floor is a fight's)
    this.spots.forEach((s, i) => { const w = Day2.townBody(s.kind || 'gunner', s.x, s.z, s.yaw, i + 3); w.spot = s; w.dir = 1; this.list.push(w); });
  },
  tick(dt) {
    for (const w of this.list) { const s = w.spot;
      if (s.walk) { const ax = s.axis === 'x', to = w.dir > 0 ? s.walk[ax ? 0 : 1] : (ax ? s.x : s.z), at = ax ? w.x : w.z, d = to - at; if (Math.abs(d) < 0.3) w.dir = -w.dir;
        const v = Math.sign(d) * 1.1; w.step(dt, ax ? v : 0, ax ? 0 : v, 4); }
      else { w.step(dt, 0, 0, 4); w.face(w.x + Math.sin(s.yaw), w.z + Math.cos(s.yaw), dt, 3); }
      w.update(dt); }
  },
};
{ const r0 = R.render; R.render = function () { TownLook.frame(); TownShade.frame(); return r0.apply(this, arguments); }; }
