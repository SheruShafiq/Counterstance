// Astra III. Positions are in world metres and dt is the simulation substep in seconds.
// Opt in by constructing one engine for a scene; sample its continuous systems after solveRig.
import * as T from 'three/webgpu';
import {
  attribute, cameraPosition, color, float, mix, mx_fractal_noise_float, mx_noise_float,
  positionGeometry, positionLocal, positionWorld, normalView, positionViewDirection, select, smoothstep, vec3,
} from 'three/tsl';
import { Light } from './light.js';

export const pigment = Object.freeze({
  paper: '#f4efe4', steel: '#d9ecff', ink: '#0c0b12', cyan: '#8ff4ff', electric: '#2fd4ff',
  gold: '#ffcf5a', ember: '#ff7a2e', flame: '#c4401a', soot: '#161218', ash: '#1b161e',
  thermalCore: '#fff4d2', critical: '#ff2d4a', danger: '#b3122b',
});
const V = (x=0,y=0,z=0) => new T.Vector3(x,y,z);
const UP = V(0,1,0), X = V(1,0,0), TAU = Math.PI*2;
const sat = T.MathUtils.clamp;
const unit = x => sat(x,0,1);
const rgb = Object.fromEntries(Object.entries(pigment).map(([k,c])=>[k,new T.Color(c)]));
const rand = (a,b) => a+(b-a)*Math.random();
const around = a => V(Math.cos(a),0,Math.sin(a));
const rotate = new T.Object3D(), axis = V(), shade = new T.Color();
const orbitTurn = new T.Quaternion();


function ribbonArc() {
  const pos=[], indices=[];
  for(let i=0;i<=40;i++) {
    const t=i/40, a=2.65*t;
    const half=.045*Math.pow(Math.sin(Math.PI*t),.8)*(1.4-t);
    for(const r of [1-half,1+half]) pos.push(r*Math.cos(a),r*Math.sin(a),.045*Math.sin(a*2));
    const j=i*2;
    if(i) indices.push(j-2,j-1,j,j,j-1,j+1);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setIndex(indices); g.computeVertexNormals();
  return g;
}

// The same parcel mesh carries soot, dust and vapor. Local noise travels with each parcel.
// The flame field is evaluated in world space relative to its own ignition point, so
// adjacent lobes have one luminous interior and differently lit outer faces.
function puffMaterial(aerosol=false) {
  const m=new T.MeshStandardNodeMaterial({roughness:1,metalness:0,transparent:aerosol,depthWrite:!aerosol});
  const data=attribute('parcel','vec4'), seed=data.x, age=data.y;
  const local=positionGeometry;
  const coord=local.mul(1.13).add(vec3(seed,age.mul(-1.3),seed.mul(.37)));
  const billow=mx_fractal_noise_float(coord,3,2,.48);
  const center=attribute('parcelCenter','vec3');
  m.positionNode=positionLocal.add(positionLocal.sub(center).mul(billow.mul(.32)));
  const swirl=mx_fractal_noise_float(coord.mul(1.53).add(billow.mul(.49)),3,2,.49);
  const core=attribute('ignition','vec3');
  const radius=positionWorld.distance(core).div(data.w.max(.03));
  // Integrate three strata of the parcel along its view chord. Smoke on a near face
  // attenuates the fire behind it; an oblique view sees a different hot interior.
  const viewRay=positionWorld.sub(cameraPosition).normalize();
  const depth=center.sub(positionWorld).dot(viewRay).max(0).mul(2);
  let transmission=float(1),litDepth=float(0);
  if(!aerosol)for(const f of [.17,.50,.83]) {
    const inside=positionWorld.add(viewRay.mul(depth.mul(f))).sub(core).div(data.w.max(.03));
    const turbulent=mx_noise_float(inside.mul(3.2).add(vec3(0,age.mul(-1.6),seed.mul(.023))));
    const density=smoothstep(-.55,.48,turbulent).mul(.57).add(.19);
    const inner=float(1.04).sub(inside.length().mul(.49)).add(turbulent.mul(.20)).clamp();
    litDepth=litDepth.add(transmission.mul(density).mul(inner));
    transmission=transmission.mul(float(1).sub(density));
  }
  const heat=float(.72).sub(radius.mul(.38)).sub(age.mul(.74)).add(swirl.mul(.33))
    .add(litDepth.mul(.64)).clamp();
  const fire=data.z.greaterThan(1.5), steam=data.z.lessThan(.5);
  const zones=(a,b)=>smoothstep(a,b,heat);
  const flame=mix(mix(color(pigment.flame),color(pigment.ember),zones(.37,.40)),
    mix(color(pigment.gold),color(pigment.thermalCore),zones(.75,.79)),zones(.59,.62));
  const fleck=smoothstep(-.05,.08,swirl);
  const dust=mix(vec3(.14,.125,.11),vec3(.22,.205,.18),fleck);
  const vapor=mix(vec3(.22,.32,.38),vec3(.45,.55,.61),fleck);
  m.colorNode=select(fire,mix(color(pigment.ash),vec3(.075,.054,.056),smoothstep(-.4,.4,swirl)),select(steam,vapor,dust));
  m.emissiveNode=select(fire,flame.mul(zones(.19,.27)).mul(heat.mul(1.40)),vec3(0)).mul(Light.whiteNode());
  m.maskNode=swirl.add(.76).greaterThan(smoothstep(.43,1,age).mul(1.18));
  if(aerosol) {
    // Optical thickness of a spherical parcel along the view ray. Overlapping
    // parcels accumulate density while their edges transmit the star and the ground.
    const chord=normalView.dot(positionViewDirection).abs().clamp();
    const density=chord.pow(.77).mul(smoothstep(-.5,.38,swirl).mul(.7).add(.21));
    m.opacityNode=density.mul(select(steam,.43,.70)).mul(float(1).sub(smoothstep(.35,1,age)));
    m.emissiveNode=select(steam,vec3(.095,.16,.19),vec3(.046,.036,.027)).mul(Light.whiteNode());
  }
  return m;
}

function solidMaterial(lit) {
  const m=lit?new T.MeshStandardNodeMaterial({roughness:.72,metalness:.18}):
    new T.MeshBasicNodeMaterial({side:T.DoubleSide});
  const glow=attribute('astraGlow','vec3');
  if(lit) {m.colorNode=vec3(.095,.080,.072); m.emissiveNode=glow.mul(Light.whiteNode());}
  else m.colorNode=glow.mul(Light.whiteNode());
  return m;
}

// Fixed storage, compacted into one instanced draw per primitive each frame.
class Batch {
  constructor(parent,name,geometry,material,capacity,volume=false) {
    this.capacity=capacity; this.cursor=0; this.volume=volume;
    this.slots=Array.from({length:capacity},()=>({
      age:0,life:0,p:V(),v:V(),origin:V(),normal:V(),q:new T.Quaternion(),scale:V(),color:new T.Color(),
    }));
    const field=(name,n)=>{
      const a=new T.InstancedBufferAttribute(new Float32Array(capacity*n),n).setUsage(T.DynamicDrawUsage);
      geometry.setAttribute(name,a);return a;
    };
    if(volume) {this.parcel=field('parcel',4);this.ignition=field('ignition',3);this.center=field('parcelCenter',3);}
    else this.radiance=field('astraGlow',3);
    this.mesh=new T.InstancedMesh(geometry,material,capacity);
    this.mesh.name=name;this.mesh.count=0;this.mesh.frustumCulled=false;
    this.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    parent.add(this.mesh);
  }
  spawn(p,v,life) {
    let index=this.cursor;
    if(this.slots[index].life>0) {
      const free=this.slots.findIndex(slot=>slot.life===0);
      if(free>=0)index=free;
    }
    const s=this.slots[index];this.cursor=(index+1)%this.capacity;
    s.p.copy(p);s.v.copy(v);s.origin.copy(p);s.life=life;s.age=0;s.seed=rand(1,90);
    s.size=1;s.heat=1;s.kind='';s.scale.set(1,1,1);s.normal.copy(UP);s.q.identity();
    s.grav=0;s.drag=0;s.curl=0;s.bounced=0;s.color.copy(rgb.paper);s.orbit=null;s.floor=undefined;
    return s;
  }
  flush() {
    let n=0;
    for(const s of this.slots) if(s.life>0) {
      rotate.position.copy(s.p);rotate.quaternion.copy(s.q);rotate.scale.copy(s.scale);rotate.updateMatrix();
      this.mesh.setMatrixAt(n,rotate.matrix);
      if(this.volume) {
        this.parcel.setXYZW(n,s.seed,s.age/s.life,s.mode,s.heat);
        this.ignition.setXYZ(n,s.origin.x,s.origin.y,s.origin.z);this.center.setXYZ(n,s.p.x,s.p.y,s.p.z);
      } else this.radiance.setXYZ(n,s.color.r,s.color.g,s.color.b);
      n++;
    }
    this.mesh.count=n;this.mesh.visible=n>0;
    if(n) {
      this.mesh.instanceMatrix.needsUpdate=true;
      for(const field of this.volume?[this.parcel,this.ignition,this.center]:[this.radiance])field.needsUpdate=true;
    }
  }
  clear(){for(const s of this.slots)s.life=0;this.cursor=0;this.flush();}
  dispose(){this.mesh.removeFromParent();this.mesh.geometry.dispose();this.mesh.material.dispose();this.mesh.dispose();this.slots.length=0;}
}

const HISTORY=.135, MAX_SAMPLES=40, SEGMENTS=96;
function bladeMaterial() {
  const m=new T.MeshBasicNodeMaterial({side:T.DoubleSide});
  const data=attribute('stroke','vec4'), u=data.x, r=data.y, speed=data.z, bend=data.w;
  const noise=mx_noise_float(vec3(u.mul(3.2),r.mul(38),bend.mul(.16)));
  const bristle=r.add(noise.mul(.055));
  const glint=smoothstep(float(1).sub(speed.mul(.082)).sub(.026),.995,bristle);
  const striation=smoothstep(.48,.52,bristle).mul(float(1).sub(smoothstep(.62,.65,bristle)));
  const wash=mix(color(pigment.ink),color(pigment.steel).mul(.29),striation);
  m.colorNode=mix(wash,mix(color(pigment.steel),color(pigment.paper).mul(1.65),speed),glint).mul(Light.whiteNode());
  const fracture=noise.add(u.mul(.72)).add(r.mul(.37)).add(speed.mul(.19));
  m.maskNode=fracture.greaterThan(float(.46).sub(glint.mul(.44)));
  return m;
}

export class BladeRibbonEmitter {
  constructor(engine) {
    this.fx=engine; this.clock=0;this.carry=0;this.history=[];this.free=[];
    for(let i=0;i<MAX_SAMPLES;i++)this.free.push({h:V(),t:V(),hv:V(),v:V(),time:0,bend:0});
    this.hCurve=new T.CatmullRomCurve3();this.tCurve=new T.CatmullRomCurve3();
    const g=new T.BufferGeometry(), rails=5, verts=(SEGMENTS+1)*rails;
    this.positions=new T.BufferAttribute(new Float32Array(verts*3),3).setUsage(T.DynamicDrawUsage);
    this.stroke=new T.BufferAttribute(new Float32Array(verts*4),4).setUsage(T.DynamicDrawUsage);
    g.setAttribute('position',this.positions);g.setAttribute('stroke',this.stroke);
    const idx=[];
    for(let i=0;i<SEGMENTS;i++)for(let r=0;r<rails-1;r++) {
      const a=i*rails+r;idx.push(a,a+1,a+rails,a+1,a+rails+1,a+rails);
    }
    g.setIndex(idx);g.setDrawRange(0,0);
    this.mesh=new T.Mesh(g,bladeMaterial());this.mesh.frustumCulled=false;this.mesh.name='Swept steel';
    engine.groups.core.add(this.mesh);this.mesh.visible=false;
  }
  sample(basePos,tipPos,dt) {
    if(!(dt>0)||!Number.isFinite(dt))return;
    const hist=this.history;
    if(dt>HISTORY || hist.length && hist.at(-1).h.distanceTo(basePos)>1.5)this.reset();
    if(!this.free.length)this.free.push(hist.shift());
    const s=this.free.pop(),prev=hist.at(-1);
    s.h.copy(basePos);s.t.copy(tipPos);s.time=this.clock;s.hv.set(0,0,0);s.v.set(0,0,0);s.bend=0;
    if(prev) {
      s.hv.subVectors(basePos,prev.h).divideScalar(dt);
      s.v.subVectors(tipPos,prev.t).divideScalar(dt);
      const speed=s.v.length();
      if(speed>.001 && prev.v.lengthSq()>.001)s.bend=s.v.angleTo(prev.v)/Math.max(.015,prev.t.distanceTo(tipPos));
      if(speed>4) {
        this.carry+=Math.min(speed,55)*dt*6;
        while(this.carry>=1) {
          this.carry--;const f=Math.random();
          const p=V().lerpVectors(prev.t,tipPos,f), v=s.v.clone().multiplyScalar(rand(.045,.15));
          v.add(around(rand(0,TAU)).multiplyScalar(.45));v.y+=rand(-.5,.7);
          this.fx.spark(p,v,'steel',rand(.07,.19),rand(.004,.009));
        }
        this.fx.light('blade',tipPos,rgb.steel,Math.min(15,speed*.48),.075);
      }
    }
    hist.push(s);
  }
  advance(dt) {
    this.clock+=dt;const h=this.history;
    while(h.length && this.clock-h[0].time>HISTORY)this.free.push(h.shift());
  }
  flush() {
    const h=this.history, n=Math.min(SEGMENTS,Math.max(0,(h.length-1)*4));
    this.mesh.visible=n>0 && h.some(s=>s.v.lengthSq()>3);
    if(!this.mesh.visible)return;
    for(const [curve,key] of [[this.hCurve,'h'],[this.tCurve,'t']]) {
      curve.points.length=h.length;for(let i=0;i<h.length;i++)curve.points[i]=h[i][key];
    }
    const p=V(),tip=V(),out=V(),velocity=V(),previousVelocity=V(),baseVelocity=V(),tipVelocity=V();
    const rails=[0,.47,.68,.89,1];
    let j=0;
    for(let i=0;i<=n;i++) {
      const t=i/n, loc=t*(h.length-1), a=h[Math.floor(loc)], b=h[Math.ceil(loc)], f=loc%1;
      this.hCurve.getPoint(t,p);this.tCurve.getPoint(t,tip);
      const speed=unit(T.MathUtils.lerp(a.v.length(),b.v.length(),f)/34);
      const bend=Math.min(4,T.MathUtils.lerp(a.bend,b.bend,f));
      const age=unit(1-(this.clock-T.MathUtils.lerp(a.time,b.time,f))/HISTORY);
      const width=(.20+.50*speed+.035*bend)*Math.pow(age,.72)*unit(speed*8);
      const prev=h[Math.max(0,Math.floor(loc)-1)];
      baseVelocity.lerpVectors(a.hv,b.hv,f);tipVelocity.lerpVectors(a.v,b.v,f);
      for(const r of rails) {
        const along=1-width*(1-r);
        out.lerpVectors(p,tip,along);
        velocity.lerpVectors(baseVelocity,tipVelocity,along);
        previousVelocity.lerpVectors(prev.hv,prev.v,along);
        const metresPerSecond=velocity.length(),elapsed=a.time-prev.time+(b.time-a.time)*f;
        const arcLength=elapsed*(metresPerSecond+previousVelocity.length())*.5;
        const curvature=arcLength>.001?velocity.angleTo(previousVelocity)/arcLength:0;
        this.positions.setXYZ(j,out.x,out.y,out.z);
        this.stroke.setXYZW(j++,age,r,unit(metresPerSecond/34),Math.min(4,curvature));
      }
    }
    this.positions.needsUpdate=this.stroke.needsUpdate=true;
    this.mesh.geometry.setDrawRange(0,n*24);
  }
  reset(){this.free.push(...this.history);this.history.length=0;this.carry=this.clock=0;this.mesh.visible=false;}
  dispose(){this.reset();this.mesh.geometry.dispose();this.mesh.material.dispose();this.mesh.removeFromParent();}
}

export class ParryClashSystem {
  constructor(fx){this.fx=fx;}
  emit(contactPos,bladeNormal,intensity=1) {
    const fx=this.fx,n=bladeNormal.clone().normalize(),k=sat(intensity,.15,2);
    if(!n.lengthSq())n.set(0,0,1);
    const side=V().crossVectors(Math.abs(n.y)>.96?X:UP,n).normalize().applyAxisAngle(n,.21);
    const lift=V().crossVectors(n,side);
    fx.light('parry',contactPos,rgb.cyan,92*k,.19);
    for(const [a,len,w] of [[0,.76,.045],[1.57,.35,.042],[.72,.24,.021]]) {
      const dir=side.clone().multiplyScalar(Math.cos(a)).addScaledVector(lift,Math.sin(a));
      fx.mark(fx.batches.core,contactPos,dir,V(w*k,len*k,w*k),rgb.paper,.055,2.9);
    }
    for(let i=0;i<3;i++) {
      const q=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(side,lift,n));
      q.multiply(new T.Quaternion().setFromAxisAngle(V(0,0,1),i*2.39+.22));
      const s=fx.arc(contactPos,q,rgb.electric,rand(.21,.32),(.62+i*.14)*k);
      s.kind='shock';s.flatten=.72+i*.06;
    }
    for(let i=0;i<Math.round(sat(40*k,32,48));i++) {
      const a=rand(0,TAU),v=side.clone().multiplyScalar(Math.cos(a)*1.25)
        .addScaledVector(lift,Math.sin(a)*.74).addScaledVector(n,rand(-.68,.78))
        .normalize().multiplyScalar(rand(3.0,12)*Math.sqrt(k));
      v.y+=.75;
      fx.spark(contactPos,v,'parry',rand(.32,.78),rand(.006,.014));
    }
    for(let i=0;i<9;i++){
      const a=rand(0,TAU),v=side.clone().multiplyScalar(Math.cos(a)*1.25)
        .addScaledVector(lift,Math.sin(a)*.84).addScaledVector(n,rand(-.6,.6));
      v.y+=.65;
      const p=contactPos.clone().addScaledVector(v,rand(.12,.28)*k).addScaledVector(lift,.12*k);
      fx.puff(p,v,0,rand(.095,.17)*k,rand(.34,.62),contactPos,1);
    }
  }
}

export class VolumetricBlastSystem {
  constructor(fx){this.fx=fx;}
  emit(origin,dir,power=1,groundY) {
    const fx=this.fx,k=sat(power,.18,2.5),d=dir.clone().normalize();
    if(!d.lengthSq())d.copy(UP);
    const base=origin.clone(),floor=Number.isFinite(groundY)?groundY:fx.ground(base);
    base.y=Math.max(base.y,floor+.045);
    const core=base.clone().addScaledVector(d,.24*k);
    fx.light('blast',core,rgb.ember,120*k,.43);
    // Stagger intersecting parcels along several branches of the pressure jet.
    for(let arm=0;arm<6;arm++){
      const a=arm*2.40, spread=around(a).multiplyScalar((arm===0?.10:rand(.62,1.14))*k);
      const jet=d.clone().multiplyScalar((arm===0?1.35:rand(.54,1.24))*k).add(spread);
      for(let j=0;j<4;j++) {
        const f=(j+.35)/4, p=base.clone().addScaledVector(jet,f*.58);
        p.addScaledVector(around(a+f*2),(.07+.22*f)*k);
        const v=jet.clone().multiplyScalar(1.0+f*2.25);v.y+=rand(.28,.65);
        const size=(.21+.175*Math.sin(f*2.8))*(arm===0?1.10:.82)*k;
        const s=fx.puff(p,v,2,size,rand(.52,.91),core,k,arm===0);
        s.elongate=1.03+f*.20;
        s.q.setFromUnitVectors(UP,jet.clone().normalize());
      }
    }
    for(let i=0;i<18;i++) {
      const radial=around(i*TAU/18+rand(-.15,.15)),p=base.clone().addScaledVector(radial,rand(.22,.48)*k);
      p.y=floor+rand(.055,.105)*k;const v=radial.multiplyScalar(rand(1.8,4.2)*k);v.y=rand(.06,.30);
      const s=fx.puff(p,v,1,rand(.12,.25)*k,rand(.37,.78),core,k);s.elongate=.53;
    }
    const collar=base.clone();collar.y=floor+.037;
    for(let i=0;i<2;i++) {
      const q=new T.Quaternion().setFromAxisAngle(UP,i*Math.PI+.4)
        .multiply(new T.Quaternion().setFromAxisAngle(X,-Math.PI/2));
      const s=fx.arc(collar,q,rgb.gold,.28,1.48*k);s.kind='shock';s.flatten=.93;
    }
    for(let i=0;i<50;i++){
      const v=around(rand(0,TAU)).multiplyScalar(rand(1.5,6.5)*k);
      v.addScaledVector(d,rand(1.4,6.7)*k);v.y+=rand(1.5,5.3)*k;
      const p=base.clone().addScaledVector(v,rand(.035,.105));
      const s=fx.spark(p,v,i%4===0?'chip':'thermal',rand(.46,1.08),rand(.009,.025)*k);
      s.floor=floor;
    }
  }
}

export class FootShearSystem {
  constructor(fx){this.fx=fx;this.travel=0;}
  sample(footPos,footVel,heading,overdriveTier,dt) {
    const fx=this.fx,speed=Math.hypot(footVel.x,footVel.z),floor=fx.ground(footPos);
    if(speed<2.8 || footPos.y-floor>.43 || !(dt>0)){this.travel=0;return;}
    this.travel+=speed*dt;
    if(this.travel<.24)return;
    this.travel%=.24;
    const d=V(footVel.x,0,footVel.z).normalize(),lead=V(heading.x,0,heading.z).normalize();
    if(!lead.lengthSq())lead.copy(d);
    const p=footPos.clone();p.y=floor+.021;
    const hue=overdriveTier>0?rgb.gold:rgb.steel;
    fx.mark(fx.batches.core,p,d,V(.019,.22,.016),rgb.ink,.38,1);
    fx.mark(fx.batches.core,p.clone().addScaledVector(V(-d.z,.22,d.x),.021),d,V(.008,.20,.007),hue,.19,.95);
    const plume=fx.puff(p.clone().addScaledVector(d,-.11).addScaledVector(UP,.085),d.clone().multiplyScalar(-.65).addScaledVector(UP,.38),
      1,rand(.10,.18),.43,p,1);plume.elongate=.63;
    for(let i=0;i<3;i++){
      const v=d.clone().multiplyScalar(-rand(1.3,3.8)).add(around(rand(0,TAU)).multiplyScalar(.7));
      v.y=rand(.7,1.8);fx.spark(p,v,overdriveTier>0?'thermal':'steel',rand(.22,.45),rand(.006,.012));
    }
    const wake=p.clone().addScaledVector(lead,-.12);wake.y+=rand(.10,.34);
    const q=new T.Quaternion().setFromAxisAngle(UP,Math.atan2(lead.x,lead.z)+Math.PI/2)
      .multiply(new T.Quaternion().setFromAxisAngle(X,rand(-.55,.55)));
    const s=fx.arc(wake,q,hue,.21,.31+Math.min(speed,14)*.025);
    s.kind='wake';s.v.copy(lead).multiplyScalar(-1.3);
  }
  reset(){this.travel=0;}
}

export class WeightChargeSystem {
  constructor(fx){this.fx=fx;this.phase=0;this.next=0;this.root=V();}
  sample(rootPos,charge01,weightTier,dt) {
    const fx=this.fx,c=unit(charge01),tier=sat(weightTier,0,5);
    this.root.copy(rootPos);this.root.y=fx.ground(rootPos);
    if(c<=.01 || !(dt>0)){this.next=0;return;}
    this.phase+=dt*(2.5+3*c+.28*tier);this.next-=dt;
    fx.light('weight',this.root.clone().addScaledVector(UP,.26),rgb.gold,
      (5+20*c)*(1+.31*Math.sin(this.phase*2.4)),.11);
    if(this.next>0)return;
    this.next+=.095-.032*c;
    for(let i=0;i<2;i++) {
      const a=this.phase+i*Math.PI,r=.61+c*.14;
      const q=new T.Quaternion().setFromAxisAngle(UP,-a)
        .multiply(new T.Quaternion().setFromAxisAngle(X,-1.23-i*.15));
      const center=this.root.clone();center.y+=.34+.20*i;
      const s=fx.arc(center,q,i?rgb.ember:rgb.gold,.145,r);
      s.kind='orbit';s.orbit=this.root;s.offset=.34+.20*i;
      const p=this.root.clone().addScaledVector(around(a),rand(.82,1.22));
      p.y+=.065;
      const dust=fx.puff(p,V(),1,rand(.07,.14),.54,this.root,1);
      dust.orbit=this.root;dust.angle=a;dust.radius=this.root.distanceTo(p);dust.elongate=.66;
      const chip=fx.spark(p,V(), 'chip',.42,rand(.012,.025));
      chip.orbit=this.root;chip.angle=a+.21;chip.radius=dust.radius;
      const emberPos=this.root.clone().addScaledVector(around(a+1.3),r);
      emberPos.y+=.12;
      const ember=fx.spark(emberPos,around(a+2.7).multiplyScalar(.56).addScaledVector(UP,1.35+c),'thermal',rand(.35,.68),rand(.009,.016));
      ember.grav=-.45;ember.curl=1.75;
    }
  }
  reset(){this.phase=this.next=0;}
}

export class AstraVFX {
  constructor(scene,{figure=null,groundAt=(x,z,y)=>World.groundAt(x,z,y+.3)}={}) {
    this.groundAt=groundAt;this.root=new T.Group();this.root.name='Astra III';scene.add(this.root);
    this.groups={};
    for(const name of ['core','volume','ejecta','light']) {
      const g=new T.Group();g.name='Astra '+name;this.groups[name]=g;this.root.add(g);
    }
    const solid=(group,name,g,n,lit=false)=>new Batch(this.groups[group],name,g,solidMaterial(lit),n);
    const puff=(group,n,aerosol=false)=>new Batch(this.groups[group],aerosol?'Suspended vapor and dust':group+' flame parcels',new T.IcosahedronGeometry(1,4),puffMaterial(aerosol),n,true);
    this.batches={
      core:solid('core','Contact and ground marks',new T.OctahedronGeometry(1),56),
      arc:solid('core','Pressure fronts and orbit strokes',ribbonArc(),48),
      spark:solid('ejecta','Cooling sparks',new T.OctahedronGeometry(1),256,true),
      chip:solid('ejecta','Tumbling fragments',new T.DodecahedronGeometry(1),64,true),
      kernel:puff('core',24),puff:puff('volume',96),aerosol:puff('volume',96,true),
    };
    this.figureUniforms=[];
    const materials=new Set();
    figure?.traverse(o=>{if(o.material)for(const m of [].concat(o.material))materials.add(m);});
    for(const m of materials)if(m.uniforms?.uFlashI && m.uniforms.uFlashColor && m.uniforms.uFlashPos){
      this.figureUniforms.push({u:m.uniforms,previousI:0,previousColor:null,previousPos:null});
    }
    this.lamps={};
    for(const key of ['blade','parry','blast','weight']) {
      const l=new T.PointLight(0xffffff,0,6,2);l.name='Astra '+key;l.visible=false;
      this.groups.light.add(l);this.lamps[key]={l,age:0,life:0,gain:0};
    }
    this.blade=new BladeRibbonEmitter(this);this.parry=new ParryClashSystem(this);
    this.blast=new VolumetricBlastSystem(this);this.foot=new FootShearSystem(this);
    this.weight=new WeightChargeSystem(this);this.bounces=0;
  }
  // Vee's ink and cloth shaders have a dedicated positional flash input. Bind the
  // brightest live point source while drawing, then give the game's flash back.
  render(draw) {
    let source=null;
    if(this.root.visible && this.groups.light.visible)for(const {l} of Object.values(this.lamps)){
      if(l.visible && (!source || l.intensity>source.intensity))source=l;
    }
    if(!source || !this.figureUniforms.length)return draw();
    const intensity=Math.min(2.8,Math.sqrt(source.intensity)*.21);
    for(const slot of this.figureUniforms){
      const u=slot.u;
      slot.previousI=u.uFlashI.value;slot.previousColor=u.uFlashColor.value;slot.previousPos=u.uFlashPos.value;
      if(u.uFlashI.value>intensity)continue;
      u.uFlashI.value=intensity;u.uFlashColor.value=source.color;u.uFlashPos.value=source.position;
    }
    try{return draw();}finally{
      for(const s of this.figureUniforms){
        s.u.uFlashI.value=s.previousI;s.u.uFlashPos.value=s.previousPos;s.u.uFlashColor.value=s.previousColor;
        s.previousPos=s.previousColor=null;
      }
    }
  }
  ground(p,fallback=0){const h=this.groundAt(p.x,p.z,p.y);return Number.isFinite(h)?h:fallback;}
  light(key,p,c,gain,life) {
    const s=this.lamps[key];s.l.position.copy(p);s.l.color.copy(c);s.l.visible=true;
    s.l.intensity=gain;s.life=life;s.age=0;s.gain=gain;
  }
  puff(p,v,mode,size,life,core,heat,kernel=false) {
    const s=(mode<2?this.batches.aerosol:kernel?this.batches.kernel:this.batches.puff).spawn(p,v,life);
    s.kind='puff';s.mode=mode;s.size=size;s.origin.copy(core);s.heat=heat;
    s.elongate=1;s.drag=mode===2?2.45:3.1;s.curl=mode===2?.62:.35;
    return s;
  }
  spark(p,v,kind,life,size) {
    const chip=kind==='chip',s=(chip?this.batches.chip:this.batches.spark).spawn(p,v,life);
    s.kind=kind;s.size=size;s.grav=chip?11:8.6;s.drag=chip?.48:1.35;s.curl=kind==='steel'?1.1:.38;
    return s;
  }
  arc(p,q,hue,life,size) {
    const s=this.batches.arc.spawn(p,V(),life);s.q.copy(q);s.color.copy(hue);s.tint=hue;s.size=size;return s;
  }
  mark(batch,p,dir,sc,hue,life,gain) {
    const s=batch.spawn(p,V(),life);s.kind='mark';s.q.setFromUnitVectors(UP,dir);
    s.normal.copy(sc);s.tint=hue;s.heat=gain;return s;
  }
  integrate(s,dt) {
    s.age+=dt;
    if(s.age>=s.life){s.life=0;return;}
    const u=s.age/s.life,fade=1-u;
    if(s.orbit && s.kind!=='orbit') {
      const a=s.angle+u*1.72,r=s.radius*(1-.59*u);
      s.p.set(s.orbit.x+Math.cos(a)*r,s.orbit.y+.06+Math.sin(Math.PI*u)*.15,s.orbit.z+Math.sin(a)*r);
    } else {
      s.v.y-=s.grav*dt;s.v.multiplyScalar(Math.exp(-s.drag*dt));
      if(s.curl){s.v.x+=s.curl*dt*Math.cos(s.seed+s.age*12);s.v.z+=s.curl*dt*Math.sin(s.seed+s.age*8);}
      s.p.addScaledVector(s.v,dt);
      if(s.grav>0 && s.v.y<0) {
        const floor=this.ground(s.p,s.floor)+s.size;
        if(s.p.y<floor) {
          s.p.y=floor;s.v.y*=-.42;s.v.x*=.72;s.v.z*=.72;s.bounced++;
          if(s.bounced<=2)this.bounces++;
          if(s.v.y<.12){s.v.y=0;s.grav=0;}
        }
      }
    }
    if(s.kind==='puff') {
      const r=s.size*(.62+1.05*Math.sin(u*2.1))*(1-.48*u*u);
      s.scale.set(r,r*s.elongate,r*.91);
    } else if(s.kind==='mark') {
      s.scale.copy(s.normal).multiplyScalar(Math.pow(fade,.55));s.color.copy(s.tint).multiplyScalar(s.heat);
    } else if(s.kind==='shock') {
      const r=s.size*(.22+1.1*(1-fade*fade));s.scale.set(r,r*s.flatten,r);
      s.color.copy(s.tint).multiplyScalar(.13+1.25*fade*fade);
    } else if(s.kind==='orbit'||s.kind==='wake') {
      if(s.kind==='orbit'){
        s.p.copy(s.orbit);s.p.y+=s.offset;
        s.q.premultiply(orbitTurn.setFromAxisAngle(UP,-dt*4));
      }
      const r=s.size*(.88+.20*u);
      s.scale.set(r,r*(s.kind==='orbit'?.76:.21),r);
      s.color.copy(s.tint).multiplyScalar((s.kind==='orbit'?1.1:.66)*fade);
    } else if(s.kind==='chip') {
      s.q.setFromEuler(rotate.rotation.set(s.seed+4*s.age,s.seed+8*s.age,s.seed+5*s.age));
      s.scale.set(1,.68,1.6).multiplyScalar(s.size*2*Math.min(1,fade*5));
      s.color.copy(rgb.soot).multiplyScalar(.18);
    } else {
      const speed=s.v.length();
      if(speed>.001)s.q.setFromUnitVectors(UP,axis.copy(s.v).divideScalar(speed));
      s.scale.set(s.size,Math.max(s.size,Math.min(.25,speed*.024)),s.size).multiplyScalar(.48+.52*fade);
      if(s.kind==='parry') {
        shade.copy(rgb.paper).lerp(rgb.electric,unit(u*4+.24)).lerp(rgb.ember,unit((u-.61)*3));
      } else if(s.kind==='steel')shade.copy(rgb.paper).lerp(rgb.steel,u);
      else shade.copy(rgb.gold).lerp(rgb.ember,unit(u*1.7)).lerp(rgb.flame,u*u);
      s.color.copy(shade).multiplyScalar(2.1*fade*fade);
    }
  }
  update(dt) {
    if(!Number.isFinite(dt)||dt<=0)return;
    // Large render deltas still collide at simulation frequency; expired slots need no catch-up.
    let remaining=Math.min(dt,2);
    while(remaining>1e-7){
      const step=Math.min(remaining,1/120);remaining-=step;
      for(const b of Object.values(this.batches))for(const s of b.slots)if(s.life>0)this.integrate(s,step);
      this.blade.advance(step);
      for(const [key,s] of Object.entries(this.lamps))if(s.life>0) {
        s.age+=step;const u=unit(s.age/s.life);
        s.l.intensity=s.gain*(1-u)**2;
        if(key==='parry')s.l.color.copy(rgb.paper).lerp(rgb.electric,unit(u*2.7));
        if(u===1){s.life=0;s.l.visible=false;}
      }
    }
  }
  flush(){for(const b of Object.values(this.batches))b.flush();this.blade.flush();}
  reset(){
    this.blade.reset();this.weight.reset();this.foot.reset();this.bounces=0;
    for(const b of Object.values(this.batches))b.clear();
    for(const s of Object.values(this.lamps)){s.life=s.l.intensity=0;s.l.visible=false;}
  }
  stats(){
    const out={};
    for(const [k,b] of Object.entries(this.batches))out[k]={capacity:b.slots.length,active:b.slots.filter(s=>s.life>0).length};
    return {pools:out,bladeSamples:this.blade.history.length,lights:Object.values(this.lamps).filter(s=>s.life>0).length,bounces:this.bounces};
  }
  dispose(){
    this.reset();this.blade.dispose();for(const b of Object.values(this.batches))b.dispose();
    for(const s of Object.values(this.lamps)){s.l.removeFromParent();s.l.dispose();}
    this.root.removeFromParent();this.root.clear();this.figureUniforms.length=0;
  }
}
export const VFX_ASTRA={create:(scene,options)=>new AstraVFX(scene,options)};
