import * as T from 'three/webgpu';
import { attribute, cameraPosition, color, float, mix, mx_noise_float, mx_fractal_noise_float, normalView, positionViewDirection, positionWorld, positionGeometry, select, smoothstep, uniform, vec3 } from 'three/tsl';
import { AstraVFX, pigment } from './vfx-astra.js';
import { Light } from './light.js';

const V = (x=0,y=0,z=0) => new T.Vector3(x,y,z);
const UP = V(0,1,0), FORWARD = V(0,0,1), TAU = Math.PI*2;
const {sin,cos,exp,sqrt,min,max,abs} = Math;
const clamp = x => Math.max(0,Math.min(x,1));
const rand = (a,b) => a+(b-a)*Math.random();
const heading = a => V(cos(a),0,sin(a));
const P = Object.fromEntries(Object.entries({...pigment, amber:'#ffe7a8', copper:'#ff9a3c'}).map(([k,v])=>[k,new T.Color(v)]));
const thermal = v => max(0,(v-26)/40);
const tierScale = l => Math.log1p(max(0,l))/Math.log(7);
// The pressure of a landing rises with vÃ‚Â². Use its fourth root for lengths so
// a tall fall reads from the chase camera without burying the character.
const impactScale = speed => sqrt((speed>100?100+36*Math.log1p((speed-100)/36):max(4,speed))/32);
const at = (p,r,a,y=0) => V(p.x+r*cos(a),p.y+y,p.z+r*sin(a));
const orbitRotation = new T.Quaternion();
const FLECK = new T.Color('#0b0908');
const railShade = [.40,1.58,.72,.24];
const buffer = (size,n) => new T.BufferAttribute(new Float32Array(size*n),n).setUsage(T.DynamicDrawUsage);

// Four rails give each stroke a lit spine and a dark reverse face, even edge-on.
// Curves are rebuilt in world metres from the current rig or contact surface.
class StrokeMesh {
  constructor(parent,capacity=32768) {
    this.capacity=capacity;
    const g=new T.BufferGeometry();
    this.pos=buffer(capacity,3);this.rgb=buffer(capacity,3);
    g.setAttribute('position',this.pos);g.setAttribute('strokeLight',this.rgb);
    this.indices=new T.BufferAttribute(new Uint16Array(capacity*6),1).setUsage(T.DynamicDrawUsage);
    g.setIndex(this.indices);
    const m=new T.MeshBasicNodeMaterial({side:T.DoubleSide});
    this.gain=uniform(1);
    m.colorNode=attribute('strokeLight','vec3').mul(Light.whiteNode()).mul(this.gain);
    this.tangent=V();this.side=V();this.rise=V();
    this.mesh=new T.Mesh(g,m);this.mesh.name='Dive pressure, fissures and blade light';
    this.mesh.frustumCulled=false;parent.add(this.mesh);this.reset();
  }
  reset(){this.n=0;this.k=0;this.mesh.visible=false;this.mesh.geometry.setDrawRange(0,0);}
  path(steps,point,width,hue,gain=1,normal=UP,depth=.34,edge=.022) {
    if(this.n+4*(steps+1)>this.capacity||width<.0004||gain<=0)return;
    let here=point(0),last=here;
    for(let i=0;i<=steps;i++){
      const u=i/steps,next=i===steps?here:point((i+1)/steps);
      const tangent=this.tangent.subVectors(next,last).normalize();
      const side=this.side.crossVectors(tangent,normal);
      if(side.lengthSq()<.001)side.crossVectors(tangent,FORWARD);
      side.normalize();
      const rise=this.rise.crossVectors(side,tangent).normalize();
      const w=width*(edge+(1-edge)*Math.pow(max(0,sin(Math.PI*u)),.63));
      const start=this.n;
      for(let j=0;j<4;j++) {
        const d=j%2?rise:side,amount=(j%2?w*depth:w)*(j<2?1:-1);
        const shade=railShade[j]*gain;
        this.pos.setXYZ(this.n,here.x+d.x*amount,here.y+d.y*amount,here.z+d.z*amount);
        this.rgb.setXYZ(this.n++,hue.r*shade,hue.g*shade,hue.b*shade);
        if(i){const a=start-4+j,b=start-4+(j+1)%4,idx=this.indices.array;
          idx[this.k++]=a;idx[this.k++]=b;idx[this.k++]=a+4;
          idx[this.k++]=b;idx[this.k++]=b+4;idx[this.k++]=a+4;}
      }
      last=here;here=next;
    }
  }
  flush(){
    this.mesh.visible=this.k>0;this.mesh.geometry.setDrawRange(0,this.k);
    for(const [attr,count] of [[this.pos,this.n*3],[this.rgb,this.n*3],[this.indices,this.k]]){
      attr.clearUpdateRanges();if(count)attr.addUpdateRange(0,count);attr.needsUpdate=true;
    }
  }
  dispose(){this.mesh.removeFromParent();this.mesh.geometry.dispose();this.mesh.material.dispose();}
}

// Each instance carries its launch and two terrain contacts. The vertex shader advances
// the ballistic arc and stretches the spark along its instantaneous velocity.
class SparkFlight {
  constructor(parent,ground,capacity=512){
    this.ground=ground;this.capacity=capacity;this.clock=uniform(0);
    const seed=new T.OctahedronGeometry(1);
    const g=new T.InstancedBufferGeometry().copy(seed);seed.dispose();
    this.fields={};
    for(const key of ['launch','speed','bounceA','bounceB','rebound','tint']){
      const a=new T.InstancedBufferAttribute(new Float32Array(capacity*4),4).setUsage(T.DynamicDrawUsage);
      this.fields[key]=a;g.setAttribute(key,a);
    }
    const a=attribute('launch','vec4'),v=attribute('speed','vec4'),b=attribute('bounceA','vec4'),c=attribute('bounceB','vec4');
    const rb=attribute('rebound','vec4'),tint=attribute('tint','vec4'),age=this.clock.sub(a.w);
    const hit=age.greaterThanEqual(b.w),last=age.greaterThanEqual(c.w);
    const t=select(last,float(0),select(hit,age.sub(b.w),age)).max(0);
    const base=select(last,c.xyz,select(hit,b.xyz,a.xyz)),vel=select(hit,rb.xyz,v.xyz);
    const pos=base.add(vel.mul(t)).sub(vec3(0,t.mul(t).mul(8),0));
    const axis=vel.sub(vec3(0,t.mul(16),0)),direction=axis.normalize();
    const side=direction.cross(vec3(.002,.003,1)).normalize(),n=side.cross(direction);
    const u=age.div(v.w.max(.001)).clamp(),cool=float(1).sub(smoothstep(.48,1,u));
    const shape=positionGeometry,s=tint.w.mul(cool);
    const m=new T.MeshBasicNodeMaterial();
    // At a bounce the streak shortens to the clearance under its centre.
    const surface=select(hit,c.y,b.y),crossing=select(hit,c.w,b.w);
    const clearance=select(crossing.greaterThan(v.w),float(1000),pos.y.sub(surface).max(0));
    const stretch=axis.length().mul(.016).min(clearance.div(direction.y.abs().max(.02))).mul(cool);
    m.positionNode=pos.add(side.mul(shape.x.mul(s))).add(n.mul(shape.z.mul(s)))
      .add(direction.mul(shape.y.mul(select(last,s,s.add(stretch)))));
    m.colorNode=mix(tint.xyz,tint.xyz.mul(vec3(.90,.33,.13)),u.mul(rb.w)).mul(cool.mul(2.8)).mul(Light.whiteNode());
    m.maskNode=age.greaterThanEqual(0).and(age.lessThan(v.w));
    this.mesh=new T.Mesh(g,m);this.mesh.name='GPU ballistic sparks';this.mesh.frustumCulled=false;parent.add(this.mesh);
    this.ends=new Float64Array(capacity);this.contacts=new Float64Array(capacity*2);this.reset();
  }
  contact(p,v,limit,skin) {
    // Bisect the first crossing, including a rising ramp overtaking a low spark.
    const evalAt=t=>V(p.x+v.x*t,p.y+v.y*t-8*t*t,p.z+v.z*t);
    let lo=0;
    for(let hi=min(limit,.08);hi>lo;hi=min(limit,hi+.08)){
      const q=evalAt(hi);
      if(q.y<=this.ground(q.x,q.z,evalAt(lo).y+.08)+skin){
        let right=hi;
        for(let i=0;i<6;i++){const mid=(lo+right)/2,s=evalAt(mid);if(s.y<=this.ground(s.x,s.z,evalAt(lo).y+.08)+skin)right=mid;else lo=mid;}
        const s=evalAt(right);s.y=this.ground(s.x,s.z,evalAt(lo).y+.08)+skin;return {p:s,t:right};
      }
      lo=hi;
    }
    return {p:evalAt(limit),t:limit+1};
  }
  spawn(p,v,hue,life,width,warm=1) {
    let i=this.cursor;
    if(this.ends[i]>this.clock.value){const free=this.ends.findIndex(t=>t<=this.clock.value);if(free>=0)i=free;}
    this.cursor=(i+1)%this.capacity;this.count=max(i+1,this.count);
    const skin=max(width,.018),floor=this.ground(p.x,p.z,p.y)+skin;
    if(p.y<floor){p=p.clone();p.y=floor;}
    const a=this.contact(p,v,life,skin),rebound=V(v.x*.67,max(.12,(16*a.t-v.y)*.45),v.z*.67);
    const b=a.t<life?this.contact(a.p,rebound,life-a.t,skin):a;
    const f=this.fields;
    f.launch.setXYZW(i,p.x,p.y,p.z,this.clock.value);f.speed.setXYZW(i,v.x,v.y,v.z,life);
    f.bounceA.setXYZW(i,a.p.x,a.p.y,a.p.z,a.t);f.bounceB.setXYZW(i,b.p.x,b.p.y,b.p.z,a.t+b.t);
    f.rebound.setXYZW(i,rebound.x,rebound.y,rebound.z,warm);f.tint.setXYZW(i,hue.r,hue.g,hue.b,width);
    this.contacts[i*2]=this.clock.value+a.t;this.contacts[i*2+1]=this.clock.value+a.t+b.t;
    this.ends[i]=this.clock.value+life;this.dirty=true;
  }
  update(dt) {
    const t=this.clock.value;this.clock.value+=dt;this.active=0;
    for(let i=0;i<this.count;i++){
      if(this.ends[i]>this.clock.value)this.active++;
      for(let k=2*i;k<=2*i+1;k++)if(this.contacts[k]>t&&this.contacts[k]<=min(this.ends[i],this.clock.value))this.bounces++;
    }
    this.mesh.geometry.instanceCount=this.count;this.mesh.visible=this.active>0;
    if(this.dirty){for(const a of Object.values(this.fields))a.needsUpdate=true;this.dirty=false;}
  }
  reset(){
    this.clock.value=this.cursor=this.count=this.active=this.bounces=0;this.ends.fill(0);this.contacts.fill(0);
    this.mesh.geometry.instanceCount=0;this.mesh.visible=false;
    this.fields.speed.array.fill(0);this.dirty=true;
  }
  dispose(){this.mesh.removeFromParent();this.mesh.geometry.dispose();this.mesh.material.dispose();}
}

function ring(fx,center,r,y,angle,length,width,hue,gain,fracture=.02,grounded=false) {
  fx.strokes.path(22,u=>{
    const a=angle+u*length,rr=r*(1+fracture*(sin(5*a+.6)+.4*sin(11*a)));
    const p=at(center,rr,a,y);
    if(grounded)p.y=fx.ground(p,center.y)+y;
    return p;
  },width,hue,gain);
}

// The relative wind divides at the stance. The boot wakes escape along
// opposite flanks; the blade sheds a shorter trail along the lee side.
function slipDirection(d,k){
  const right=d.right??V().subVectors(d.ftR,d.ftL);
  const forward=d.forward??V().crossVectors(right,UP);
  const dir=k===2?V().copy(forward).multiplyScalar(-.65).addScaledVector(right,.85):
    V().copy(right).multiplyScalar(k===0?-1:1).addScaledVector(forward,-.24);
  dir.y=0;return dir.normalize();
}

// A continuous, open-ended thermal boundary layer around each boot and the blade.
// The vertex rings flare, twist and taper along three different slipstreams. The
// shader cuts holes in their cooler membranes, leaving a luminous leading edge.
class PlasmaSheath {
  constructor(parent){
    const sections=22,sides=14,rails=sides+1,count=3*(sections+1)*rails;
    const g=new T.BufferGeometry(),uv=new Float32Array(count*3),indices=[];
    this.pos=buffer(count,3);this.sections=sections;this.sides=sides;
    for(let k=0;k<3;k++)for(let j=0;j<=sections;j++)for(let i=0;i<=sides;i++){
      const n=(k*(sections+1)+j)*rails+i,a=i/sides*TAU;
      uv.set([cos(a),j/sections,sin(a)],n*3);
      if(j<sections&&i<sides)indices.push(n,n+rails,n+1,n+1,n+rails,n+rails+1);
    }
    g.setAttribute('position',this.pos);g.setAttribute('flow',new T.BufferAttribute(uv,3));g.setIndex(indices);
    const m=new T.MeshBasicNodeMaterial({side:T.DoubleSide}),clock=this.clock=uniform(0),temp=this.temp=uniform(0);
    const flow=attribute('flow','vec3'),u=flow.y;
    const n=mx_fractal_noise_float(vec3(flow.x.mul(2.4),u.mul(5).sub(clock.mul(3.6)),flow.z.mul(2.4)),3,2,.48);
    const vein=float(.60).add(n.mul(.74)).sub(u.mul(.73)).add(temp.mul(.10));
    m.maskNode=vein.greaterThan(float(.13).add(u.mul(.14)));
    const hot=mix(color(pigment.flame),color(pigment.ember),smoothstep(.15,.43,vein));
    m.colorNode=mix(hot,mix(color(pigment.gold),color(pigment.thermalCore),smoothstep(.67,.89,vein)),
      smoothstep(.40,.63,vein)).mul(float(.59).add(vein.mul(1.05))).mul(Light.whiteNode());
    this.mesh=new T.Mesh(g,m);this.mesh.name='Re-entry boundary layer';this.mesh.frustumCulled=false;this.mesh.visible=false;parent.add(this.mesh);
  }
  draw(descent,impact){
    if(!descent.data && this.contactBoot && impact.age<.075){
      const k=max(0,1-impact.age/.075);
      this.mesh.scale.set(.6+.4*k,k*k,.6+.4*k);
      this.mesh.position.copy(this.contactBoot).multiply(this.mesh.scale).negate().add(impact.p);
      this.mesh.visible=k>.05;return;
    }
    this.contactBoot=null;this.mesh.position.set(0,0,0);this.mesh.scale.setScalar(1);
    const h=sqrt(descent.heat||0);this.mesh.visible=!!descent.data && h>.015;if(!this.mesh.visible)return;
    const {ftL,ftR,tip}=descent.data,t=descent.t;
    let n=0;
    for(const [k,base] of [ftL,ftR,tip].entries()){
      const flank=slipDirection(descent.data,k);
      for(let j=0;j<=this.sections;j++){
        const u=j/this.sections,turn=u*(2.5+.4*k)+t*5+k*2.39;
        const rad=(k===2?.044:.084)*h*(.15+1.23*sin(Math.PI*u)**.58+.74*(1-u))*(1+.16*sin(12*u+turn));
        const lean=(k===2?.24:.56)*(1-exp(-4.3*u))*h;
        const x=base.x+flank.x*lean+.10*u*h*sin(turn*1.6);
        const z=base.z+flank.z*lean+.12*u*h*cos(turn);
        const y=max(descent.groundY+.025,base.y-.06*h)+u*(k===2?.50:1)*descent.length*h;
        for(let i=0;i<=this.sides;i++){
          const a=TAU*i/this.sides+.6*u,fold=1+.22*sin(3*a+turn)+.12*sin(5*a-turn);
          this.pos.setXYZ(n++,x+cos(a)*rad*fold,y+.08*h*u*sin(a+turn),z+sin(a)*rad*fold);
        }
      }
    }
    this.clock.value=t;this.temp.value=h;this.pos.needsUpdate=true;
  }
  dispose(){this.mesh.removeFromParent();this.mesh.material.dispose();this.mesh.geometry.dispose();}
}

export class DiveDescentSystem {
  constructor(fx){this.fx=fx;this.reset();}
  reset(){this.t=0;this.boot=null;this.data=null;}
  sample(d,dt) {
    const {ftR,ftL,vy,groundY}=d;
    this.speed=max(0,-vy);this.heat=d.heat??thermal(this.speed);
    this.data=d;this.t+=dt;
    this.boot=V().lerpVectors(ftL,ftR,.5);
    this.groundY=groundY;this.length=min(2.4,.28+this.speed*.034);
    if(this.heat>0)this.fx.light('blast',this.boot,P.amber,17+29*this.heat,.08);
  }
  draw(){
    if(!this.data)return;
    const {ftR,ftL}=this.data,h=sqrt(this.heat);
    // Two attached slip streaks; a tap never draws a cage around the torso.
    for(const [k,boot] of [ftL,ftR].entries()){
      const flank=slipDirection(this.data,k);
      this.fx.strokes.path(7,u=>boot.clone().addScaledVector(flank,u*(.08+.22*h))
        .addScaledVector(UP,.03+u*this.length*(.36+.32*h)),.012+.009*h,
        h>.05?P.thermalCore:P.steel,.86+.48*h,flank);
    }
  }
}

// A fixed topology per event. Its branches grow along the sampled terrain and cool
// from an incandescent seam into the two dark lips of the torn surface.
function fissures(fx,p,r,count) {
  const paths=[];
  function branch(start,a,length,n,width,fork) {
    const pts=[start],step=length/n;
    for(let i=1;i<=n;i++){
      a+=rand(-.48,.48);const q=at(pts[i-1],step*rand(.70,1.20),a);
      q.y=fx.ground(q,p.y)+.035;pts.push(q);
      if(fork && i===3)branch(q,a-rand(.54,1.15),length*rand(.17,.40),3,width*.50,false);
    }
    paths.push({pts,width});
  }
  for(let i=0;i<count;i++)branch(at(p,.38,i),TAU*(i+rand(-.26,.26))/count,r*rand(.60,1.02),6,rand(.037,.068)*sqrt(r/4),true);
  return paths;
}
function drawFissures(fx,paths,growth,heat,shade,gain,clock=0) {
  for(const {pts,width,born} of paths){
    const reach=born===undefined?growth:clamp(.05+(clock-born)*4.6);
    const ageFade=born===undefined?1:clamp(1-(clock-born)/.48);
    if(!ageFade)continue;
    const sample=u=>{
      const s=clamp(u*reach)*(pts.length-1),i=min(pts.length-2,Math.floor(s));
      return V().lerpVectors(pts[i],pts[i+1],s-i);
    };
    fx.strokes.path(pts.length*2,sample,width*1.05*heat*ageFade,P.ink,1);
    fx.strokes.path(pts.length*2,u=>sample(u).addScaledVector(UP,.028),width*(.27+.36*heat)*heat*ageFade,shade,gain);
  }
}

// An incandescent ball of compressed air: white-hot where the eye looks
// through its middle, gold to amber toward the rim, added light only, so the
// pose stays readable through it and nothing reads as a solid shell.
class PressureDome {
  constructor(parent){
    const m=new T.MeshBasicNodeMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending});
    const facing=normalView.dot(positionViewDirection).abs().clamp();
    this.alpha=uniform(0);this.heat=uniform(1);
    const hot=mix(color('#ff5a1a'),color('#ff9a3c'),smoothstep(.2,.8,facing));
    m.colorNode=mix(hot,color('#fff4e0'),smoothstep(.9,.995,facing).mul(this.heat)).mul(facing.pow(2).mul(2.8).add(1.9)).mul(Light.whiteNode());
    m.opacityNode=facing.pow(1.2).mul(.72).add(.2).mul(this.alpha);
    this.mesh=new T.Mesh(new T.SphereGeometry(1,48,24),m);
    this.mesh.visible=false;parent.add(this.mesh);
  }
  strike(p,radius,life,start=.22){
    this.mesh.position.copy(p);this.radius=radius;this.life=life;this.age=0;this.start=start;this.mesh.visible=true;
    this.advance(0);
  }
  advance(dt){
    if(!this.mesh.visible)return;
    this.age+=dt;
    const u=clamp(this.age/this.life),r=this.radius*(this.start+(1-this.start)*(1-(1-u)**5));
    this.mesh.scale.set(r,r*.78,r);this.alpha.value=(1-u)**1.4;this.heat.value=1-.6*u;
    this.mesh.visible=u<1;
  }
  dispose(){this.mesh.removeFromParent();this.mesh.geometry.dispose();this.mesh.material.dispose();}
}

export class DiveImpactSystem {
  constructor(fx){this.fx=fx;this.reset();}
  reset(){this.age=Infinity;this.paths=[];this.force=1;}
  emit(origin,speed,heat=thermal(speed),radius=2.5+.1*speed){
    const fx=this.fx,p=origin.clone(),hot=heat>0;
    p.y=fx.ground(p,p.y);this.p=p;this.age=0;this.radius=radius;this.heat=heat;
    const k=this.force=impactScale(speed),density=fx.hybrid?.65:1;
    fx.sheath.contactBoot=fx.sheath.mesh.visible && fx.descent.boot?.clone();
    fx.dome.strike(p,hot?min(2.6,.25*radius):.92,hot?.29:.075,hot?.5:.22);
    this.paths=fissures(fx,p,radius*.80,Math.max(3,Math.round((4+4*k)*density*fx.motion)));
    const flash=p.clone().addScaledVector(UP,.38*k);
    fx.light('blast',flash,hot?P.copper:P.steel,(55+80*k*k)*fx.motion,.13+.055*k);

    // Low, dense air gets punched sideways first. Gaps between fans leave
    // the boots visible; the slower material behind each fan rolls into it.
    const fans=Math.round((8+6*k)*fx.motion*fx.dustAmount);
    for(let i=0;i<fans;i++){
      const angle=(i+rand(-.24,.24))*TAU/fans;
      for(let j=0;j<(fx.hybrid?1:3);j++){
        const a=angle+rand(-.14,.14),q=at(p,radius*rand(.16,.29),a);
        const v=heading(a).multiplyScalar((j?rand(9,14):rand(15,21))*k);
        v.y=rand(.3,1.3);
        fx.groundDust(q,v,(j?rand(.32,.54):rand(.47,.70))*min(k,1.35),
          rand(.54,.77)*min(1,k),1.85);
      }
    }
    const count=Math.ceil((11+26*k*k)*density*fx.motion);
    for(let i=0;i<count;i++){
      const a=(i+rand(-.4,.4))*TAU/count,q=at(p,rand(.20,.82)*k,a,.1*k);
      const v=heading(a).multiplyScalar(rand(4.5,13)*k);
      v.y=rand(2,5.2)*min(k,1.4);
      if(i%2===0)fx.spark(q,v,'chip',rand(.75,1.05),rand(.055,.105)*k);
      fx.flight.spawn(q,v,hot?(i%4?P.copper:P.thermalCore):P.steel,rand(.38,.84)*sqrt(k),rand(.012,.029)*k,+hot);
    }
  }
  draw(){
    const t=this.age,fx=this.fx,k=this.force,life=fx.hybrid?.48:.69;
    if(t>=life)return;
    const p=this.p,R=this.radius,heat=this.heat,fade=(1-t/life)**1.4;
    const hue=heat?new T.Color().copy(P.thermalCore).lerp(P.ember,clamp(t*5)).lerp(P.flame,clamp(t)):P.steel;
    drawFissures(fx,this.paths,1-.48*exp(-24*t),fade,hue,fade*2.7);
    const f=clamp(t/(heat?.24+.07*k:.15)),power=(1-f)**2;
    if(!power)return;
    const r=R*(heat?1:.48)*(.17+.84*(1-(1-f)**3));
    fx.impactCurtain.draw(fx,p,r,.18+.33*k*(1-f),.25+.58*k,t,(1-f*f)*.90);
    for(let j=0;j<8;j++){
      const a=j*TAU/8+.035;
      // A low crown already fully open when the boot stops. Its tips
      // travel outward while the short-lived luminous material cools.
      const ray=a+.26*sin(j*4.3),reach=(.78+1.4*abs(sin(j*2.4)))*k,drift=(1-power)*1.5*k;
      fx.strokes.path(8,u=>{
        const q=at(p,.22+drift+u*reach,ray+.096*u*sin(j));
        q.y=fx.ground(q,p.y)+.085+u*(.23+.46*abs(sin(j)))*k*power;return q;
      },
        (.042+.046*k)*power,heat?P.thermalCore:P.paper,(2.2+.65*cos(j))*power,heading(ray+.8));
    }
  }
}

export class DiveChargeSystem {
  constructor(fx){this.fx=fx;this.reset();}
  reset(){this.t=0;this.inhale=null;this.pulse=Infinity;this.level=-1;this.data=null;this.paths=[];this.grit=0;this.gritCenter=V();}
  sample(rootPos,tip,charge01,level,dt){
    const fx=this.fx,s=tierScale(level),c=clamp(charge01);
    this.t+=dt;this.pulse+=dt;
    const ground=fx.ground(rootPos),blade=tip.clone();blade.y=max(ground+.045,blade.y);
    this.data={root:rootPos.clone(),blade,ground,c,s};
    this.gritCenter.copy(rootPos);this.gritCenter.y=ground;
    if(level!==this.level){
      if(this.level<0 || level<this.level)this.paths=[];
      this.level=level;this.pulse=0;
      this.paths=this.paths.filter(path=>this.t-path.born<.48);
      const fresh=fissures(fx,this.gritCenter,.72+2.6*s,fx.hybrid?2:4);
      for(const path of fresh){path.born=this.t;this.paths.push(path);}
      // The ground can hold an endless charge. Retire only the oldest seams as the patch fills.
      if(this.paths.length>54)this.paths.splice(0,this.paths.length-54);
    }
    const p=blade.clone(),g=this.gain();p.y=max(ground+.22,blade.y+.09);
    fx.light('weight',p,P.gold,((13+43*s+9*c)*(1+.18*sin(this.t*(8+3*s)))+21*exp(-this.pulse*9))*g,.17);
    this.grit+=dt*(6+20*s)*fx.motion*g;
    while(this.grit>=1){
      this.grit--;const a=rand(0,TAU),r=rand(.51,1.35+.8*s),q=at(this.gritCenter,r,a,.08);
      const stone=fx.spark(q,V(),'chip',rand(.54,1.0),rand(.014,.034)*(1+.38*s));
      stone.kind='lift';stone.orbit=this.gritCenter;stone.angle=a;stone.radius=r;stone.height=rand(.17,.48+.72*s);
      if(this.pulse<.25){
        const dust=fx.puff(q,heading(a).multiplyScalar(-1.9),1,rand(.09,.17),.36,q,1);
        dust.elongate=.53;
      }
    }
  }
  // Nothing is held until the first level: a tap releases before the gather
  // can show, and a real charge fades in by .13 s.
  gain(){return this.level>0?1:clamp((this.t-.05)/.08);}
  draw(){
    if(!this.data)return;
    const {root,blade,ground,c,s}=this.data,fx=this.fx,t=this.t,g=this.gain();
    const gather=this.inhale??0;
    if(gather>.20){
      const u=this.inhale;
      for(let j=0;j<7;j++){
        const a=j*TAU/7+t*.58;
        fx.strokes.path(14,v=>{
          const r=.31+(1-u)**2*(.22+v*2.35);
          return at(root,r,a+v*(.8+.6*u),.16+v*(.38+.44*u)+.064*sin(v*15+j));
        },.024+.012*u,u>.32?P.paper:P.gold,2.1,heading(a));
      }
    }
    drawFissures(fx,this.paths,1,.6*g,P.gold,(.70+.60*exp(-this.pulse*4))*g,t);
    // Intermittent streams have a head and a tail. Vary their orbits around the
    // stance, then converge all endpoints onto the blade/ground intersection.
    const n=4+Math.floor(min(11,s*8));
    for(let i=0;i<n;i++){
      const head=(t*(.80+.42*c)+i*.618)%1,tail=max(0,head-(.25+.23*s));
      const visibility=clamp(head*10)*clamp((1-head)*11);
      fx.strokes.path(20,u=>{
        const f=tail+(head-tail)*u,a=i*2.399+.58*t+1.85*f+.35*sin(i);
        const r=(3.75-.88*c)*(1-f*f)*(1-gather)**2;
        const p=at(blade,r,a);p.y=ground+.055+(blade.y-ground)*f+sin(Math.PI*f)*(.16+.48*abs(sin(i*3.7))+.21*s);
        return p;
      },(.011+.012*s)*(i%3===0?1.40:1),gather>.32?P.paper:i%4?P.gold:P.amber,(1.05+.44*c)*visibility*g);
    }
    if(!gather && this.pulse<.55){const f=this.pulse/.55;
      const center=V(root.x,ground+.04,root.z);
      for(let j=0;j<5;j++)ring(fx,center,(.22+(2.0+1.4*s)*(1-f)**1.4),.06,j*TAU/5+t,.96,.035*(1-f),P.amber,1.22*(1-f)*g,.02,true);
    }
  }
}

// Cross-section of the compression front, from the low mist dragged behind it
// over the crest to the thin leading lip. Each slice samples its patch of floor.
class PressureCurtain {
  constructor(parent){
    this.profile=[[-1.28,.025,.02],[-.85,.16,.22],[-.43,.30,.46],[-.18,.92,.72],[-.07,1,.97],[0,.58,.68],[.09,.025,.06]];
    const count=96,rails=this.profile.length,g=new T.BufferGeometry(),indices=[];
    this.pos=buffer((count+1)*rails,3);
    const flow=new Float32Array((count+1)*rails*3);
    this.directions=[];
    for(let i=0;i<=count;i++){
      const a=i/count*TAU,x=cos(a),z=sin(a);
      this.directions.push([x,z,a]);
      for(let j=0;j<rails;j++){
        const k=i*rails+j;flow.set([x,this.profile[j][2],z],k*3);
        if(i<count && j<rails-1)indices.push(k,k+1,k+rails,k+1,k+rails+1,k+rails);
      }
    }
    g.setAttribute('position',this.pos);g.setAttribute('density',new T.BufferAttribute(flow,3));g.setIndex(indices);
    const m=new T.MeshBasicNodeMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending});
    const d=attribute('density','vec3');this.time=uniform(0);this.alpha=uniform(0);
    const n=mx_noise_float(vec3(d.x.mul(21),d.y.mul(2.6).sub(this.time.mul(5)),d.z.mul(21)));
    const mist=smoothstep(-.6,.6,n).mul(.56).add(.44);
    const crest=smoothstep(.70,.97,d.y);
    m.colorNode=mix(color('#e9bf88'),color('#fffaf1'),d.y).mul(crest.mul(1.7).add(.93)).mul(Light.whiteNode());
    const near=d.xz.dot(cameraPosition.sub(positionWorld).xz.normalize());
    const transmission=float(1).sub(smoothstep(.35,.95,near).mul(.70));
    m.opacityNode=d.y.mul(mist).add(crest.mul(.19)).mul(this.alpha).mul(transmission);
    this.mesh=new T.Mesh(g,m);this.mesh.frustumCulled=false;this.mesh.visible=false;parent.add(this.mesh);
  }
  draw(fx,origin,r,h,width,age,alpha){
    let k=0;
    for(const [x,z,a] of this.directions){
      const ripple=1+.09*sin(11*a-age*12)+.07*sin(17*a+age*7);
      const floor=fx.groundAt(origin.x+r*x,origin.z+r*z,origin.y);
      for(const [offset,height] of this.profile){
        const rr=max(.02,r+offset*width);
        this.pos.setXYZ(k++,origin.x+x*rr,(Number.isFinite(floor)?floor:origin.y)+.045+h*height*ripple,origin.z+z*rr);
      }
    }
    this.pos.needsUpdate=true;this.time.value=age;this.alpha.value=alpha*min(1.4,fx.motion);this.mesh.visible=true;
  }
  dispose(){this.mesh.removeFromParent();this.mesh.geometry.dispose();this.mesh.material.dispose();}
}

// The released front: a crisp white compression edge inside a wide luminous
// band of shocked air, mist dragged behind it and a low glow pushed ahead.
// Heights come from smoothed random values, never a regular sine; the mist
// is one even sheet (no floor patches) that thins as the front spends itself.
class FrontCurtain {
  constructor(parent){
    // [offset in widths, height, density]; density 1 is the leading face.
    this.profile=[[-.62,.01,0],[-.42,.03,.26],[-.24,.07,.7],[-.1,.26,.88],[-.02,1,1],[.02,.8,1],[.05,.35,1],[.08,.05,.97],[.2,.03,.9],[.4,.015,.62],[.62,.005,.0]];
    const count=128,rails=this.profile.length,g=new T.BufferGeometry(),indices=[];
    this.count=count;this.pos=buffer((count+1)*rails,3);
    const flow=new Float32Array((count+1)*rails*3),rise=new Float32Array((count+1)*rails);
    this.directions=[];
    for(let i=0;i<=count;i++){
      const a=i/count*TAU,x=cos(a),z=sin(a);
      this.directions.push([x,z,a]);
      for(let j=0;j<rails;j++){
        const k=i*rails+j;flow.set([x,this.profile[j][2],z],k*3);rise[k]=this.profile[j][1];
        if(i<count && j<rails-1)indices.push(k,k+1,k+rails,k+1,k+rails+1,k+rails);
      }
    }
    g.setAttribute('position',this.pos);g.setAttribute('density',new T.BufferAttribute(flow,3));g.setAttribute('rise',new T.BufferAttribute(rise,1));g.setIndex(indices);
    const m=new T.MeshBasicNodeMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending});
    const d=attribute('density','vec3'),y=attribute('rise','float');this.time=uniform(0);this.alpha=uniform(0);this.thin=uniform(0);this.seed=uniform(0);this.edge=uniform(1);
    const n=mx_fractal_noise_float(vec3(d.x.mul(9).add(this.seed),d.y.mul(3.1).sub(this.time.mul(4.2)),d.z.mul(9).sub(this.seed)),3,2.1,.55);
    // Churn, not patches: the noise only modulates an even sheet.
    const mist=n.mul(.22).add(.78);
    // The leading face: lit hardest at its foot and along its top rim, torn
    // vertically by the air rising through it.
    const face=smoothstep(.9,.97,d.y);
    const tear=mx_noise_float(vec3(d.x.mul(46).add(this.seed),y.mul(1.1).sub(this.time.mul(5)),d.z.mul(46))).mul(.5).add(.5);
    const foot=float(1).sub(y).pow(2.6),streak=smoothstep(.38,.78,tear);
    const lit=face.mul(foot.mul(1.15).add(streak.mul(float(1).sub(y).pow(1.2)).mul(.42))).mul(this.edge);
    // As the crest gives out, what is left is warm light, never a dim (grey) white.
    const warm=mix(mix(color('#ffd9a6'),color('#fff6ea'),d.y),color('#ffffff'),face);
    m.colorNode=mix(warm,color('#ffc070'),float(1).sub(this.edge).mul(.7)).mul(face.mul(2.4).add(d.y.mul(.7)).add(.75)).mul(Light.whiteNode());
    const near=d.xz.dot(cameraPosition.sub(positionWorld).xz.normalize());
    const transmission=float(1).sub(smoothstep(.35,.95,near).mul(.55));
    const haze=float(1).sub(face.mul(this.edge.mul(.3).add(.7))).mul(d.y.pow(1.6)).mul(mist).mul(.55).mul(float(1).sub(this.thin.mul(.55)));
    m.opacityNode=lit.add(haze).mul(this.alpha).mul(transmission);
    this.mesh=new T.Mesh(g,m);this.mesh.frustumCulled=false;this.mesh.visible=false;parent.add(this.mesh);
    this.table=[new Float32Array(23),new Float32Array(53)];this.reseed();
  }
  reseed(){for(const t of this.table)for(let i=0;i<t.length;i++)t[i]=Math.random();this.seed.value=rand(0,40);}
  // Periodic value noise around the ring, drifting each octave its own way.
  height(a,age){
    let h=0,w=.62;
    for(const [o,t] of this.table.entries()){
      const x=((a/TAU+age*(o?-.05:.03))%1+1)%1*t.length,i=Math.floor(x),f=x-i,s=f*f*(3-2*f);
      h+=w*(t[i%t.length]*(1-s)+t[(i+1)%t.length]*s-.5);w*=.62;
    }
    return 1+.34*h;
  }
  draw(fx,origin,r,h,width,age,alpha,thin,edge=1){
    let k=0;
    for(const [x,z,a] of this.directions){
      const crown=this.height(a,age);
      const floor=fx.groundAt(origin.x+r*x,origin.z+r*z,origin.y);
      for(const [offset,height] of this.profile){
        const rr=max(.02,r+offset*width);
        this.pos.setXYZ(k++,origin.x+x*rr,(Number.isFinite(floor)?floor:origin.y)+.04+h*height*crown,origin.z+z*rr);
      }
    }
    this.pos.needsUpdate=true;this.time.value=age;this.thin.value=clamp(thin);this.edge.value=clamp(edge);
    this.alpha.value=alpha*min(1.4,fx.motion);this.mesh.visible=alpha>0;
  }
  dispose(){this.mesh.removeFromParent();this.mesh.geometry.dispose();this.mesh.material.dispose();}
}

class ReleaseBeam {
  constructor(parent){
    const m=new T.MeshBasicNodeMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending});
    const facing=normalView.dot(positionViewDirection).abs().clamp();
    const core=smoothstep(.62,.85,facing);
    const height=positionGeometry.y.add(.5);
    // Keep an open window to the kneeling figure at the base of the shaft.
    const density=smoothstep(.04,.12,height).mul(.95).add(.05);
    m.colorNode=mix(color('#ffbd56'),color('#fffdf4'),core).mul(core.mul(2.3).add(1.55)).mul(Light.whiteNode());
    m.opacityNode=density.mul(facing.mul(.65).add(.35));
    this.mesh=new T.Mesh(new T.CylinderGeometry(.76,1,1,40,1,true),m);
    this.mesh.visible=false;parent.add(this.mesh);
  }
  draw(fx,p,level,age){
    const s=tierScale(level),life=.57;
    if(level<2 || age<0 || age>=life)return;
    const close=clamp((age-.11)/(life-.11)),pinch=.012+.988*(1-close)**1.85;
    const h=4.2+16.8*s,w=(.48+1.00*s)*pinch;
    this.mesh.position.set(p.x,p.y+h*.5,p.z);this.mesh.scale.set(w,h,w);this.mesh.visible=true;
    for(let j=0;j<10;j++){
      const phase=(age*(1.9+.08*j)+j*.371)%1,a=j*2.40;
      const r=w*(.95+.32*sin(j+phase))+.13;
      fx.strokes.path(3,v=>at(p,r,a,h*(phase+.065*v)),.026*pinch,P.amber,1.8,heading(a));
    }
  }
  dispose(){this.mesh.removeFromParent();this.mesh.geometry.dispose();this.mesh.material.dispose();}
}

export class DiveWaveSystem {
  constructor(fx){this.fx=fx;this.reset();}
  reset(){this.t=Infinity;this.front=null;this.emit=0;this.lastR=0;this.flecks=0;this.burst=false;}
  sample(origin,blade,r,level,heat,u,dt){
    const fx=this.fx,s=tierScale(level);
    const first=!this.front,fall=fx.impact.force;
    const power=(.48+.52*fall)*s;
    if(first){
      this.t=0;this.p=blade.clone();this.p.y=fx.ground(origin)+.045;
      // The material pulled toward the planted sword leaves with the impulse.
      for(const stone of fx.batches.chip.slots)if(stone.life>0 && stone.kind==='lift'){
        stone.kind='chip';stone.orbit=null;stone.age=0;stone.life=.85+.32*power;
        stone.v.subVectors(stone.p,this.p);stone.v.y=0;
        stone.v.normalize().multiplyScalar(rand(3,8)*(1+power));stone.v.y=rand(2,5)*(1+power);
      }
    }else this.t+=dt;
    this.front={origin:origin.clone(),r,s,level,heat,u,power};
    // Each newly swept strip of ground contributes material. As the front
    // decelerates it entrains less grit and gives it less outward velocity.
    const dr=first?r:max(0,r-this.lastR);
    this.lastR=r;
    // Dark grit is thrown ahead of the front, faster than it, and lands in front of it.
    if(!fx.hybrid && level>0 && !first && dt>0){
      const vf=dr/dt;
      this.flecks=(this.flecks||0)+dr*(16+24*power)*fx.motion;
      for(;this.flecks>=1;this.flecks--){
        const a=rand(0,TAU),q=at(origin,r+rand(0,.25),a);q.y=fx.ground(q,origin.y)+.05;
        const v=heading(a).multiplyScalar(vf*rand(1.05,1.45)+rand(.5,2.5));v.y=rand(2,6)*(.7+.5*power)*(1.15-.5*u);
        fx.flight.spawn(q,v,FLECK,rand(.38,.75),rand(.045,.095)*(1.1-.4*u),0);
      }
    }
    if(!fx.hybrid && level>0)this.emit+=dr*(2.5+5*power)*fx.motion;
    // A low-charge burst throws one ring of grit on the frame it breaks (u .64).
    if(!fx.hybrid && level===0 && !this.burst && u>=.64){
      this.burst=true;
      for(let i=0,n=Math.round(34*fx.motion);i<n;i++){
        const a=TAU*(i+rand(-.4,.4))/n,q=at(origin,r*rand(.85,1.05),a);q.y=fx.ground(q,origin.y)+.05;
        const v=heading(a).multiplyScalar(rand(2.5,6));v.y=rand(2.2,4.8);
        fx.flight.spawn(q,v,FLECK,rand(.34,.6),rand(.035,.075),0);
      }
    }
    const count=Math.floor(this.emit);this.emit-=count;
    const turn=rand(0,TAU);
    for(let i=0;i<count;i++){
      const a=turn+TAU*(i+rand(-.3,.3))/count,q=at(origin,r-rand(0,dr)*.65,a);
      q.y=fx.ground(q,origin.y)+.07;
      const speed=(2+5*power)*(1.2-.85*u),v=heading(a).multiplyScalar(speed*rand(.75,1.3));
      v.y=rand(.65,1.8)*(1+power);
      fx.groundDust(q,v,rand(.16,.27)*(1+.85*power),rand(.39,.66));
      if(i%3===0){const v2=v.clone().multiplyScalar(1.35);v2.y+=rand(1,2.1);
        fx.spark(q,v2,'chip',rand(.75,1.25),rand(.025,.046)*(1+.42*power));}
      fx.flight.spawn(q,v.clone().multiplyScalar(1.8),heat>.1?P.copper:P.gold,rand(.34,.72),rand(.012,.024));
    }
    if(!(level>0))return;
    const aperture=exp(-this.t/(.13+.25*s));
    const pillarGain=(22+145*power*power)*aperture*fx.motion;
    fx.light('weight',this.p.clone().addScaledVector(UP,.46),P.amber,pillarGain,.12);
    for(const [key,a] of [['rimA',.50],['rimB',3.65]]){
      const q=at(origin,r,a+.23*u,.47);q.y=fx.ground(q,origin.y)+.47;
      fx.light(key,q,heat>.2?P.copper:P.gold,(8+55*power)*(1-u)*fx.motion,.15);
    }
  }
  draw(){
    if(!this.front)return;
    const {origin,r,s,level,u}=this.front,fx=this.fx,t=this.t;
    // The compressed dome occupies the frozen contact frames. The first
    // advancing step launches both the beam and the curtain from its base.
    if(t<=0)return;
    fx.beam.draw(fx,origin,level,t);
    if(fx.hybrid)return;
    if(level===0){
      // A low-charge front breaks as a short skirt when it rolls off the crater
      // lip, on the frame Shipped's burst lights (u .65): full at once, held
      // three frames, then thinner and dimmer until the front itself ends.
      const k=(u-.64)/.36;
      if(k<0 || k>=1)return;
      const rise=.35+.65*clamp(k/.12),fall=k<.4?1:(1-(k-.4)/.6)**1.6;
      // The crest gives out before the mist does: the rim widens and dims into
      // a warm floor flare instead of tightening to a wire.
      fx.curtain.draw(fx,origin,r+.35*(1-(1-k)**2),.62*(1-.5*k),.9*(1+.9*k),t,1.3*rise*fall,0,(1-k)**1.6);
      return;
    }
    // The crest sits on the damage radius itself (the knockback's r, Shipped's
    // ring): lower, narrower and fainter the farther the front has spent itself.
    const fade=clamp((1-u)/.28);
    fx.curtain.draw(fx,origin,r,(.35+1.05*s)*(1-.3*u),(.7+1.5*s)*(.1+.14*r),t,fade*(1-.1*u),0);
  }
}

export class AstraDiveVFX extends AstraVFX {
  constructor(scene,options={}){
    super(scene,options);
    this.motion=1;this.dustAmount=1;
    this.root.name='Astra dive';this.descent=new DiveDescentSystem(this);this.impact=new DiveImpactSystem(this);
    this.charge=new DiveChargeSystem(this);this.wave=new DiveWaveSystem(this);
    this.strokes=new StrokeMesh(this.groups.core);
    this.sheath=new PlasmaSheath(this.groups.volume);
    this.dome=new PressureDome(this.groups.core);
    this.impactCurtain=new PressureCurtain(this.groups.volume);
    this.curtain=new FrontCurtain(this.groups.volume);this.beam=new ReleaseBeam(this.groups.core);
    this.flight=new SparkFlight(this.groups.ejecta,this.groundAt,1024);
    // The descent is attached to the rig. No free-floating fire particles.
    for(const k of ['puff','kernel','core','arc','spark']){this.batches[k].dispose();delete this.batches[k];}
    for(const k of ['rimA','rimB']){
      const l=new T.PointLight(0xffcf5a,0,8,2);l.visible=false;l.name='Dive '+k;
      this.groups.light.add(l);this.lamps[k]={l,age:0,life:0,gain:0};
    }
    this.rootPos=V();this.lastPhase='';this.previousImpact=null;this.previousFront=null;
  }
  spark(p,v,kind,life,size){
    const s=super.spark(p,v,kind,life,size);
    if(kind==='chip'){
      s.normal.set(v.z,.23,-v.x).normalize();
      this.integrate(s,0);
    }
    return s;
  }
  puff(p,v,mode,size,life,core,heat,kernel=false){
    const s=super.puff(p,v,mode,size,life,core,heat,kernel);
    this.integrate(s,0);
    return s;
  }
  groundDust(p,v,size,life,drag=3.1){
    const s=this.puff(p,v,1,size,life,p,1);
    s.kind='groundDust';s.drag=drag;s.elongate=rand(.47,.68);
    s.normal.set(-v.z,0,v.x).normalize();s.turn=0;
    this.integrate(s,0);
    return s;
  }
  integrate(s,dt){
    if(s.kind==='groundDust'){
      s.age+=dt;if(s.age>=s.life){s.life=0;return;}
      const u=s.age/s.life,drag=exp(-s.drag*dt);
      // Integrate planar drag analytically. Rolling distance drives the
      // overturn, then the dust sheet flattens against the local surface.
      const distance=(1-drag)/s.drag;
      s.p.x+=s.v.x*distance;s.p.z+=s.v.z*distance;
      s.turn+=Math.hypot(s.v.x,s.v.z)*distance/max(.15,s.size);
      s.v.x*=drag;s.v.z*=drag;s.v.y=(s.v.y-4.8*dt)*drag;
      const width=s.size*(1+.66*(1-exp(-5*u))),height=width*s.elongate*(1-.64*u);
      const roll=.75*sin(s.turn+s.seed)*(1-u),vertical=Math.hypot(width*sin(roll),height*cos(roll));
      const floor=this.ground(s.p)+vertical*1.16;
      s.p.y=max(floor,s.p.y+s.v.y*dt);if(s.p.y===floor&&s.v.y<0)s.v.y=0;
      s.q.setFromAxisAngle(s.normal,roll);
      s.scale.set(width,height,width*.81);
      return;
    }
    if(s.kind==='chip'){
      s.age+=dt;if(s.age>=s.life){s.life=0;return;}
      const fade=clamp((s.life-s.age)*6),radius=s.size*1.8*fade;
      const drag=exp(-(s.bounced?6:.66)*dt);
      s.v.x*=drag;s.v.z*=drag;s.v.y-=18*dt;
      s.p.addScaledVector(s.v,dt);
      const floor=this.ground(s.p)+radius;
      if(s.p.y<=floor){
        s.p.y=floor;
        if(s.v.y<-.7){s.v.y*=-.33;s.v.x*=.67;s.v.z*=.67;s.bounced++;this.bounces++;}
        else {s.v.y=0;if(Math.hypot(s.v.x,s.v.z)<.18)s.v.set(0,0,0);}
      }
      const speed=s.v.length();
      if(speed>.10 && dt>0)s.q.multiply(orbitRotation.setFromAxisAngle(s.normal,min(17,speed*1.8)*dt));
      s.scale.set(1,.70,1.35).multiplyScalar(s.size*1.3*fade);s.color.copy(P.ash);
      return;
    }
    if(s.kind!=='lift'){
      super.integrate(s,dt);
      if(s.kind==='puff'&&s.life>0)s.p.y=max(s.p.y,this.ground(s.p)+s.scale.y*1.16);
      return;
    }
    s.age+=dt;if(s.age>=s.life){s.life=0;return;}
    const u=s.age/s.life,a=s.angle+u*.88,r=s.radius*(1-.38*u);
    s.p.set(s.orbit.x+cos(a)*r,s.orbit.y+.055+s.height*sin(Math.PI*u),s.orbit.z+sin(a)*r);
    s.q.setFromEuler(new T.Euler(s.seed+2*u,5*u,s.seed+u));
    s.scale.set(s.size,s.size*.62,s.size*1.48).multiplyScalar(2*sin(Math.PI*u)**.38);s.color.copy(P.ash);
  }
  // Sample once after solveRig, flush once before render. No game globals are
  // mutated; the caller owns simulation time and chooses when to attach.
  sample(player,dt,particleDt=dt){
    if(!Number.isFinite(dt)||dt<0)return;
    this.update(particleDt);
    const J=player.J,root=this.rootPos.set(player.x,player.y,player.z),floor=this.ground(root);
    const diving=player.state==='dive'||player.state==='meteor',impact=player.diveWave,front=player.waveFront;
    if(diving){
      if(this.lastPhase!=='descent')this.descent.reset();
      this.descent.sample({rootPos:root,hip:J.hip,right:J.Rt,forward:J.F,ftR:J.ftR,ftL:J.ftL,haR:J.haR,tip:J.tip,vy:player.vy,groundY:floor},dt);
    }else this.descent.data=null;
    if(!this.liveContacts && impact && impact!==this.previousImpact){
      this.impact.emit(V(impact.x,impact.y,impact.z),impact.v,impact.heat,impact.R/1.2);
    }else if(!this.liveContacts && !diving && this.lastPhase==='descent' && player.onGround && player.hero==='clyde'){
      const v=this.descent.speed;this.impact.emit(root,v,thermal(v),min(10,2.6+.1*v+.3*(this.meteorShots||0)));
    }
    this.meteorShots=player.met?.n;
    this.previousImpact=impact;
    const charging=player.state==='heroLand'&&player.landPhase==='charge';
    if(charging){
      if(this.lastPhase!=='charge')this.charge.reset();
      this.charge.inhale=null;
      this.charge.sample(root,J.tip,clamp(player.waveCharge/3.8),player.waveLevel,dt);
    }else if(player.pendingWave && this.charge.data && this.charge.level>0){
      this.charge.inhale=clamp(1-player.pendingWave.t/.1);
    }else this.charge.data=null;
    if(front){
      if(this.previousFront!==front){
        this.wave.reset();this.curtain.reseed();
        if(front.s>.2)this.dome.strike(V(front.x,front.y,front.z),.74+1.53*front.s,.065+.08*front.s,.6);
      }
      const u=clamp(front.t/front.dur),r=front.R*(.15+.85*(1-(1-u)**2));
      this.wave.sample(V(front.x,front.y,front.z),J.tip,r,max(0,Math.round((front.k-1)*2)),front.heat,u,dt);
    }else this.wave.front=null;
    this.previousFront=front;this.lastPhase=diving?'descent':charging?'charge':'';
    this.flight.update(0);
  }
  update(dt){super.update(dt);this.impact.age+=dt;this.flight.update(dt);}
  flush(){
    this.strokes.gain.value=sqrt(this.motion);
    this.impactCurtain.mesh.visible=this.curtain.mesh.visible=this.beam.mesh.visible=false;
    this.strokes.reset();this.sheath.draw(this.descent,this.impact);this.descent.draw();this.impact.draw();this.charge.draw();this.wave.draw();
    this.strokes.flush();super.flush();
  }
  reset(){
    super.reset();this.descent.reset();this.impact.reset();this.charge.reset();this.wave.reset();
    this.strokes.reset();this.sheath.mesh.visible=this.dome.mesh.visible=this.impactCurtain.mesh.visible=this.curtain.mesh.visible=this.beam.mesh.visible=false;this.flight.reset();this.lastPhase='';this.previousImpact=this.previousFront=null;
  }
  stats(){const s=super.stats();s.pools.gpuSparks={capacity:this.flight.capacity,active:this.flight.active};
    s.strokes={vertices:this.strokes.n,capacity:this.strokes.capacity};s.gpuSparkBounces=this.flight.bounces;return s;}
  dispose(){this.impactCurtain.dispose();this.curtain.dispose();this.beam.dispose();this.dome.dispose();this.sheath.dispose();this.strokes.dispose();this.flight.dispose();super.dispose();this.flight.capacity=this.strokes.capacity=0;}
}

// Simulation owns the contact and the damage front. Draw once from the solved rig,
// even when four physics steps precede one render or a reflection draws the scene twice.
export function attachDive(player, mode, onDispose) {
  const scene=R.scene, world=World.G;
  const fx=new AstraDiveVFX(R.fxGroup);
  fx.hybrid=mode==='hybrid';
  fx.liveContacts=true;
  const before=scene.onBeforeRender;
  let previous=Time.game, previousReal=Time.real, until=previous, disposed=false, pendingContact=false;
  function wake() {
    if(until<=Time.game) previous=Time.game-1/120;
    until=Time.game+2;
  }
  function contact(x,y,z,speed,heat,radius) {
    wake();
    // Finish old particles at the collision timestamp before creating the new
    // ones. Several simulation steps can arrive in the same display frame.
    fx.update(Math.max(0,Time.game-previous));
    previous=Time.game;
    fx.motion=Settings.get('motionFx');
    fx.dustAmount=Settings.get('impactDust');
    fx.impact.emit(V(x,y,z),speed,heat,radius);
    pendingContact=true;
  }
  function draw(...args) {
    before.apply(this,args);
    if(disposed || args[2]!==R.camera)return;
    fx.motion=Settings.get('motionFx');
    if(!(fx.motion>0)){ dispose(); return; }
    const now=Time.game,dt=now-previous;
    const realDt=Math.max(0,Time.real-previousReal)*(Time.labScale||1);
    previousReal=Time.real;
    if(!pendingContact)fx.dome.advance(realDt);
    if(dt<0){dispose();return;}
    const newEvent=pendingContact || (player.waveFront && player.waveFront!==fx.previousFront);
    // During the contact freeze only the ejecta and the pressure shell move.
    // Charge, animation and the travelling damage front retain their sim clocks.
    const impactTail=fx.impact.age<.85 && realDt>0;
    if((!dt && !newEvent && !impactTail) || (!fx.root.visible && now>=until))return;
    previous=now;
    // Network hitstop holds this hero while the rest of the world keeps time.
    const held=Time.hitstop>1e-6;
    if(held && !newEvent){
      if(impactTail){fx.update(realDt);fx.flush();}
      return;
    }
    if(player.state==='dive' || player.state==='meteor' || player.state==='heroLand' || player.waveFront)until=now+2;
    fx.root.visible=now<until;
    if(!fx.root.visible){fx.reset();return;}
    const simDt=held?0:Math.min(.1,dt);
    fx.sample(player,simDt,pendingContact?0:impactTail?realDt:simDt);
    fx.flush();
    pendingContact=false;
  }
  function dispose() {
    if(disposed)return;
    disposed=true;
    world.removeEventListener('removed',dispose);
    if(scene.onBeforeRender===draw)scene.onBeforeRender=before;
    fx.dispose();
    onDispose();
  }
  scene.onBeforeRender=draw;
  world.addEventListener('removed',dispose);
  return {wake,contact,dispose};
}
