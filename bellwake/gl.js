const TAU=Math.PI*2;
export const rgb=h=>[(h>>16&255)/255,(h>>8&255)/255,(h&255)/255];
export const identity=()=>new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
export function trs(out,x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1){
 const a=Math.cos(rx),b=Math.sin(rx),c=Math.cos(ry),d=Math.sin(ry),e=Math.cos(rz),f=Math.sin(rz);
 out[0]=c*e*sx;out[1]=(a*f+b*d*e)*sx;out[2]=(b*f-a*d*e)*sx;out[3]=0;
 out[4]=-c*f*sy;out[5]=(a*e-b*d*f)*sy;out[6]=(b*e+a*d*f)*sy;out[7]=0;
 out[8]=d*sz;out[9]=-b*c*sz;out[10]=a*c*sz;out[11]=0;out[12]=x;out[13]=y;out[14]=z;out[15]=1;return out;
}
export function mul(out,a,b){for(let j=0;j<4;j++){const i=j*4,x=b[i],y=b[i+1],z=b[i+2],w=b[i+3];out[i]=a[0]*x+a[4]*y+a[8]*z+a[12]*w;out[i+1]=a[1]*x+a[5]*y+a[9]*z+a[13]*w;out[i+2]=a[2]*x+a[6]*y+a[10]*z+a[14]*w;out[i+3]=a[3]*x+a[7]*y+a[11]*z+a[15]*w;}return out;}
export function point(m,x,y,z){return [m[0]*x+m[4]*y+m[8]*z+m[12],m[1]*x+m[5]*y+m[9]*z+m[13],m[2]*x+m[6]*y+m[10]*z+m[14]];}
const unit=v=>{let k=Math.hypot(...v)||1;return v.map(n=>n/k);};
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
function mesh(){const data=[];return {data,tri(a,b,c,norms){const n=norms||unit(cross(b.map((q,i)=>q-a[i]),c.map((q,i)=>q-a[i])));for(const [i,p] of [a,b,c].entries())data.push(...p,...(Array.isArray(n[0])?n[i]:n));},quad(a,b,c,d){this.tri(a,b,c);this.tri(a,c,d);}};}
function lathe(profile,n=16,sweep=TAU,start=0){
 const m=mesh();for(let i=0;i<n;i++)for(let j=1;j<profile.length;j++){
  const [r0,y0]=profile[j-1],[r1,y1]=profile[j],a=start+i*sweep/n,b=start+(i+1)*sweep/n;
  const p=(r,y,t)=>[r*Math.sin(t),y,r*Math.cos(t)];
  m.quad(p(r0,y0,a),p(r0,y0,b),p(r1,y1,b),p(r1,y1,a));
 }return m;
}
function box(){const m=mesh(),v=[[-.5,-.5,-.5],[.5,-.5,-.5],[.5,.5,-.5],[-.5,.5,-.5],[-.5,-.5,.5],[.5,-.5,.5],[.5,.5,.5],[-.5,.5,.5]];for(const [a,b,c,d] of [[0,3,2,1],[4,5,6,7],[0,4,7,3],[1,2,6,5],[3,7,6,2],[0,1,5,4]])m.quad(v[a],v[b],v[c],v[d]);return m;}
function blade(){const m=mesh(),rings=[[0,0,.065],[.012,.44,.069],[.053,.84,.056],[.15,1.19,.042],[.208,1.33,0]].map(([x,y,w])=>[[x-w,y,0],[x,y,.019],[x+w,y,0],[x,y,-.019]]);for(let i=1;i<rings.length;i++)for(let j=0;j<4;j++)m.quad(rings[i-1][j],rings[i-1][(j+1)%4],rings[i][(j+1)%4],rings[i][j]);return m;}
function vane(){const m=mesh(),p=(i,j)=>{const t=j/5,u=i/6;return [(u-.5)*(1-.28*t)+.06*t,-t*(.89+.08*Math.cos(6*u)),t*(.12+.14*t)+Math.cos(u*8.5+t*.66)*.066*t];};
 for(let j=0;j<5;j++)for(let i=0;i<6;i++)m.quad(p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1));return m;}
function leaves(){const m=mesh();for(let j=0;j<9;j++){const a=j*2.3999,r=.40*Math.sqrt(j/9),x=Math.sin(a)*r,z=Math.cos(a)*r,y=.33*Math.sin(j*4.1);const fan=[];
 for(let k=0;k<12;k++){const t=k*TAU/12+a,rad=(k%2?.075:.21)*(1+.22*Math.sin(k+a));fan.push([x+rad*Math.sin(t),y+.10*Math.cos(t)-rad*.3,z+rad*Math.cos(t)]);}
 for(let k=0;k<12;k++)m.tri([x,y+.12,z],fan[k],fan[(k+1)%12]);}return m;}
function ring(){return lathe([[.94,0],[1,0]],64);}
function ribbonRing(){return lathe([[.990,0],[1,0]],96);}
function shell(profile,n=18){const m=mesh();for(let i=0;i<n;i++)for(let k=1;k<profile.length;k++){
 const p=(j,t)=>{const [y,w,d,z=0]=profile[j],a=t*TAU/n;return [Math.sin(a)*w,y,Math.cos(a)*d+z];};
 m.quad(p(k-1,i),p(k-1,i+1),p(k,i+1),p(k,i));}return m;}
function eave(){const m=mesh();const pt=(i,j,s)=>{const x=i/12*2-1,q=j/8;return [x*(.50-.34*q),.10*q+.18*q*q+.07*Math.pow(Math.abs(x),5)*(1-q),s*(.5-.44*q)];};
 for(const s of [-1,1])for(let i=0;i<12;i++)for(let j=0;j<8;j++){const a=pt(i,j,s),b=pt(i+1,j,s),c=pt(i+1,j+1,s),d=pt(i,j+1,s);if(s>0)m.quad(a,b,c,d);else m.quad(b,a,d,c);}
 return m;}
function dome(){const p=[];for(let i=0;i<=8;i++){const a=i*Math.PI/8-Math.PI/2;p.push([Math.cos(a)*.5,Math.sin(a)*.5]);}return lathe(p,14);}
// Material and tint travel with each pane's vertices, so the whole hinged wing shares one draw.
function wingGlass(outline,center,palette){
 const panes=[mesh(),mesh(),mesh(),mesh()],frame=mesh(),h=(x,y)=>.07*Math.sin(x*1.5)+.04*y;
 const point=(p,z=0)=>[p[0],p[1],h(p[0],p[1])+z];
 const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
 function pane(corners,tone){
  const c=corners.reduce((a,v)=>[a[0]+v[0]/corners.length,a[1]+v[1]/corners.length],[0,0]);
  const mid=point(c,.054),near=corners.map(v=>point(mix(v,c,.060),.02));
  for(let j=0;j<corners.length;j++)panes[tone].tri(mid,near[j],near[(j+1)%near.length]);
 }
 for(let i=0;i<outline.length;i++){
  const a=outline[i],b=outline[(i+1)%outline.length],m=mix(center,a,.58),n=mix(center,b,.58);
  frame.tri(point(center),point(a),point(b));frame.quad(point(a),point(b),point(b,-.04),point(a,-.04));
  pane([center,m,n],i%3===0?2:0);pane([m,mix(center,a,.88),mix(center,b,.88),n],i%4===0?0:i%3===1?2:1);
  pane([mix(center,a,.88),a,b,mix(center,b,.88)],i%3?3:2);
 }
 const data=[],facets=[];
 for(const [i,g] of [frame,...panes].entries()){
  data.push(...g.data);const color=palette[i],r=color>>16,gc=color>>8&255,b=color&255;
  for(let n=0;n<g.data.length;n+=6)facets.push(r,gc,b,i?9:1);
 }
 return {data,facets:new Uint8Array(facets)};
}
export const shapes={
 fore:wingGlass([[.00,0],[.18,.49],[.82,.98],[1.59,1.25],[2.22,1.20],[2.49,1.02],[2.28,.78],[2.10,.49],[1.78,.32],[1.51,.04],[1.18,-.03],[.93,-.16],[.38,-.13]],[.81,.36],[0x987854,0x4c9294,0x8bd5bc,0xf1d5aa,0x617c94]),
 hind:wingGlass([[0,.10],[.53,.26],[1.22,.10],[1.54,-.13],[1.43,-.45],[1.17,-.65],[.92,-.68],[.64,-.91],[.43,-.70],[.18,-.68],[-.03,-.25]],[.52,-.23],[0xa28062,0x527b88,0x7eb29c,0xcaba94,0x655f77]),
 box:box(),ball:dome(),pole:lathe([[0,-.5],[.5,-.5],[.5,.5],[0,.5]],12),
 post:lathe([[0,-.5],[.5,-.5],[.5,.5],[0,.5]],6),cone:lathe([[0,-.5],[.5,-.5],[0,.5]],12),
 ring:ring(),fillet:ribbonRing(),eave:eave(),leaves:leaves(),blade:blade(),vane:vane(),coat:lathe([[.53,-.5],[.46,-.31],[.35,.18],[.32,.5]],14),
 cuirass:shell([[-.50,.33,.34],[-.34,.39,.39],[.03,.49,.47],[.28,.51,.49],[.43,.45,.38],[.5,.23,.26]]),
 visage:shell([[-.53,.15,.21,.09],[-.46,.31,.33,.065],[-.24,.43,.39,.055],[.08,.49,.48,.024],[.30,.50,.46],[.48,.37,.38],[.53,.17,.22]]),
 greave:shell([[-.5,.32,.34],[-.24,.36,.42],[.16,.48,.49],[.43,.49,.47],[.5,.34,.39]]),
 lappet:shell([[-.5,.46,.46],[-.28,.52,.48],[.20,.43,.44],[.49,.38,.36]]),
 shoulder:lathe([[.52,-.44],[.56,-.25],[.47,.18],[.26,.42],[.09,.5]],12),
 hat:lathe([[0,-.05],[.6,-.12],[1,-.1],[.98,-.03],[.52,.18],[.17,.36],[0,.37]],32),
 bell:lathe([[.81,-.76],[1,-.78],[1,-.64],[.85,-.58],[.74,-.12],[.69,.42],[.58,.66],[.37,.79],[.13,.82],[0,.82]],36),
 drum:lathe([[0,-.5],[.4,-.5],[.5,-.34],[.54,.05],[.49,.35],[.4,.5],[0,.5]],16)
};
const skyVS=`#version 300 es
out vec2 uv;
void main(){uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.;gl_Position=vec4(uv,.99999,1.);}`;
const skyFS=`#version 300 es
precision highp float;in vec2 uv;out vec4 frag;uniform vec3 uF,uR,uU,uSky;uniform vec2 uLens;uniform float uT,uStage,hasMatte,uDark;uniform sampler2D horizon;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.54);}
float noise(vec2 p){vec2 a=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(a),hash(a+vec2(1,0)),f.x),mix(hash(a+vec2(0,1)),hash(a+1.),f.x),f.y);}
float layers(vec2 p){return noise(p)*.57+noise(p*2.08)*.29+noise(p*4.3)*.14;}
void main(){
 vec3 ray=normalize(uF+uR*(uv.x*uLens.x)+uU*(uv.y*uLens.y));float elev=ray.y;
 float ang=atan(ray.x,ray.z);vec3 sky=mix(uSky*2.15+vec3(.10,.105,.10),uSky*.50,smoothstep(-.07,.77,elev));
 vec3 sun=normalize(vec3(-.36,.34,.92));float d=length(ray-sun);vec3 ember=mix(vec3(.99,.69,.40),vec3(.92,.76,.61),step(1.5,uStage));
 sky+=ember*.19*exp(-d*5.);float disc=1.-smoothstep(.103,.106,d);float tex=layers(ray.xy*100.);
 sky=mix(sky,ember*(.85+.15*tex),disc);
 float oc=length(ray-normalize(sun+vec3(.033+.011*uStage,.020,0.)));sky=mix(sky,vec3(.13,.17,.19)+uSky*.38,(1.-smoothstep(.096,.099,oc))*disc);
 sky+=ember*.8*exp(-abs(d-.105)*300.)+ember*.22*exp(-abs(d-.137)*900.);
 float stars=step(.997,hash(floor(vec2(ang,elev)*400.)))*smoothstep(.1,.45,elev);sky+=stars*.5;
 float cloud=layers(vec2(ang*5.+uT*.008,elev*15.));sky=mix(sky,uSky*.69,smoothstep(.56,.82,cloud)*.65);
 for(int i=0;i<3;i++){float v=float(i);float ridge=.015+.035*v+layers(vec2(ang*(4.+v*2.)+v*31.,3.+v))*(.10+.055*v);
 float mask=1.-smoothstep(ridge-.002,ridge+.003,elev);vec3 mountain=mix(uSky*.83,uSky*1.4+.09,v*.43);if(i==0){} sky=mix(sky,mountain,mask*(i==0?1.:.55));}
 vec2 uvM=vec2(ang/3.14159+.53,clamp(.795-elev*1.24,0.,1.));vec3 art=texture(horizon,uvM).rgb;
 art*=uStage<.5?vec3(.91,1.,1.02):uStage<1.5?vec3(1.12,.77,.69):vec3(.86,.85,1.14);
 float ink=hasMatte*(1.-smoothstep(.65,.86,elev));sky=mix(sky,art,ink*(1.-disc*.91));
 sky+=ember*.17*exp(-abs(d-.105)*170.);frag=vec4(sky*(1.-.72*uDark),1.);}`;
const solidVS=`#version 300 es
layout(location=0) in vec3 pos;layout(location=1) in vec3 norm;
layout(location=2) in mat4 model;layout(location=6) in vec4 paint;layout(location=7) in vec4 facet;
uniform mat4 vp;out vec3 P,N,C,L;flat out float mode,architecture;
void main(){vec4 w=model*vec4(pos,1.);P=w.xyz;L=pos;mat3 m=mat3(model);N=normalize(mat3(cross(m[1],m[2]),cross(m[2],m[0]),cross(m[0],m[1]))*norm);C=paint.rgb;mode=mod(paint.w,16.);if(mode==10.){C=facet.rgb;mode=floor(facet.a*255.+.5);}architecture=step(15.9,paint.w);gl_Position=vp*w;}`;
const solidFS=`#version 300 es
precision highp float;in vec3 P,N,C,L;flat in float mode,architecture;out vec4 frag;uniform vec3 eye,uSky,uLight,bodyA,bodyB;uniform float uT,uDark,uStage,hasMatte,cutaway;uniform sampler2D horizon,shadows;uniform mat4 lightVP;
float hash(vec2 p){return fract(sin(dot(p,vec2(47.91,87.15)))*4375.545);}
float noise2(vec2 p){vec2 a=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(a),hash(a+vec2(1,0)),f.x),mix(hash(a+vec2(0,1)),hash(a+1.),f.x),f.y);}
float shade(vec3 norm){vec4 q=lightVP*vec4(P,1.);vec3 p=q.xyz*.5+.5;if(any(lessThan(p,vec3(0.)))||any(greaterThan(p,vec3(1.))))return 1.;
 float bias=.00055+.0012*(1.-max(norm.y,0.));vec2 off=vec2(.00063,0.);float z=p.z-bias;
 return .25*(step(z,texture(shadows,p.xy+off.xy).r)+step(z,texture(shadows,p.xy-off.xy).r)+step(z,texture(shadows,p.xy+off.yx).r)+step(z,texture(shadows,p.xy-off.yx).r));}
float clearance(vec3 body){vec3 axis=body-eye;float u=dot(P-eye,axis)/max(.01,dot(axis,axis));if(u<=0.||u>=.99)return 1.;float d=length(P-(eye+axis*u));return smoothstep(.57+u*.31,1.09+u*.39,d);}
void main(){if(cutaway>.5&&architecture>.5&&P.y>.22){float vis=min(min(clearance(bodyA),clearance(bodyB)),smoothstep(.48,1.22,length(eye-P)));if(vis<1.&&vis<fract(dot(mod(floor(gl_FragCoord.xy),4.),vec2(.25,.6875)))+.013)discard;}
 vec3 n=normalize(N),v=normalize(eye-P),l=normalize(vec3(-.52,.76,.55));float nd=dot(n,l);
 vec3 c=C;float lit=.43+.42*max(nd,0.)+.19*smoothstep(-.07,.19,nd);float rim=pow(1.-max(dot(n,v),0.),3.);
 vec3 col=c*(vec3(.67,.77,.86)*(.51+.12*n.y)+uLight*(lit-.25))+rim*(.045+.19*max(0.,dot(n,vec3(.48,.16,-.85))))*vec3(.76,.85,.91);
 if(mode>.5&&mode<1.5){col+=uLight*(.14*pow(max(dot(n,normalize(v+l)),0.),14.)+.42*pow(max(dot(n,normalize(v+l)),0.),65.));}
 if(mode>1.5&&mode<2.5)col=c*(1.+.08*sin(uT*3.+P.y));
 if(mode>2.5&&mode<3.5){
  vec2 p=P.xz;float row=floor(p.y/1.7);vec2 t=vec2(p.x/3.5+fract(row*.5),p.y/1.7);vec2 edge=min(fract(t),1.-fract(t));float seam=smoothstep(0.,.019,min(edge.x,edge.y));float tile=hash(floor(t))*.075;
  float pools=.5+.5*sin(p.x*1.53+p.y*.47+sin(p.y*.91));col=c*(.77+tile+.2*seam)*(.89+.11*seam);
  float ref=pow(1.-max(dot(v,vec3(0,1,0)),0.),4.);float light=pow(max(0.,dot(reflect(-v,vec3(0,1,0)),normalize(vec3(-.36,.34,.92)))),36.);
  col+=ref*uSky*1.8+pools*pools*light*uLight*.62;col*=.69+.31*seam;
 }
 if(mode>2.5&&mode<3.5){float mott=noise2(P.xz*3.)*.055+noise2(P.xz*16.)*.032;col*=.71+mott+noise2(P.xz*.17)*.38;
  vec2 cell=fract(vec2(P.x/3.5+fract(floor(P.z/1.7)*.5),P.z/1.7))-.5;
  float fiss=abs(cell.y-.11*sin(cell.x*8.+floor(P.z/1.7))-.2*cell.x);col*=1.-.18*(1.-smoothstep(0.,.009,fiss))*smoothstep(.22,.47,abs(cell.x));}
 if(mode>3.5&&mode<4.5){float w=noise2(P.xz*vec2(.9,3.)+uT*.17);vec3 refl=reflect(-v,normalize(vec3(.05*(w-.5),1.,.045*sin(P.x+P.z*2.+uT))));
 vec2 uvM=vec2(atan(refl.x,refl.z)/3.14159+.53,clamp(.795-refl.y*1.24+w*.035,0.,1.));col=mix(uSky*.72,texture(horizon,uvM).rgb*.56,hasMatte)+w*.024;}
 if(mode>4.5&&mode<5.5)col=C;
 if(mode>5.5&&mode<6.5){float a=atan(L.x,L.z);float warp=sin(a*94.+L.y*14.);float weft=sin(length(L.xz)*270.+warp*.5);col*=.89+.105*warp+.09*weft;col+=vec3(.09,.06,.025)*smoothstep(.76,.96,warp*weft);}
 if(mode>6.5&&mode<7.5){float fine=.5+.5*sin(L.y*176.)*cos(L.x*201.);col*=.94+.05*fine;vec2 cel=fract(L.xy*vec2(13.,9.)+vec2(floor(L.y*9.)*.5,0.))-vec2(.5,.15);float f=length(cel);float arc=1.-smoothstep(.014,.048,min(abs(f-.34),abs(f-.44)));col+=vec3(.07,.054,.023)*arc*step(.01,cel.y)*smoothstep(.05,.3,abs(L.y));}
 if(mode>7.5&&mode<8.5){float flute=sin(L.x*151.)*.5+.5;col*=.8+.18*flute;col+=uLight*.07*pow(flute,5.);}
 if(abs(mode-2.)>.1&&abs(mode-4.)>.1&&abs(mode-5.)>.1){float shadow=shade(n);col*=mix(vec3(.44,.51,.57),vec3(1.),shadow);col+=C*(.11*max(0.,dot(n,normalize(vec3(.28,.15,-.9)))));}
 if(mode>8.5){float grain=noise2(L.xy*24.);float grazing=1.-abs(dot(n,v));col=C*(.66+.22*abs(nd)+.11*grain)+vec3(.18,.22,.22)*grazing*grazing+uLight*.38*pow(abs(dot(n,normalize(v+l))),28.);}
 float fog=1.-exp(-length(eye-P)*.008);col=mix(col,uSky*1.46,fog);col*=mix(1.,mode>1.5&&mode<2.5?.55:.13,uDark);
 frag=vec4(col,1.);}`;
function program(g,vs,fs){
 const p=g.createProgram();for(const [type,src] of [[g.VERTEX_SHADER,vs],[g.FRAGMENT_SHADER,fs]]){const sh=g.createShader(type);g.shaderSource(sh,src);g.compileShader(sh);if(!g.getShaderParameter(sh,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(sh));g.attachShader(p,sh);g.deleteShader(sh);}
 g.linkProgram(p);if(!g.getProgramParameter(p,g.LINK_STATUS))throw Error(g.getProgramInfoLog(p));return p;
}
const depthVS=`#version 300 es
layout(location=0)in vec3 p;layout(location=2)in mat4 m;uniform mat4 lightVP;void main(){gl_Position=lightVP*m*vec4(p,1.);}`;
const depthFS=`#version 300 es
precision mediump float;void main(){}`;
const bloomVS=`#version 300 es
layout(location=0)in vec4 p;layout(location=1)in vec3 color;out vec3 c;uniform mat4 vp;uniform float scale;void main(){c=color;gl_Position=vp*vec4(p.xyz,1.);gl_PointSize=clamp(p.w*scale/max(.2,gl_Position.w),1.,155.);}`;
const bloomFS=`#version 300 es
precision mediump float;in vec3 c;out vec4 frag;void main(){float d=length(gl_PointCoord-.5)*2.;float g=pow(max(0.,1.-d),3.);frag=vec4(c,g);}`;
export class Renderer{
 constructor(canvas){
  const g=this.g=canvas.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'high-performance'});if(!g)throw Error('This game needs WebGL 2. Enable hardware acceleration in your browser.');
  this.canvas=canvas;this.program=program(g,solidVS,solidFS);this.sky=program(g,skyVS,skyFS);this.vp=identity();this.tmp=identity();this.eye=[0,3,-8];this.fixed={};this.live={};this.geom={};this.calls=0;
  this.depth=program(g,depthVS,depthFS);this.bloom=program(g,bloomVS,bloomFS);
  this.uniforms=new Map();for(const p of [this.program,this.sky,this.depth,this.bloom]){const m={};for(const k of ['vp','eye','uF','uR','uU','uLens','uSky','uT','uStage','uLight','uDark','horizon','hasMatte','shadows','lightVP','scale','cutaway','bodyA','bodyB'])m[k]=g.getUniformLocation(p,k);this.uniforms.set(p,m);}
  for(const [name,shape] of Object.entries(shapes)){const v=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,v);g.bufferData(g.ARRAY_BUFFER,new Float32Array(shape.data),g.STATIC_DRAW);let facets=null;if(shape.facets){facets=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,facets);g.bufferData(g.ARRAY_BUFFER,shape.facets,g.STATIC_DRAW);}this.geom[name]={v,facets,n:shape.data.length/6};}
  this.colors=new Map();g.enable(g.DEPTH_TEST);g.depthFunc(g.LEQUAL);
  this.matte=g.createTexture();g.bindTexture(g.TEXTURE_2D,this.matte);g.texImage2D(g.TEXTURE_2D,0,g.RGB,1,1,0,g.RGB,g.UNSIGNED_BYTE,new Uint8Array([31,54,58]));
  g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);this.hasMatte=0;const img=new Image();
  img.onload=()=>{g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,this.matte);g.texImage2D(g.TEXTURE_2D,0,g.RGB,g.RGB,g.UNSIGNED_BYTE,img);g.generateMipmap(g.TEXTURE_2D);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);this.hasMatte=1;};img.src=new URL('./horizon.webp',import.meta.url);
  this.shadowSize=1536;this.shadow=g.createTexture();g.bindTexture(g.TEXTURE_2D,this.shadow);g.texImage2D(g.TEXTURE_2D,0,g.DEPTH_COMPONENT24,this.shadowSize,this.shadowSize,0,g.DEPTH_COMPONENT,g.UNSIGNED_INT,null);
  for(const k of [g.TEXTURE_MIN_FILTER,g.TEXTURE_MAG_FILTER])g.texParameteri(g.TEXTURE_2D,k,g.NEAREST);for(const k of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,k,g.CLAMP_TO_EDGE);
  this.fbo=g.createFramebuffer();g.bindFramebuffer(g.FRAMEBUFFER,this.fbo);g.framebufferTexture2D(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.TEXTURE_2D,this.shadow,0);g.drawBuffers([g.NONE]);g.readBuffer(g.NONE);
  if(g.checkFramebufferStatus(g.FRAMEBUFFER)!==g.FRAMEBUFFER_COMPLETE)throw Error('The shadow target could not be created.');g.bindFramebuffer(g.FRAMEBUFFER,null);
  const light=[-24,35,25],f=unit(light.map(x=>-x)),rt=unit(cross(f,[0,1,0])),up=cross(rt,f);
  const lv=[rt[0],up[0],-f[0],0,rt[1],up[1],-f[1],0,rt[2],up[2],-f[2],0,0,0,dot(f,light),1];
  this.lightVP=mul(identity(),[1/24,0,0,0,0,1/24,0,0,0,0,-2/98,0,0,0,-1,1],lv);
  this.halos=new Float32Array(7*600);this.haloCount=0;this.glowVA=g.createVertexArray();this.glowBuf=g.createBuffer();g.bindVertexArray(this.glowVA);g.bindBuffer(g.ARRAY_BUFFER,this.glowBuf);
  g.enableVertexAttribArray(0);g.vertexAttribPointer(0,4,g.FLOAT,false,28,0);g.enableVertexAttribArray(1);g.vertexAttribPointer(1,3,g.FLOAT,false,28,16);g.bindVertexArray(null);
 }
 glow(x,y,z,size,col,power=1){if(this.haloCount>=600)return;const a=this.halos,i=this.haloCount++*7;a[i]=x;a[i+1]=y;a[i+2]=z;a[i+3]=size;a[i+4]=(col>>16&255)/255*power;a[i+5]=(col>>8&255)/255*power;a[i+6]=(col&255)/255*power;}
 batch(set,name){
  if(set[name])return set[name];const g=this.g,geo=this.geom[name],vao=g.createVertexArray(),buf=g.createBuffer();g.bindVertexArray(vao);g.bindBuffer(g.ARRAY_BUFFER,geo.v);
  for(let j=0;j<2;j++){g.enableVertexAttribArray(j);g.vertexAttribPointer(j,3,g.FLOAT,false,24,j*12);}
  if(geo.facets){g.bindBuffer(g.ARRAY_BUFFER,geo.facets);g.enableVertexAttribArray(7);g.vertexAttribPointer(7,4,g.UNSIGNED_BYTE,true,0,0);}
  g.bindBuffer(g.ARRAY_BUFFER,buf);for(let j=0;j<5;j++){g.enableVertexAttribArray(j+2);g.vertexAttribPointer(j+2,4,g.FLOAT,false,80,j*16);g.vertexAttribDivisor(j+2,1);}g.bindVertexArray(null);
  return set[name]={vao,buf,n:0,data:new Float32Array(20*128),dirty:true,verts:geo.n};
 }
 put(name,m,col,mode=0,fixed=false){
  const b=this.batch(fixed?this.fixed:this.live,name),i=b.n++*20;if(i+20>b.data.length){const v=new Float32Array(b.data.length*2);v.set(b.data);b.data=v;}
  b.data.set(m,i);let c=this.colors.get(col);if(!c){c=rgb(col);this.colors.set(col,c);}b.data[i+16]=c[0];b.data[i+17]=c[1];b.data[i+18]=c[2];b.data[i+19]=mode+(fixed||this.scenery?16:0);b.dirty=true;
 }
 item(name,col,x,y,z,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0,mode=0,fixed=false){this.put(name,trs(this.tmp,x,y,z,rx,ry,rz,sx,sy,sz),col,mode,fixed);}
 segment(a,b,w,col,mode=2,fixed=false,deep=w){
  const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],len=Math.hypot(dx,dy,dz)||.001;
  const n=[dx/len,dy/len,dz/len],r=unit(cross(Math.abs(n[1])>.94?[0,0,1]:[0,1,0],n)),f=cross(r,n),m=this.tmp;
  for(let i=0;i<3;i++){m[i]=r[i]*w;m[4+i]=n[i]*len;m[8+i]=f[i]*deep;m[12+i]=(a[i]+b[i])*.5;}m[3]=m[7]=m[11]=0;m[15]=1;this.put('box',m,col,mode,fixed);
 }
 reset(fixed=false){if(!fixed)this.haloCount=0;for(const b of Object.values(fixed?this.fixed:this.live)){b.n=0;b.dirty=true;}}
 camera(eye,target,fov,quality=1){
  const g=this.g,c=this.canvas,scale=Math.min(devicePixelRatio||1,1.5)*quality;const w=Math.max(2,Math.round(c.clientWidth*scale)),h=Math.max(2,Math.round(c.clientHeight*scale));
  if(c.width!==w||c.height!==h){c.width=w;c.height=h;}g.viewport(0,0,w,h);
  const F=this.F=unit(target.map((v,i)=>v-eye[i])),R=this.R=unit(cross(F,[0,1,0])),U=this.U=cross(R,F);this.eye=eye;const tan=Math.tan(fov*.5),ar=w/h;this.lens=[tan*ar,tan];
  const v=[R[0],U[0],-F[0],0,R[1],U[1],-F[1],0,R[2],U[2],-F[2],0,-dot(R,eye),-dot(U,eye),dot(F,eye),1],near=.12,far=270;
  const p=[1/(tan*ar),0,0,0,0,1/tan,0,0,0,0,(far+near)/(near-far),-1,0,0,2*near*far/(near-far),0];mul(this.vp,p,v);
 }
 project(x,y,z){const m=this.vp,w=m[3]*x+m[7]*y+m[11]*z+m[15];if(w<=.1)return null;return [(.5+.5*(m[0]*x+m[4]*y+m[8]*z+m[12])/w)*this.canvas.clientWidth,(.5-.5*(m[1]*x+m[5]*y+m[9]*z+m[13])/w)*this.canvas.clientHeight];}
 geometry(){const g=this.g;for(const set of [this.fixed,this.live])for(const b of Object.values(set)){if(!b.n)continue;g.bindVertexArray(b.vao);if(b.dirty){g.bindBuffer(g.ARRAY_BUFFER,b.buf);g.bufferData(g.ARRAY_BUFFER,b.data.subarray(0,b.n*20),set===this.fixed?g.STATIC_DRAW:g.DYNAMIC_DRAW);b.dirty=false;}g.drawArraysInstanced(g.TRIANGLES,0,b.verts,b.n);this.calls++;}g.bindVertexArray(null);}
 draw(st,index,t,dark){
  const g=this.g;this.calls=0;g.bindFramebuffer(g.FRAMEBUFFER,this.fbo);g.viewport(0,0,this.shadowSize,this.shadowSize);g.clear(g.DEPTH_BUFFER_BIT);g.useProgram(this.depth);g.uniformMatrix4fv(this.uniforms.get(this.depth).lightVP,false,this.lightVP);this.geometry();
  g.bindFramebuffer(g.FRAMEBUFFER,null);g.viewport(0,0,this.canvas.width,this.canvas.height);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);
  g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,this.matte);g.activeTexture(g.TEXTURE1);g.bindTexture(g.TEXTURE_2D,this.shadow);
  g.useProgram(this.sky);let u=this.uniforms.get(this.sky);g.uniform1i(u.horizon,0);g.uniform1f(u.hasMatte,this.hasMatte);g.uniform1f(u.uDark,dark);
  g.uniform3fv(u.uF,this.F);g.uniform3fv(u.uR,this.R);g.uniform3fv(u.uU,this.U);g.uniform2fv(u.uLens,this.lens);g.uniform3fv(u.uSky,st.sky.map(v=>v*(1-.75*dark)));g.uniform1f(u.uT,t);g.uniform1f(u.uStage,index);g.depthMask(false);g.drawArrays(g.TRIANGLES,0,3);g.depthMask(true);
  g.useProgram(this.program);u=this.uniforms.get(this.program);g.uniformMatrix4fv(u.vp,false,this.vp);g.uniform3fv(u.eye,this.eye);g.uniform3fv(u.uSky,st.sky);g.uniform3fv(u.uLight,st.light);g.uniform1f(u.uStage,index);g.uniform1f(u.uT,t);g.uniform1f(u.uDark,dark);
  g.uniform1i(u.horizon,0);g.uniform1i(u.shadows,1);g.uniform1f(u.hasMatte,this.hasMatte);g.uniformMatrix4fv(u.lightVP,false,this.lightVP);g.uniform1f(u.cutaway,this.bodyA?1:0);g.uniform3fv(u.bodyA,this.bodyA||this.eye);g.uniform3fv(u.bodyB,this.bodyB||this.eye);this.geometry();
  if(this.haloCount){g.useProgram(this.bloom);u=this.uniforms.get(this.bloom);g.uniformMatrix4fv(u.vp,false,this.vp);g.uniform1f(u.scale,this.canvas.height/this.lens[1]);g.bindVertexArray(this.glowVA);g.bindBuffer(g.ARRAY_BUFFER,this.glowBuf);g.bufferData(g.ARRAY_BUFFER,this.halos.subarray(0,this.haloCount*7),g.DYNAMIC_DRAW);g.depthMask(false);g.enable(g.BLEND);g.blendFunc(g.SRC_ALPHA,g.ONE);g.drawArrays(g.POINTS,0,this.haloCount);g.disable(g.BLEND);g.depthMask(true);g.bindVertexArray(null);this.calls++;}
 }
}

