'use strict';

// One batch for the buildings, one for the station steel, one for the lights. The instance colour is the finish.
const MeridianStation = (() => {
  const tint = { iron:'#42515b', dark:'#202d39', roof:'#323f49', beam:'#64747a', brass:'#a27b54', wall:'#617079', red:'#bc5140', ivory:'#f4ceb0', lamp:'#ffb776', signal:'#94e1d6' };
  const vertex = `
    varying vec3 wp, norm, finish, local;
    void main(){
      mat4 m=modelMatrix*instanceMatrix;
      vec4 p=m*vec4(position,1.);
      wp=p.xyz; norm=normalize(mat3(m)*normal); local=position;
      finish=instanceColor; gl_Position=projectionMatrix*viewMatrix*p;
    }`;
  const header = `
    uniform float uLit, clock, arrival;
    varying vec3 wp,norm,finish,local;
    float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float lightAt(vec2 p,vec2 center,vec2 radii){vec2 d=(p-center)/radii;return 1./(1.+dot(d,d)*2.);}
    vec3 haze(vec3 c){return mix(c,vec3(.053,.078,.106),1.-exp(-length(cameraPosition-wp)*.0022));}
  `;
  function material(body, instanced=true) {
    return new THREE.ShaderMaterial({uniforms:{uLit:Lit.u, clock:{value:0},arrival:{value:0}}, vertexShader:instanced?vertex:`
      varying vec3 wp,norm,finish,local;
      void main(){vec4 p=modelMatrix*vec4(position,1.);wp=p.xyz;local=position;norm=normal;finish=vec3(1.);gl_Position=projectionMatrix*viewMatrix*p;}`,
      fragmentShader:header+'\nvoid main(){'+body+'\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'});
  }
  const surfaces = {
    iron: `float face=.44+.33*max(norm.y,0.)+.28*max(dot(norm,normalize(vec3(.6,.15,-.7))),0.);
      vec3 col=finish*(face+.13*lightAt(wp.xz,vec2(0,18),vec2(16,11)));
      vec2 surface=vec2(abs(norm.x)>.5?wp.z:wp.x,wp.y);
      float rib=smoothstep(.014,.055,abs(fract(surface.y*.78)-.50));
      float joint=smoothstep(.004,.025,abs(fract(surface.x*.32+.5)-.5));
      float foot=mix(.62,1.,smoothstep(-.5,1.8,wp.y));
      col*=mix(.53,1.,rib*joint)*foot*(.91+.09*hash(floor(surface*32.)));
      vec3 dd=.5-abs(local);float rim=1.-smoothstep(.001,.011,min(max(dd.x,dd.y),min(max(dd.y,dd.z),max(dd.z,dd.x))));
      col+=vec3(.055,.055,.045)*rim;
      gl_FragColor=vec4(haze(col)*uLit,1.);`,
    city: `float x=abs(norm.x)>.5?wp.z:wp.x;
      vec2 tile=vec2(x*.46,wp.y*.67), id=floor(tile), f=fract(tile);
      float pane=smoothstep(.16,.23,f.x)*(1.-smoothstep(.75,.82,f.x))*smoothstep(.36,.42,f.y)*(1.-smoothstep(.72,.81,f.y));
      float life=hash(id+floor(wp.zx*.024)*3.), district=hash(floor(id/vec2(3.,5.)));
      float lights=pane*step(.72,life)*step(.48,district)*(1.-abs(norm.y));
      vec3 c=finish*(.48+.45*max(0.,dot(norm,vec3(.7,.3,-.5))))+
        mix(vec3(.14,.33,.40),vec3(.86,.37,.12),district)*lights*(.16+.64*life);
      c*=.67+.33*smoothstep(.03,.09,fract(wp.y*.7));
      gl_FragColor=vec4(haze(c)*uLit,1.);`,
    lamp: `gl_FragColor=vec4(haze(finish*(1.6+.35*arrival))*uLit,1.);`,
    deck: `vec2 uv=wp.xz;
      float bay=floor((uv.y+2.)/4.);vec2 slab=vec2(uv.x+mod(bay,2.)*2.8,uv.y);
      vec2 grid=abs(fract(slab/vec2(5.6,4.)+.5)-.5)*vec2(5.6,4.);
      float joint=smoothstep(.012,.055,min(grid.x,grid.y));
      float ripple=sin(uv.y*84.+sin(uv.x*17.))*sin(uv.x*6.7-uv.y*7.);
      float along=abs(abs(uv.x)-13.6), strip=1.-smoothstep(.015,.047,along);
      float amber=lightAt(vec2(abs(uv.x),mod(uv.y+5.,10.)-5.),vec2(13.,0.),vec2(3.,1.8));
      float wet=pow(max(0.,1.-abs(sin(uv.x*.74+sin(uv.y*.18)*.5))),5.);
      float grit=hash(floor(uv*52.)), streak=sin(uv.x*9.2+sin(uv.y*2.3))*sin(uv.y*4.+uv.x);
      float sheen=smoothstep(.11,.79,sin(uv.x*.71+sin(uv.y*.9)*.9)*.6+sin(uv.y*.63-uv.x*.37)*.5);
      float viewRim=pow(1.-abs(normalize(cameraPosition-wp).y),3.);
      vec3 c=mix(vec3(.007,.010,.014),vec3(.030,.042,.051),joint)*(.79+.25*hash(floor(slab/vec2(5.6,4.)))+.10*grit);
      c+=vec3(.33,.13,.038)*amber*(.19+1.15*wet+.10*ripple)+vec3(.23,.21,.16)*strip;
      c+=vec3(.028,.052,.065)*sheen*viewRim*(.8+.2*streak);
      vec2 slats=(uv.x-uv.y*.39+vec2(-3.2,6.))*vec2(.51,.82);
      float canopyLight=dot(exp(-slats*slats),vec2(.45,.26));
      c+=canopyLight*vec3(.21,.10,.039)*(.55+sheen*viewRim);
      float tread=step(17.,abs(uv.x))*step(abs(uv.x),17.6)*step(.78,fract((uv.y+uv.x)*2.));
      c+=tread*vec3(.28,.16,.055);
      vec3 V=normalize(wp-cameraPosition),refl=reflect(V,normalize(vec3(ripple*.016,1.,streak*.018)));
      vec2 reflectedUV=vec2(atan(refl.x,refl.z)/3.14159+.51,.27+asin(clamp(refl.y,-1.,1.))*.70);
      vec3 reflectedCity=texture2D(matte,reflectedUV).rgb;
      c+=wetLevel*viewRim*(.15+.75*sheen)*reflectedCity*.84;
      vec2 lampDir=normalize(vec2(-.32,1.));float onWheel=abs(length(vec2(dot(refl.xz,vec2(lampDir.y,-lampDir.x)),refl.y-.185))-.151);
      c+=wetLevel*vec3(.42,.20,.065)*exp(-onWheel*170.)*max(0.,dot(refl.xz,lampDir))*sheen*viewRim;
      float railGlow=exp(-abs(mod(uv.x+uv.y*.034+2.,4.)-2.)*14.)*(.5+.5*sin(uv.y*61.+ripple));
      c+=wetLevel*vec3(.12,.065,.026)*railGlow*sheen*viewRim;
      gl_FragColor=vec4(haze(c)*uLit,1.);`
  };
  let active=null;
  function dispose(){
    if(!active) return;
    active.matte.dispose();
    active.group.traverse(o=>{if(o.isInstancedMesh)o.dispose();});
    for(const m of active.materials){if(m.map)m.map.dispose();m.dispose();}
    active=null;
  }
  function build(group){
    dispose(); TownArt.clear();
    World.fogBaseTarget.setRGB(.012,.018,.031); World.fogDensityTarget=.003;
    const materials=[], mats={};
    for(const key of Object.keys(surfaces)){mats[key]=material(surfaces[key],key!=='deck');materials.push(mats[key]);}
    const unit=new THREE.BoxGeometry(1,1,1), dummy=new THREE.Object3D(), color=new THREE.Color(), batches=new Map();
    let seed=1395049;
    function dice(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
    function box(x,y,z,w,h,d,finish='iron',type='iron',parent=group,rotZ=0,rotY=0){
      let batch=batches.get(parent);
      if(!batch){batch={};batches.set(parent,batch);}
      const list=batch[type]||=([]);
      dummy.position.set(x,y,z);dummy.rotation.set(0,rotY,rotZ);dummy.scale.set(w,h,d);dummy.updateMatrix();
      const slot=World.slot(list.length);
      list.push({matrix:dummy.matrix.clone(),finish:tint[finish]||finish,slot});return slot;
    }
    function rod(a,b,width,depth,finish='beam',type='iron',parent=group){
      const dx=b[0]-a[0],dy=b[1]-a[1];
      return box((a[0]+b[0])*.5,(a[1]+b[1])*.5,(a[2]+b[2])*.5,width,Math.hypot(dx,dy),depth,finish,type,parent,-Math.atan2(dx,dy));
    }
    function barrier(x,z,w,h,d){
      const solid=World.box({x0:x-w/2,x1:x+w/2,y0:0,y1:h,z0:z-d/2,z1:z+d/2});
      const parts=[box(x,h/2,z,w,h,d,'wall'),box(x,h+.015,z,w+.03,.03,d+.03,'brass')];
      Destruct.register(solid,parts,World.wallMat,'wall');
    }
    function sign(label,sub,x,y,z,w,h,yaw=0,floor=false){
      const c=document.createElement('canvas');c.width=1024;c.height=160;
      const g=c.getContext('2d');if(!floor){g.fillStyle='#18262d';g.fillRect(0,0,1024,160);}g.fillStyle='#dda26d';g.fillRect(0,0,13,160);
      g.fillStyle='#e7dfcc';g.font='bold 71px Arial';g.fillText(label,37,88);
      g.font='26px monospace';g.fillStyle='#9eb0af';g.fillText(sub,41,132);
      const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;
      const m=new THREE.MeshBasicMaterial({map:tex,side:THREE.DoubleSide,transparent:floor,opacity:floor?.35:1,depthWrite:!floor});materials.push(m);Lit.track(m,'color');
      const plane=new THREE.Mesh(new THREE.PlaneGeometry(w,h),m);plane.position.set(x,y,z);plane.rotation.y=yaw;if(floor){plane.rotation.order='YXZ';plane.rotation.x=-Math.PI/2;}group.add(plane);
    }
    const floor=new THREE.Mesh(new THREE.PlaneGeometry(47,47),mats.deck);
    floor.rotation.x=-Math.PI/2;floor.position.y=-.008;group.add(floor);
    // The platform and rails sit above the city. Only objects within reach enter the collision index.
    box(0,-1.55,0,47,3,47,'dark');
    for(const side of [-1,1]){
      for(let i=-20;i<=20;i+=5){
        barrier(side*22,i,.32,1.04,4.9);
        box(side*21.81,.8,i,.035,.06,.42,'lamp','lamp');
        if(Math.abs(i)>5)barrier(i,side*22,4.9,.85,.42);
      }
      barrier(0,side*22,14.9,.85,.42);
      // The canopy soffits carry a long reflected practical and a row of ribs.
      box(side*20,5.05,0,6.2,.36,38.8,'dark');
      box(side*16.96,4.95,0,.14,.4,39.1,'brass');
      for(let z=-18.6;z<19;z+=1.4)box(side*20,4.77,z,6.2,.17,.14,'beam');
      for(let z=-17;z<19;z+=4.4)box(side*18.2,4.66,z,.14,.055,2.85,'ivory','lamp');
      for(const z of [-15,-5,5,15]){
        const x=side*16.2;
        const post=World.box({x0:x-.23,x1:x+.23,y0:0,y1:4.4,z0:z-.29,z1:z+.29});
        const pieces=[box(x,2.2,z,.45,4.4,.57,'iron'),box(x,4.38,z,.82,.22,.76,'dark'),
          box(x-side*.72,4.24,z,1.43,.12,.26,'beam'),box(x-side*1.18,4.11,z,.68,.095,.24,'lamp','lamp')];
        Destruct.register(post,pieces,World.wallMat,'metal');
        for(let j=0;j<3;j++)box(x,.03,z+j*.18-.2,.95,.03,.07,'brass');
      }
      for(const rail of [26.8,29.2,35.1,37.5])box(side*rail,-.5,0,.11,.3,175,'beam');
      for(let j=-84;j<=84;j+=2.2)box(side*32,-.78,j,15,.3,.28,'dark');
      // Repeating gantries have open bays, so they can frame a fighter without boxing in the camera.
      for(const z of [-66,-36,-23,23,36,66]){
        box(side*24,5,z,.62,17,.72,'iron');
        rod([side*24,10,z],[side*17,16,z],.39,.52,'beam');
        box(side*21,13.3,z,6.1,.28,.46,'iron');
        box(side*24,7.8,z,.7,.085,.8,'brass','lamp');
      }
      for(const z of [-36,36,66,-66]){
        box(0,15.8,z,49,.48,.64,'beam');box(0,17.75,z,49,.38,.57,'iron');
        for(let x=-24;x<24;x+=4)rod([x,15.85,z],[x+4,17.7,z],.16,.23,'iron');
      }
      for(let j=0;j<49;j++){
        const angle=dice()*Math.PI*2, radius=52+dice()*188, w=3+dice()*13, depth=4+dice()*12;
        let top=-13+Math.pow(dice(),2)*28+(radius-52)*.035;
        const x=Math.sin(angle)*radius,z=Math.cos(angle)*radius;
        if(z>38 && Math.abs(x/z+.32)<.28)top=Math.min(top,z*.039-4);
        box(x,(top-72)/2,z,w,top+72,depth,dice()>.55?'#354951':'#32404e','city');
        if(j%4===0){box(x,top+1.2,z,w*.65,2.4,depth*.73,'iron');box(x+w*.24,top+3.7,z,.12,5,.12,'iron');box(x+w*.24,top+6.2,z,.18,.13,.18,'red','lamp');}
        if(j%3===0){box(x,top-.6,z,w*1.05,.37,depth*1.04,'beam');box(x-w*.36,top-8,z,.36,15,depth*1.012,'brass');}
      }
    }
    for(const x of [-10,11]){
      barrier(x,-10,3.2,1.25,1.5);
      for(let z=-.5;z<=.6;z+=.22)box(x,1.3,-10+z,2.8,.045,.065,'beam');
    }
    for(const side of [-1,1]){
      for(const z of [-12,0,12])sign('06   /   MERIDIAN','STAND BEHIND THE LINE',side*12,.014,z,5.8,.9,side*Math.PI/2,true);
      for(let z=-20;z<22;z+=2.1){
        box(side*15,.013,z,.33,.009,.075,'brass');
        box(side*21.79,.47,z,.038,.48,.10,'dark');
      }
    }
    sign('MERIDIAN','TOMBAUGH  /  ORBITAL RAIL',0,8,27.7,10.5,1.65,Math.PI);
    for(const x of [-5.1,5.1])box(x,11.9,27.9,.10,7.8,.12,'beam');
    sign('LAST SERVICE','MERIDIAN  /  DEPARTURES',0,6.3,-27.4,9,1.42);
    // The wheel is a piece of machinery. Its lit inner track disappears behind ribs and the overhead line.
    const wheel=new THREE.Group();wheel.position.set(-48,29,153);wheel.rotation.set(.10,-.25,-.19);group.add(wheel);
    for(let i=0;i<112;i++){
      const a=i/112*Math.PI*2, sn=Math.sin(a),cs=Math.cos(a);
      box(cs*24,sn*24,0,1.02,1.42,.9,'brass','iron',wheel,a);
      box(cs*23.52,sn*23.52,-.5,.18,1.46,.18,'lamp','lamp',wheel,a);
      if(i%4===0)box(cs*24.7,sn*24.7,-.48,2.75,.22,1.3,'dark','iron',wheel,a);
    }
    for(let j=0;j<3;j++)box(-50+j*4.5,7,153,1.3,18,2.5,'iron');
    const train=new THREE.Group();group.add(train);
    for(let i=0;i<6;i++){
      const z=i*9.8;box(0,1.22,z,3.55,2.62,9.4,'red','iron',train);
      box(0,2.62,z,3.3,.22,9.1,'roof','iron',train);
      box(-1.80,1.32,z,.025,.08,9.25,'brass','lamp',train);
      for(let j=-3.5;j<=3.5;j+=1.15){box(-1.79,1.95,z+j,.035,.60,.72,'ivory','lamp',train);box(1.79,1.95,z+j,.035,.60,.72,'ivory','lamp',train);}
      for(const side of [-1,1])box(side*1.10,1.12,z-4.72,.35,.14,.06,'lamp','lamp',train);
    }
    const skyM=material(`
      vec3 dir=normalize(wp-cameraPosition);float v=max(dir.y,0.);
      float horizon=exp(-v*7.5);float west=pow(max(0.,dot(normalize(vec3(-.29,.075,1.)),dir)),8.);
      vec3 c=mix(vec3(.008,.015,.032),vec3(.115,.153,.182),horizon);
      c+=west*exp(-abs(dir.y-.065)*12.)*vec3(.32,.133,.065);
      float band=sin(dir.x*19.+dir.z*15.+dir.y*37.)+.5*sin(dir.x*51.-dir.y*46.);
      c+=.013*band*horizon;
      vec2 p=vec2(atan(dir.x,dir.z),asin(clamp(dir.y,-1.,1.)))*420.;
      float star=step(.995,hash(floor(p)))*(1.-smoothstep(.02,.32,length(fract(p)-.5)))*smoothstep(.09,.32,dir.y);
      vec2 matteUV=vec2(atan(dir.x,dir.z)/3.14159+.51,.27+asin(clamp(dir.y,-1.,1.))*1.43);
      vec3 city=texture2D(matte,matteUV).rgb;
      c=mix(c,city,.96*smoothstep(-.6,-.28,dir.y)*(1.-smoothstep(.39,.54,dir.y)));
      gl_FragColor=vec4((c+star*.16)*uLit,1.);`,false);
    const matte=new THREE.TextureLoader().load('tombaugh.webp');matte.colorSpace=THREE.SRGBColorSpace;matte.wrapS=THREE.MirroredRepeatWrapping;
    skyM.fragmentShader='uniform sampler2D matte;\n'+skyM.fragmentShader;skyM.uniforms.matte={value:matte};
    mats.deck.fragmentShader='uniform sampler2D matte;uniform float wetLevel;\n'+mats.deck.fragmentShader;
    mats.deck.uniforms.matte={value:matte};mats.deck.uniforms.wetLevel={value:1};
    skyM.side=THREE.BackSide;skyM.depthWrite=false;materials.push(skyM);
    const dome=new THREE.Mesh(new THREE.SphereGeometry(390,48,20),skyM);dome.renderOrder=-10;group.add(dome);
    let count=0,draws=0;
    for(const [parent,byMat] of batches)for(const [type,list] of Object.entries(byMat)){
      const mesh=new THREE.InstancedMesh(unit,mats[type],list.length);mesh.name='Meridian '+type;
      list.forEach(({matrix,finish,slot},i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color.set(finish));slot.im=mesh;slot.m=matrix;});
      mesh.computeBoundingSphere();parent.add(mesh);count+=list.length;draws++;
    }
    const shadowMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{},
      vertexShader:'varying vec2 uv0;void main(){uv0=uv;gl_Position=projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.);}',
      fragmentShader:'varying vec2 uv0;void main(){float r=dot(uv0-.5,uv0-.5);gl_FragColor=vec4(.004,.007,.010,.72*exp(-r*13.)*(1.-smoothstep(.14,.25,r)));}'});
    const shadows=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),shadowMat,24);
    materials.push(shadowMat);shadows.count=0;shadows.frustumCulled=false;shadows.renderOrder=1;group.add(shadows);
    train.position.set(28,0,-110);
    active={group,train,shadows,dummy,matte,materials,mats,elapsed:0,count,draws:draws+1};
  }
  function tick(dt){
    if(!active||World.G!==active.group)return;
    active.elapsed+=dt;
    active.mats.deck.uniforms.wetLevel.value=Settings.get('townWet')??1;
    const phase=(active.elapsed+7)%26;
    active.train.position.z=Settings.get('townMotion')===false||Game.wave===6&&Game.interT? -16 : -122+phase*10.8;
    active.mats.lamp.uniforms.arrival.value=Math.exp(-Math.abs(phase-10)*.65);
    const shadows=active.shadows,d=active.dummy;
    shadows.count=0;shadows.visible=Settings.get('townShade')!==0;
    function shadow(p){
      if(shadows.count>=24||p.state==='dead')return;
      const ground=World.groundAt(p.x,p.z,p.y+.12),height=Math.max(0,p.y-ground),scale=p.scale||1;
      if(height>5)return;
      d.position.set(p.x+.18,ground+.014,p.z+.14);d.rotation.set(-Math.PI/2,0,-.52);
      d.scale.set((1.35+height*.11)*scale,(2.1+height*.22)*scale,1);d.updateMatrix();shadows.setMatrixAt(shadows.count++,d.matrix);
    }
    shadow(Player);if(Partner.here)shadow(Partner);for(const e of Enemies.list)if(e.alive)shadow(e);
    shadows.instanceMatrix.needsUpdate=true;
  }
  return {build,tick,dispose,get active(){return active;}};
})();

