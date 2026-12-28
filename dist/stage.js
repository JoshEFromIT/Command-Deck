// Puts the disasters in sequences.js on their feet: fire, arcs, falling girders, loose objects
// and people in the air. Everything is pooled and lives in one group that moves to whichever
// deck the captain is on, so a quiet ship draws none of it.
import {T,V,PI,tau,group,mesh,box,halo,paint,finish,rng,bake} from './art.js'
import {clamp,room} from './ship.js'
import {volume,openings,opening,sectionOf,HEIGHT} from './rooms.js'
import {spotOn} from './structure.js'
import {Director,sequences,fitting} from './sequences.js'
import {dangling,flame,wreckage} from './rupture.js'
import {plumeMap} from './havoc.js'

const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)}
const cloud=`float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
 float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
  return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
 float puff(vec3 p){return n3(p)*.52+n3(p*2.1+3.)*.27+n3(p*4.3+7.)*.14+n3(p*8.7+1.)*.07;}`
// Soot burned into a deck: dense in the middle, with streaks thrown outward.
const scorchMap=rand=>paint(256,256,c=>{
 const f=c.createRadialGradient(128,128,8,128,128,120);f.addColorStop(0,'#050506f0');f.addColorStop(.45,'#08080ac0');f.addColorStop(1,'#0a0a0c00');c.fillStyle=f;c.fillRect(0,0,256,256)
 for(let i=0;i<150;i++){const a=rand()*tau,r=30+rand()*40,l=20+rand()*50,w=2+rand()*7;c.save();c.translate(128,128);c.rotate(a);const s=c.createLinearGradient(r,0,r+l,0);s.addColorStop(0,'#06060870');s.addColorStop(1,'#06060800');c.fillStyle=s;c.beginPath();c.moveTo(r,-w);c.lineTo(r+l,0);c.lineTo(r,w);c.fill();c.restore()}
})
// A ball of burning gas. It swells fast and then slows; the surface boils outward, cools from
// white through orange to soot, and tears into wisps as it thins.
function fireball(parent){
 const uniforms={age:{value:2},seed:{value:0},soot:{value:1}},m=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,side:T.FrontSide,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
  vertexShader:`uniform float age,seed;varying vec3 at,eye,nrm;varying float bulge;${cloud}
   void main(){vec3 n=normalize(position);bulge=puff(n*1.7+vec3(seed,seed*1.7-age*.9,seed*.6));vec3 q=n*(.55+bulge*.9);at=n;nrm=normalize(normalMatrix*n);vec4 v=modelViewMatrix*vec4(q,1.);eye=-v.xyz;gl_Position=projectionMatrix*v;}`,
  fragmentShader:`uniform float age,seed,soot;varying vec3 at,eye,nrm;varying float bulge;${cloud}
   void main(){
    float f=clamp(dot(normalize(nrm),normalize(eye)),0.,1.),w=puff(at*2.2-seed),d=puff(at*4.2+vec3(seed*2.,-age*1.6,seed)+w*1.6),vein=1.-abs(2.*puff(at*3.1+w*2.2+vec3(age,seed,-seed))-1.);
    float heat=clamp(1.2-age*3.4+(d-.5)*2.1+(vein-.8)*1.3+(bulge-.5)*1.1-(1.-f)*.5,0.,1.5);
    float lit=smoothstep(.03,.3,heat),body=mix(smoothstep(.12,1.,f)*.85,smoothstep(.02,.45,f),lit)*smoothstep(age*1.05-.5,age*1.05-.1,d+.12)*smoothstep(.25,1.5,eye.z);
    vec3 smoke=mix(vec3(.004),vec3(.03,.027,.026),d)*soot,fire=mix(vec3(.3,.018,.002),vec3(1.25,.27,.022),smoothstep(.12,.6,heat));fire=mix(fire,vec3(1.9,.82,.17),smoothstep(.6,1.05,heat));fire=mix(fire,vec3(2.5,1.7,.8),smoothstep(1.1,1.5,heat));
    float a=body*mix(.82*(1.-smoothstep(.45,1.,age)),.96,lit);
    gl_FragColor=vec4(mix(smoke,fire,lit)*a,a);
    #include <colorspace_fragment>
   }`})
 const o=new T.Mesh(shape(),m);o.visible=false;o.renderOrder=7;o.frustumCulled=false;parent.add(o);return {o,uniforms,t:9,life:1,size:1,v:V()}
}
let ballShape;const shape=()=>ballShape??=new T.IcosahedronGeometry(1,15)
// An electric arc: a jagged path, redrawn many times a second and turned to face the viewer.
function bolt(parent){
 const n=26,centre=new Float32Array(n*6),along=new Float32Array(n*6),side=new Float32Array(n*2),index=[];for(let i=0;i<n;i++){side[i*2]=-1;side[i*2+1]=1;if(i<n-1){const k=i*2;index.push(k,k+1,k+2,k+1,k+3,k+2)}}
 const g=new T.BufferGeometry();g.setIndex(index);g.setAttribute('position',new T.BufferAttribute(centre,3));g.setAttribute('along',new T.BufferAttribute(along,3));g.setAttribute('side',new T.BufferAttribute(side,1))
 const uniforms={power:{value:1},wide:{value:.16}},m=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
  vertexShader:`attribute vec3 along;attribute float side;uniform float wide;varying float e;void main(){e=side;vec4 v=modelViewMatrix*vec4(position,1.);vec3 t=normalize((modelViewMatrix*vec4(along,0.)).xyz),s=normalize(cross(t,normalize(v.xyz)));v.xyz+=s*side*wide;gl_Position=projectionMatrix*v;}`,
  fragmentShader:`uniform float power;varying float e;void main(){float d=min(abs(e),1.);vec3 c=vec3(.16,.42,1.)*pow(1.-d,3.)*1.5+vec3(2.6,3.6,5.)*smoothstep(.2,.04,d);gl_FragColor=vec4(c*power,1.);
   #include <colorspace_fragment>
  }`})
 const o=new T.Mesh(g,m);o.frustumCulled=false;o.visible=false;o.renderOrder=8;parent.add(o);const ends=[0,1].map(()=>halo(parent,0,0,0,.9,.9,0x8fc4ff,0))
 return {o,uniforms,ends,strike(a,b,rand){
   const d=b.clone().sub(a),len=d.length(),x=V(d.y,-d.x,.01).normalize(),y=d.clone().normalize().cross(x),pts=[];let u=0,w=0
   for(let i=0;i<n;i++){const k=i/(n-1),hold=Math.sin(k*PI);u=u*.72+(rand()-.5)*len*.12;w=w*.72+(rand()-.5)*len*.12;pts.push(a.clone().addScaledVector(d,k).addScaledVector(x,u*hold).addScaledVector(y,w*hold))}
   pts.forEach((p,i)=>{const t=pts[Math.min(i+1,n-1)].clone().sub(pts[Math.max(0,i-1)]);for(const j of [0,3]){centre.set([p.x,p.y,p.z],i*6+j);along.set([t.x,t.y,t.z],i*6+j)}})
   g.attributes.position.needsUpdate=g.attributes.along.needsUpdate=true;ends[0].position.copy(a);ends[1].position.copy(b)
 },show(k){o.visible=k>.02;uniforms.power.value=k;for(const e of ends){e.visible=k>.02;e.material.opacity=k*.8}}}
}
// Hot fragments: they fall, bounce, skitter and go out. Drawn as short streaks along their path.
function embers(parent,rand,n=700){
 const list=Array.from({length:n},()=>({t:9,life:1,x:0,y:0,z:0,u:0,v:0,w:0})),at=new Float32Array(n*6),col=new Float32Array(n*6),g=new T.BufferGeometry();let next=0
 g.setAttribute('position',new T.BufferAttribute(at,3));g.setAttribute('color',new T.BufferAttribute(col,3))
 const o=new T.LineSegments(g,new T.LineBasicMaterial({vertexColors:true,blending:T.AdditiveBlending,transparent:true,depthWrite:false,toneMapped:false}));o.frustumCulled=false;o.renderOrder=8;parent.add(o)
 return {o,throw(p,count,power,dir){for(let i=0;i<count;i++){const e=list[next=(next+1)%n],a=rand()*tau,b=Math.acos(2*rand()-1),k=power*(.25+rand());Object.assign(e,{t:0,life:.5+rand()*1.5,x:p.x,y:p.y,z:p.z,u:Math.sin(b)*Math.cos(a)*k+(dir?.x||0),v:Math.cos(b)*k*.8+power*.3+(dir?.y||0),w:Math.sin(b)*Math.sin(a)*k+(dir?.z||0)})}},
 update(dt,gravity){let alive=0
   for(let i=0;i<n;i++){const e=list[i],j=i*6;e.t+=dt;if(e.t>e.life){if(at[j+1]>-90)at.fill(-99,j,j+6);continue}alive++
     e.v-=9.8*gravity*dt;const drag=Math.exp(-dt*.5);e.u*=drag;e.w*=drag;e.x+=e.u*dt;e.y+=e.v*dt;e.z+=e.w*dt;if(e.y<.02&&e.v<0){e.y=.02;e.v*=-.38;e.u*=.7;e.w*=.7}
     at[j]=e.x;at[j+1]=e.y;at[j+2]=e.z;at[j+3]=e.x-e.u*.028;at[j+4]=e.y-e.v*.028;at[j+5]=e.z-e.w*.028
     const k=(1-e.t/e.life)**.7*3.2;col[j]=k*1.1;col[j+1]=k*.62*(1-e.t/e.life*.5);col[j+2]=k*.24;col[j+3]=k*.6;col[j+4]=k*.2;col[j+5]=k*.04}
   o.visible=alive>0;g.attributes.position.needsUpdate=g.attributes.color.needsUpdate=true}}
}
// Things that were not tied down. A body has a place, a speed and a spin; the room is a box.
// One shape in one material, from the same parts everything else is built with.
const shaped=build=>{const g=new T.Group();build(g);bake(g);return g.children[0].geometry}
const kinds=[
 {n:30,r:.02,make:()=>new T.BoxGeometry(.27,.014,.19),m:()=>finish(0x18222c,.5,.18),flat:true},
 {n:22,r:.05,make:()=>new T.CylinderGeometry(.045,.038,.1,14),m:()=>finish(0xd9e0e6,.05,.3)},
 {n:26,r:.03,make:()=>new T.BoxGeometry(.7,.03,.7),m:()=>finish(0x8b959f,.35,.6),flat:true,big:true},
 {n:70,r:.03,make:()=>new T.TetrahedronGeometry(.075).scale(1,.4,1.3),m:()=>finish(0x39424c,.6,.55),grit:true},
 {n:14,r:.04,make:()=>new T.CylinderGeometry(.03,.03,.8,10).rotateZ(PI/2),m:()=>finish(0x9aa6b1,.9,.35)},
 {n:7,r:.2,m:()=>finish(0x7e8892,.75,.38),make(){return shaped(g=>{const m=this.m();for(const [r,h,y] of [[.2,.06,.3],[.19,.03,-.3],[.035,.6,0]]){const c=mesh(g,new T.CylinderGeometry(r,r*1.04,h,22),m,0,y,0);c.castShadow=true}})}},
 {n:9,r:.17,m:()=>finish(0xaab4bd,.35,.5),make(){return shaped(g=>{const m=this.m();box(g,m,0,0,0,.62,.32,.42);for(const x of [-.24,.24])box(g,m,x,0,0,.05,.345,.445);box(g,m,0,.03,0,.64,.02,.44);box(g,m,0,.19,0,.2,.03,.05)})}},
 {n:12,r:.045,make:()=>new T.LatheGeometry([[0,-.15],[.042,-.15],[.045,-.13],[.045,.03],[.018,.09],[.018,.15],[0,.15]].map(p=>new T.Vector2(...p)),14),m:()=>finish(0x1f4a3a,.1,.12)}
]
function clutter(parent,rand){
 const sets=kinds.map(k=>{const o=new T.InstancedMesh(k.make(),k.m(),k.n);o.frustumCulled=false;o.castShadow=o.receiveShadow=true;o.count=k.n;parent.add(o);return {...k,o,next:0,list:Array.from({length:k.n},()=>({on:false,p:V(),v:V(),q:new T.Quaternion(),w:V(),rest:true}))}})
 const form=new T.Matrix4(),one=V(1,1,1),none=V(0,0,0),turn=new T.Quaternion(),axis=V(),spill=(set,b)=>{const flat=new T.Euler().setFromQuaternion(b.q,'YXZ');b.q.setFromEuler(new T.Euler(set.flat?(rand()-.5)*.05:flat.x,flat.y,0,'YXZ'))}
 return {sets,
  put(k,p,v,spin=6){const set=sets[k],b=set.list[set.next=(set.next+1)%set.n];b.on=true;b.rest=false;b.p.copy(p);b.v.copy(v);b.q.set(rand()-.5,rand()-.5,rand()-.5,rand()-.5).normalize();b.w.set(rand()-.5,rand()-.5,rand()-.5).multiplyScalar(spin);return b},
  wake(){for(const s of sets)for(const b of s.list)if(b.on)b.rest=false},
  clear(){for(const s of sets)for(const b of s.list)b.on=false},
  update(dt,{low,high,gravity,hole,t}){
   for(const set of sets){let shown=false
    for(let i=0;i<set.n;i++){const b=set.list[i]
     if(!b.on){set.o.setMatrixAt(i,form.compose(b.p,b.q,none));continue}shown=true
     if(!b.rest||hole||gravity<.5){
       b.rest=false;b.v.y-=9.8*gravity*dt
       if(gravity<.5){b.v.multiplyScalar(Math.exp(-dt*.5));b.v.y+=dt*(.55*Math.sin(i*7.1+t*.3)+(b.p.y<1?.5:-.12))}
       if(hole){axis.set(hole.x-b.p.x,hole.y-b.p.y,hole.z-b.p.z);const d=axis.length();b.v.addScaledVector(axis,dt*(26/(d+1.2)+5)/d);if(d<.8){b.on=false;continue}}
       b.p.addScaledVector(b.v,dt);const w=b.w.length();if(w>.01)b.q.premultiply(turn.setFromAxisAngle(axis.copy(b.w).divideScalar(w),w*dt))
       if(b.p.y<set.r){b.p.y=set.r;if(b.v.y<0){const hit=-b.v.y;b.v.y=hit>1?hit*.32:0;b.v.x*=.62;b.v.z*=.62;b.w.multiplyScalar(.55);if(hit<=1&&gravity>.9&&b.v.lengthSq()<.12&&!hole){b.rest=true;spill(set,b)}}}
       if(b.p.y>high[1]-.1){b.p.y=high[1]-.1;b.v.y*=-.4}
       for(const [c,k] of [['x',0],['z',2]]){if(b.p[c]<low[k]+.15){b.p[c]=low[k]+.15;b.v[c]*=-.4}if(b.p[c]>high[k]-.15){b.p[c]=high[k]-.15;b.v[c]*=-.4}}
     }
     set.o.setMatrixAt(i,form.compose(b.p,b.q,one))}
    set.o.visible=shown;set.o.instanceMatrix.needsUpdate=true}
  }}
}
// A structural frame from the overhead, hinged at one end. It swings down and stays there.
function girder(parent,rand){
 const g=group(parent),arm=group(g),steel=finish(0x5b646e,.85,.45),char=finish(0x23211f,.6,.7),L=5.7
 for(const y of [-.17,.17])box(arm,steel,L/2,y,0,L,.045,.34);box(arm,steel,L/2,0,0,L,.32,.04)
 for(let i=0;i<9;i++){box(arm,char,.5+i*.6,0,.05,.05,.3,.12);box(arm,char,.5+i*.6,0,-.05,.05,.3,.12)}
 for(let i=0;i<6;i++)box(arm,char,L-.06+rand()*.16,(rand()-.5)*.3,(rand()-.5)*.3,.3,.04,.12,rand(),rand(),rand());box(arm,char,L*.62,.24,.05,1.1,.16,.5,0,0,.08)
 bake(arm);const skirt=group(arm,L*.4,0,0);dangling(skirt,rand,0,0,0,1);for(const o of [...skirt.children])if(o.isGroup)o.removeFromParent()
 g.visible=false;arm.traverse(o=>{if(o.isMesh)o.castShadow=true});return {g,arm,skirt,L,on:false,a:0,w:0,done:false}
}
// Fractures spreading from a few points under strain. Drawn once: red holds when each part of a
// line is reached, green how open it is, so growing them is one comparison in the shader.
const fractures=rand=>{
 const map=paint(1024,896,c=>{
  c.fillStyle='#f00';c.fillRect(0,0,1024,896);c.lineCap='round'
  const run=(x,y,a,left,from,wide,deep)=>{
    let t=from;while(left>0){
      const step=9+rand()*26,b=a+(rand()-.5)*.62,u=x+Math.cos(b)*step,v=y+Math.sin(b)*step;t+=step/620;if(t>.98)return
      c.strokeStyle=`rgb(${Math.round(t*250)},${Math.round(90+165*Math.min(1,wide/3))},0)`;c.lineWidth=Math.max(.8,wide*(.7+rand()*.6));c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()
      if(deep<4&&rand()<.2)run(u,v,b+(rand()<.5?-1:1)*(.45+rand()*.75),left*(.35+rand()*.35),t,wide*.55,deep+1)
      x=u;y=v;a+=(b-a)*.55+(rand()-.5)*.12;left-=step;wide*=.965
    }}
  for(const [x,y,n,far,at] of [[512,470,11,520,0],[300,330,6,300,.3],[735,585,6,320,.38]]){
    for(let i=0;i<n;i++)run(x,y,i/n*tau+rand()*.4,far*(.5+rand()*.6),at,2.6,0)
    // Short arcs join the spokes near each centre.
    for(let ring=1;ring<4;ring++)for(let i=0;i<9;i++)if(rand()<.6){const a=i/9*tau+rand()*.3,r=ring*(17+rand()*13);c.strokeStyle=`rgb(${Math.round((at+.06+ring*.05)*250)},130,0)`;c.lineWidth=1.3;c.beginPath();c.moveTo(x+Math.cos(a)*r,y+Math.sin(a)*r);c.lineTo(x+Math.cos(a+.55)*r*1.06,y+Math.sin(a+.55)*r*1.06);c.stroke()}
  }})
 map.colorSpace=T.NoColorSpace;return map
}
function fracture(parent,rand){
 const uniforms={grow:{value:0},time:{value:0},map:{value:fractures(rand)}},m=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
  vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 st;uniform float grow,time;uniform sampler2D map;
   float open(vec2 q){vec4 c=texture2D(map,q);return c.g*smoothstep(0.,.05,grow*1.04-c.r);}
   void main(){
    float a=open(st),b=open(st+vec2(.0016,-.0022)),strain=smoothstep(.45,1.,grow);
    // A bright broken edge beside each dark gap; under full strain light comes through the gap.
    vec3 c=vec3(.42,.5,.58)*b*(1.-a)*.8+vec3(.3,.5,.68)*a*(.3+strain*(1.1+.6*sin(time*23.)*sin(time*9.)));gl_FragColor=vec4(c,max(a*.94,b*.5));
    #include <colorspace_fragment>
   }`})
 const o=new T.Mesh(new T.PlaneGeometry(5.2,4.1),m);o.visible=false;o.renderOrder=5;parent.add(o);return {o,uniforms,t:0,life:0}
}
// A blast door that drops across a passage. The far side takes the fire, and the heat comes through.
function blastDoor(parent){
 const g=group(parent),slab=group(g),plate=finish(0x4c545d,.8,.5),rib=finish(0x2a2f36,.7,.55),mark=finish(0xc79a3a,.35,.6)
 box(slab,plate,0,HEIGHT/2,0,1,HEIGHT,.16);for(let i=0;i<7;i++)box(slab,rib,0,.32+i*.62,.085,1,.07,.06)
 for(const y of [.14,HEIGHT-.16])for(let i=0;i<9;i++)box(slab,i%2?mark:rib,(i-4)/9,y,.09,1/9,.12,.03)
 bake(slab);slab.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true})
 const uniforms={heat:{value:0},time:{value:0}},glow=new T.Mesh(new T.PlaneGeometry(1,HEIGHT),new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 st;uniform float heat,time;${cloud}
   void main(){vec2 q=(st-vec2(.5,.52))*vec2(1.5,1.7);float n=puff(vec3(st*vec2(7.,5.),time*.12)),k=clamp(heat*1.05-dot(q,q)*1.7+(n-.5)*1.9,0.,1.)*smoothstep(0.,.25,heat);
    vec3 c=mix(vec3(.16,.005,0.),vec3(.95,.13,.008),smoothstep(.1,.6,k));c=mix(c,vec3(1.7,.62,.12),smoothstep(.65,1.,k));gl_FragColor=vec4(c*k,1.);
    #include <colorspace_fragment>
   }`}));glow.position.set(0,HEIGHT/2,.12);slab.add(glow);g.visible=false
 return {g,slab,uniforms,at:0,want:0,block:null}
}

export function theatre(inside,{say,sound}){
 const rand=rng(90217),root=new T.Group(),smoke=plumeMap(rng(77)),char=scorchMap(rng(41)),director=new Director()
 const balls=Array.from({length:22},()=>fireball(root)),bolts=[0,1,2,3,4].map(()=>bolt(root)),sparks=embers(root,rand),loose=clutter(root,rand),beams=[0,1,2].map(()=>girder(root,rand)),crack=fracture(root,rng(613)),gate=blastDoor(root)
 const flames=[0,1,2,3,4].map(i=>{const g=group(root);return {g,heat:1,a:flame(g,0,-.06,0,1.5+rand(),1.7+rand(),rand()*5),b:flame(g,.45-rand()*.9,-.06,.3,1,1.2,rand()*5),glow:halo(g,0,.6,0,3.6,3.2,0xff7a22,0)}})
 const gas=Array.from({length:44},()=>{const o=new T.Sprite(new T.SpriteMaterial({map:smoke,depthWrite:false,transparent:true,opacity:0}));o.visible=false;root.add(o);return {o,t:9,life:1,v:V(),size:1,thick:1}})
 const husks=[0,1,2,3].map(i=>{const g=group(root),burn=mesh(g,new T.PlaneGeometry(1,1).rotateX(-PI/2),new T.MeshBasicMaterial({map:char,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}),0,.012,0),heap=wreckage(g,{r:.75,seed:1.3+i*1.7,front:.1});g.visible=false;return {g,burn,heap}}),flash=halo(root,0,0,0,9,9,0xffc890,0);flash.renderOrder=9;root.traverse(o=>{o.userData.whole=true})
 let where=null,id=-1,deck=0,spots=[],seen=0,lastEvent=0,arcing=null,burning=null,venting=null,wave=null,blaze={at:V(),level:0,hue:0xff8a3a},white=0,deaf=0,staged=false,harmed=false,quiet=99,clock=0,puffs=0,balled=0,husked=0,hole=null,after=null
 const free=(x,z)=>inside.canMove(x,z,deck),low=()=>where.low,high=()=>where.high
 const viewer=V()
 const ball=(at,size,life=1.15,v)=>{
   // Never so large that the captain stands inside it.
   life*=2.1;size=Math.min(size,Math.max(.4,at.distanceTo(viewer)*.34))
   const b=balls[balled=(balled+1)%balls.length];b.t=0;b.life=life;b.size=size;b.o.position.copy(at);b.v.copy(v||V(0,.5,0));b.uniforms.seed.value=rand()*40;b.o.rotation.y=rand()*tau;return b}
 const breath=(at,v,size,life,thick,color=0xdfe6ec)=>{const g=gas[puffs=(puffs+1)%gas.length];g.t=0;g.life=life;g.size=size;g.thick=thick;g.v.copy(v);g.o.position.copy(at);g.tone=color;g.o.material.rotation=rand()*tau}
 // Where things blow up: stations and fittings in front of the captain, or failing those the walls.
 function scout(p){
   const c=Math.cos(p.look),a=Math.sin(p.look),ahead=(x,z)=>-(x-p.x)*a-(z-p.z)*c,[x0,,z0]=low(),[x1,,z1]=high()
   // Middle distance and near the middle of the view is best.
   const rate=o=>Math.abs(o.d-5.5)*.5-3.4*o.f/o.d
   const near=inside.blockers.filter(([d,x,z,w,h])=>d===deck&&w<2.4&&h<2.4&&w*h>.35&&x>x0&&x<x1&&z>z0&&z<z1).map(([,x,z])=>({x,z,y:1.15,d:Math.hypot(x-p.x,z-p.z),f:ahead(x,z)})).filter(o=>o.d>3.7&&o.d<13&&o.f>o.d*.45).sort((a,b)=>rate(a)-rate(b))
   const out=[];for(const o of near)if(out.length<4&&out.every(q=>Math.hypot(q.x-o.x,q.z-o.z)>2.2))out.push(o)
   for(let i=0;out.length<4&&i<40;i++){const d=4+i%4*2.2+rand(),s=i%2?1:-1,x=clamp(p.x-a*d+c*s*(2+rand()*3),x0+.35,x1-.35),z=clamp(p.z-c*d-a*s*(2+rand()*3),z0+.35,z1-.35);if(Math.hypot(x-p.x,z-p.z)>2.8)out.push({x,z,y:.9+rand()*1.6})}
   return out.map(o=>V(o.x,o.y,o.z))
 }
 function reset(){
   for(const b of beams)if(b.on){b.on=false;b.g.visible=false;if(b.block){inside.blockers.splice(inside.blockers.indexOf(b.block),1);b.block=null}}
   lift();gate.at=gate.want=0;gate.g.visible=false;for(const h of husks)h.g.visible=false;bolts.forEach(b=>b.show(0));for(const b of balls)b.o.visible=!(b.t=9);
   loose.clear();arcing=burning=venting=wave=hole=after=null;crack.o.visible=false;crack.life=0;for(const f of flames)f.g.visible=false
 }
 const lift=()=>{if(gate.block){inside.blockers.splice(inside.blockers.indexOf(gate.block),1);gate.block=null}}
 function settle(p){id=room(p.x,p.z,p.deck);deck=p.deck;const v=volume(id);where=v&&{low:v.low,high:[v.high[0],v.high[1],v.high[2]]};if(!where)return false;inside.levels[deck].add(root);root.position.y=0;spots=scout(p);return true}
 function begin(name,s,p,real){
   if(!settle(p))return false
   reset();staged=!real;harmed=real;quiet=0;director.start(name);seen++;return true
 }
 // What is left where something blew up: a burn on the deck and torn plate lying in it.
 const husk=(at,scale)=>{const h=husks[husked=(husked+1)%husks.length];h.g.visible=true;h.g.position.set(at.x,0,at.z);h.g.rotation.y=Math.atan2(viewer.x-at.x,viewer.z-at.z);h.burn.scale.setScalar(1.6+scale*1.5);h.heap.position.z=-.6}
 const anchor=i=>spots[i%spots.length]
 function burst(at,scale,s){
   ball(at,1.5*scale,1.25);ball(at.clone().add(V(rand()-.5,.5,rand()-.5)),1.1*scale,1);ball(at.clone().add(V(rand()-.5,.2,rand()-.5)),.8*scale,.8)
   sparks.throw(at,Math.round(110*scale),7*scale);for(let i=0;i<14*scale;i++)loose.put(i%5===0?4:3,at,V((rand()-.5)*9,2+rand()*5,(rand()-.5)*9),18)
   for(let i=0;i<5;i++)breath(at.clone().add(V(rand()-.5,.4,rand()-.5)),V((rand()-.5)*.8,.9+rand()*.7,(rand()-.5)*.8),2.2*scale,4+rand()*3,.55,0x15151a)
   for(let i=0;i<4;i++)breath(at.clone().add(V((rand()-.5)*1.4,.9+rand(),(rand()-.5)*1.4)),V((rand()-.5)*.5,.5,(rand()-.5)*.5),3*scale,7+rand()*3,.75,0x0c0c0f)
   husk(at,scale);blaze.at.copy(at);blaze.level=1.6*scale;blaze.hue=0xffa050;flash.position.copy(at);flash.material.opacity=.7;s.kick=Math.max(s.kick,.6);sound('blast',.55+.4*scale)
 }
 const cues={
  sound(s,p,name,gain){sound(name,gain)},say(s,p,line){say(line,3)},dim(){},dark(){},shake(){},slow(){},float(){loose.wake()},shut(s,p){
    // Across the passage, between the captain and whatever is coming.
    const wx=high()[0]-low()[0],wz=high()[2]-low()[2],z=wz>=wx,dir=wave?.dir||(z?Math.sign(Math.cos(p.look)):Math.sign(Math.sin(p.look)))||1
    if(Math.min(wx,wz)>7)return
    gate.g.position.set(z?(low()[0]+high()[0])/2:p.x-dir*2.5,0,z?p.z-dir*2.5:(low()[2]+high()[2])/2);gate.g.rotation.y=z?(dir>0?0:PI):dir*PI/2;gate.g.scale.x=z?wx:wz;gate.want=1;gate.uniforms.heat.value=0
    const g=gate.g.position;gate.block=[deck,g.x,g.z,z?wx/2:.5,z?.5:wz/2];inside.blockers.push(gate.block)
    for(let i=0;i<16;i++)loose.put(3,V(g.x+(z?(rand()-.5)*wx:0),.1,g.z+(z?0:(rand()-.5)*wz)),V((rand()-.5)*4,1+rand()*2,(rand()-.5)*4),12)},pulse(){},
  arcs(s,p,seconds,from){arcing={t:0,life:seconds,core:from==='core',next:0};sound('rupture',.8)},
  burst(s,p,i,scale){burst(anchor(i),scale,s)},
  throw(s,p,i,n){inside.people.hurl(deck,id,anchor(i),n,free)},
  knock(s,p){if(p.walk&&!p.seat&&!p.lift&&!p.out)p.fall={t:0,side:rand()<.5?-1:1};deaf=1},
  tiles(s,p,n){for(let i=0;i<n;i++){const a=i/n*tau+rand(),d=1.8+rand()*4.6;loose.put(2,V(clamp(p.x+Math.cos(a)*d,low()[0]+.5,high()[0]-.5),HEIGHT-.2-rand()*.3,clamp(p.z+Math.sin(a)*d,low()[2]+.5,high()[2]-.5)),V((rand()-.5)*1.4,-1-rand()*2,(rand()-.5)*1.4),5)}cues.grit(s,p);sound('crash',.4)},
  grit(s,p){for(let i=0;i<26;i++)loose.put(3,V(clamp(p.x+(rand()-.5)*10,low()[0]+.3,high()[0]-.3),HEIGHT-.1,clamp(p.z+(rand()-.5)*10,low()[2]+.3,high()[2]-.3)),V(0,-rand(),0),6);for(let i=0;i<6;i++)breath(V(p.x+(rand()-.5)*8,HEIGHT-.5,p.z+(rand()-.5)*8),V(0,-.5,0),2.4,3.4,.3,0x6d6a66)},
  fires(s,p,seconds){burning={t:0,life:seconds};flames.forEach((f,i)=>{const at=anchor(i),q=i<4?at:at.clone().add(V(1.4,0,1));f.g.position.set(q.x+(rand()-.5),0,q.z+(rand()-.5))})},
  vent(s,p,seconds,kind){venting={t:0,life:seconds,steam:kind==='steam',next:0}},
  beam(s,p,i){
    const b=beams[i],c=Math.cos(p.look),a=Math.sin(p.look),side=i%2?1:-1,d=[4.4,7,3.2][i],hx=clamp(p.x-a*d+c*side*3.1,low()[0]+.4,high()[0]-.4),hz=clamp(p.z-c*d-a*side*3.1,low()[2]+.4,high()[2]-.4)
    // Falls across the way ahead, a little away from the captain.
    const tx=p.x-a*(d+1)-c*side*2,tz=p.z-c*(d+1)+a*side*2,yaw=Math.atan2(-(tz-hz),tx-hx);Object.assign(b,{on:true,a:-.02,w:-.3,done:false,yaw});b.g.position.set(hx,HEIGHT-.12,hz);b.g.rotation.set(0,yaw,0);b.arm.rotation.z=0;b.g.visible=true;sparks.throw(V(hx,HEIGHT-.2,hz),50,4);sound('groan',.7)},
  front(s,p,seconds){
    // Runs along the longer side of the room from the far end, and stops short of the captain.
    const wx=high()[0]-low()[0],wz=high()[2]-low()[2],z=wz>=wx,a=z?p.z:p.x,k=z?2:0,from=a-low()[k]>high()[k]-a?low()[k]+.6:high()[k]-.6,dir=Math.sign(a-from);wave={t:0,life:seconds,z,from,to:a-dir*3,dir,next:0,wide:Math.min(5.2,z?wx:wz),mid:z?p.x:p.z}},
  loose(s,p,n){for(let i=0;i<n;i++){const q=i<n*.6?anchor(i):V(p.x+(rand()-.5)*8,0,p.z+(rand()-.5)*8),k=[0,1,6,5,7,0,1,4,3,7][i%10];loose.put(k,V(clamp(q.x+(rand()-.5)*1.6,low()[0]+.3,high()[0]-.3),.75+rand()*.5,clamp(q.z+(rand()-.5)*1.6,low()[2]+.3,high()[2]-.3)),V((rand()-.5)*.5,.3+rand()*.5,(rand()-.5)*.5),1.6)}},
  crack(s,p,seconds){const at=wallOf(p);if(!at)return;crack.o.position.set(at.x+Math.sin(at.yaw)*.16,at.y,at.z+Math.cos(at.yaw)*.16);crack.o.rotation.y=at.yaw;crack.o.scale.x=rand()<.5?-1:1;crack.t=0;crack.life=seconds;after=at},
  tear(s,p){
    const at=after||wallOf(p);crack.life=0;crack.o.visible=false;if(!at)return
    const section=Object.keys(openings).find(k=>openings[k].includes(at));let spot=spotOn(section,.5,.5)
    for(let i=0;i<40;i++){const q=spotOn(section,(i*.618)%1,(i*.382)%1);if(opening({section,p:q.p})===at){spot=q;break}}
    s.wreck(spot.p,spot.n,96,'Catastrophic');s.frame.chains.length=0;blast(at)},
  core(s,p){
    const c=id===6?V(0,2.2,19.58):anchor(0);burst(c,2.2,s);for(let i=0;i<7;i++){const a=i/7*tau;ball(c.clone().add(V(Math.cos(a)*2,rand()*1.5-.5,Math.sin(a)*2)),1.7,1.3,V(Math.cos(a)*5,.6,Math.sin(a)*5))}white=.9
    if(staged){s.hp.drive=Math.min(s.hp.drive,34);s.scars.drive=s.t;if(s.frame.rule.core){s.frame.hp.engineering=0;s.frame.emit('critical',null,{section:'engineering'})}}},
  white(){white=1}
 }
 const wallOf=p=>Object.values(openings).flat().filter(o=>o.deck===deck&&o.room===id).sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z))[0]
 function blast(at){hole={at,t:0};const q=V(at.x+Math.sin(at.yaw)*.8,at.y,at.z+Math.cos(at.yaw)*.8);sparks.throw(q,120,6);loose.wake();for(let i=0;i<18;i++)loose.put(i%3?3:2,q,V(Math.sin(at.yaw)*(2+rand()*5)+(rand()-.5)*4,rand()*4,Math.cos(at.yaw)*(2+rand()*5)+(rand()-.5)*4),14);blaze.at.copy(q);blaze.level=1.3;blaze.hue=0xbfd8ff}
 // The first blow of a staged disaster is the one that hurts people. Real hits have done so already.
 function harm(s){
   if(harmed)return;harmed=true;const force=sequences[director.name].harm,section=sectionOf(deck,id)||'bridge';if(!force)return
   s.frame.hurt(section,force);s.frame.hp[section]=Math.max(section==='engineering'?1:8,s.frame.hp[section]-force*.55)
 }
 // Blows near the captain, and the loss of the ship, bring on a disaster of their own.
 function listen(s,p){
   for(const e of s.frame.events)if(e.id>lastEvent){
     lastEvent=e.id;if(director.active||p.out||p.ground||p.lift||p.trip||p.stand||s.perish||p.menu&&!p.live)continue
     const here=room(p.x,p.z,p.deck),mine=sectionOf(p.deck,here)
     if(e.kind==='breach'&&p.walk&&e.wound?.r>1&&opening(e.wound)?.room===here&&p.deck===opening(e.wound).deck){if(quiet<7)continue;settle(p);reset();cues.loose(s,p,20);blast(opening(e.wound));director.trauma=Math.min(1.5,director.trauma+.9);if(e.wound.r>1.5)cues.knock(s,p);sound('blast',.8);quiet=Math.min(quiet,6);continue}
     if(e.section!==mine||!['breach','critical','failing'].includes(e.kind)||quiet<17)continue
     const chance=s.frame.rule.chain?s.frame.rule.core||e.wound?.r>2?1:.55:.12;if(e.kind==='breach'&&rand()>chance)continue
     const name=!p.walk?'overload':fitting({kind:e.kind,reactor:here===6,bridge:here===0,passage:(volume(here)?.high[0]-volume(here)?.low[0])<6.5,wrecked:s.frame.hp[mine]<14},rand());if(name)begin(name,s,p,true)
   }
 }
 return {director,sequences,
  start(name,s,p){return begin(name,s,p,false)},
  stop(){director.stop();reset()},
  get white(){return white},root,
  // Whether a disaster suits the room the captain is standing in.
  suits(name,p){const r=room(p.x,p.z,p.deck),v=volume(r);if(!p.walk||p.out||p.ground||p.lift||!v)return false
   return name==='overload'?r===0:name==='surge'?r===6:name==='firestorm'?Math.min(v.high[0]-v.low[0],v.high[2]-v.low[2])<6.5&&r!==9:name==='rupture'?Object.values(openings).flat().some(o=>o.deck===p.deck&&o.room===r):r!==9&&r!==12},
  update(s,p,dt){
   viewer.set(p.x,1.6,p.z);const indoors=!p.out&&!p.ground;if(s.frame.t<clock){director.stop();reset()}clock=s.frame.t;listen(s,p);quiet+=dt;deaf=Math.max(0,deaf-dt*.3);p.deaf=deaf;if(!s.perish)p.doomed=false
   if(!indoors||where&&p.deck!==deck){if(director.active||root.visible){director.stop();reset();root.visible=false}p.pace=1;p.dark=p.trembling=p.loft=p.pulse=0;p.fall=null;inside.people.drift(deck,1,dt,s.t,free);inside.sealed=false;white=Math.max(0,white-dt);return}
   if(s.perish&&!p.doomed&&p.walk&&!p.lift){p.doomed=true;begin('doom',s,p,true)}
   director.update(dt,(verb,...args)=>{if(['burst','beam','front','core','tear'].includes(verb)||verb==='float'&&director.name==='weightless')harm(s);cues[verb](s,p,...args)})
   const g=director.gravity,t=s.t;p.pace=p.calm||!p.walk?1:director.pace;p.dark=director.darkness;p.trembling=director.trauma*(p.calm?.25:1);p.loft=1-g;p.pulse=director.level('pulse',1,.2)*clamp(director.t/8,0,1);inside.sealed=director.shut
   if(p.pulse>.02){blaze.at.set(0,2.3,19.58);blaze.level=Math.max(blaze.level,p.pulse*(.5+.45*Math.sin(t*(4+6*p.pulse))));blaze.hue=0x8fe9ff}
   white=Math.max(0,white-dt*1.7/p.pace);blaze.level=Math.max(0,blaze.level-dt*(blaze.level>.6?2.1:.9));flash.material.opacity=Math.max(0,flash.material.opacity-dt*3.4);flash.visible=flash.material.opacity>.01
   if(!where){root.visible=false;return}root.visible=true
   for(const b of balls){b.t+=dt;const k=b.t/b.life;b.o.visible=k<1;if(k>=1)continue;b.uniforms.age.value=k;b.o.scale.setScalar(b.size*(.3+1.2*(1-(1-Math.min(1,k*2.4))**3)+.35*k));b.o.position.addScaledVector(b.v,dt);b.v.multiplyScalar(Math.exp(-dt*1.2));b.v.y+=dt*.35}
   for(const o of gas){o.t+=dt;const k=o.t/o.life;o.o.visible=k<1;if(k>=1)continue;o.o.position.addScaledVector(o.v,dt);o.v.multiplyScalar(Math.exp(-dt*.7));o.o.scale.setScalar(o.size*(.5+1.3*k));o.o.material.color.set(o.tone).multiplyScalar(1-.86*p.dark+.3*Math.min(1,blaze.level));o.o.material.opacity=o.thick*smooth(k*7)*(1-k)**1.3}
   if(arcing){arcing.t+=dt;const on=arcing.t<arcing.life;if((arcing.next-=dt)<0){arcing.next=.045+rand()*.05
      bolts.forEach((b,i)=>{const live=on&&rand()<(arcing.core?.8:.62);b.show(live?.55+rand()*.6:0);if(!live)return
        let a,c;if(arcing.core){const f=rand()*tau,h=1+rand()*2.6;a=V(Math.sin(f)*1.9,h,19.58+Math.cos(f)*1.9);const q=id===6?a:anchor(0);a=id===6?a:q.clone();c=V(clamp(a.x+Math.sin(f)*(4+rand()*6),low()[0]+.2,high()[0]-.2),rand()*4.2,clamp(a.z+Math.cos(f)*(4+rand()*6),low()[2]+.2,high()[2]-.2))}
        else{a=anchor(i).clone().add(V((rand()-.5)*.8,rand()*.4,(rand()-.5)*.8));c=i%2?anchor(i+1).clone().add(V((rand()-.5)*.8,rand()*.5,(rand()-.5)*.8)):V(a.x+(rand()-.5)*3,HEIGHT-.1,a.z+(rand()-.5)*3)}
        b.strike(a,c,rand);if(rand()<.5)sparks.throw(c,6,3);if(!i){blaze.at.copy(a);blaze.hue=0x8fbcff}blaze.level=Math.max(blaze.level,.55)})}
      if(!on){arcing=null;bolts.forEach(b=>b.show(0))}}
   if(wave){wave.t+=dt;const k=wave.t/wave.life,reach=smooth(Math.min(1,k*1.25)),at=wave.from+(wave.to-wave.from)*reach;if(k<1&&(wave.next-=dt)<0){wave.next=.075
      for(let i=0;i<2;i++){const across=wave.mid+(rand()-.5)*wave.wide*.8,y=.5+rand()*3.4,q=V(wave.z?across:at,y,wave.z?at:across),v=V(wave.z?0:wave.dir*5*(1-k),1.2,wave.z?wave.dir*5*(1-k):0);ball(q,1.25+rand()*.8,.95,v);if(i)sparks.throw(q,12,4,v)}
      // It takes anyone it reaches off their feet.
      inside.people.engulf(deck,id,wave.z?'z':'x',at,wave.dir,free)
      blaze.at.set(wave.z?wave.mid:at,1.8,wave.z?at:wave.mid);blaze.level=1.5;blaze.hue=0xff8a3a}if(k>=1)wave=null}
   for(const b of beams)if(b.on){
     if(!b.done){const end=-Math.asin((HEIGHT-.3)/b.L);b.w-=1.5*9.8*Math.max(.12,g)/b.L*Math.cos(b.a)*dt;b.a+=b.w*dt
       if(b.a<=end){b.a=end;const hit=-b.w;b.w=hit>1?hit*.24:0;const f=V(b.g.position.x+Math.cos(b.yaw)*b.L*Math.cos(end),.1,b.g.position.z-Math.sin(b.yaw)*b.L*Math.cos(end))
         if(hit>1.4){sparks.throw(f,90,5);director.trauma=Math.min(1.5,director.trauma+.75);sound('crash',1);for(let i=0;i<7;i++)breath(f.clone(),V((rand()-.5)*3,.5+rand(),(rand()-.5)*3),2.2,2.8,.5,0x6d6a66);for(let i=0;i<10;i++)loose.put(3,f,V((rand()-.5)*6,1+rand()*3,(rand()-.5)*6),14)}
         if(!b.block&&Math.hypot(f.x-p.x,f.z-p.z)>1){b.block=[deck,f.x,f.z,.62,.62];inside.blockers.push(b.block)}
         if(!b.w)b.done=true}}
     b.arm.rotation.z=b.a;b.skirt.rotation.z=-b.a-s.heel.z*.7+.05*Math.sin(t*1.7)}
   if(gate.want||gate.at){
     if(gate.want&&director.active&&!director.shut&&director.t>director.held.shut?.to-.8){gate.want=0;lift()}
     const was=gate.at;gate.at=clamp(gate.at+(gate.want?dt*4.6:-dt*.5),0,1);gate.g.visible=gate.at>0;gate.slab.position.y=(1-(gate.want?gate.at**2:smooth(gate.at)))*HEIGHT
     if(was<1&&gate.at===1)director.trauma=Math.min(1.5,director.trauma+.5)
     const h=gate.uniforms.heat;h.value=clamp(h.value+(wave||gate.want&&burning?.t<1.5?dt*1.1:-dt*.085),0,1);gate.uniforms.time.value=t;if(h.value>.25&&blaze.level<h.value*.6){blaze.at.copy(gate.g.position).setY(1.9);blaze.level=h.value*.6;blaze.hue=0xff7a3a}}
   if(burning){burning.t+=dt;const k=smooth(burning.t/1.2)*smooth((burning.life-burning.t)/5)*(venting&&!venting.steam?.35:1);flames.forEach((f,i)=>{
     // A fire dies down where someone is lying or standing beside it.
     f.heat+=((inside.people.beside(deck,f.g.position,1.5)?0:1)-f.heat)*Math.min(1,dt*2);const on=k*f.heat*(1-i*.08);f.g.visible=on>.03;for(const [u,m] of [[f.a.uniforms,1],[f.b.uniforms,.85]]){u.power.value=on*m;u.time.value=t}f.glow.material.opacity=on*.3*(.8+.2*Math.sin(t*17+i))})
     const near=flames[0].g.position;if(blaze.level<.5*k){blaze.at.set(near.x,.9,near.z);blaze.level=.5*k*(.85+.15*Math.sin(t*19));blaze.hue=0xff8a3a}
     if(rand()<dt*3*k){const f=flames[Math.floor(rand()*5)].g.position;breath(V(f.x,1.8,f.z),V((rand()-.5)*.3,.7,(rand()-.5)*.3),1.8,4,.4,0x111114)}
     if(burning.t>burning.life)burning=null}
   if(venting){venting.t+=dt;if((venting.next-=dt)<0&&venting.t<venting.life){venting.next=.05
     if(venting.steam){const q=anchor(puffs%4),d=V(p.x-q.x,.4,p.z-q.z).normalize();breath(V(q.x,.6+rand(),q.z),d.multiplyScalar(3+rand()*2),1.1,1.3,.5)}
     else{const s2=puffs%2?1:-1,q=V(clamp(p.x+(rand()-.5)*9,low()[0]+.4,high()[0]-.4),HEIGHT-.2,clamp(p.z-Math.cos(p.look)*4+(rand()-.5)*9,low()[2]+.4,high()[2]-.4));breath(q,V(s2*.5,-3.4,0),1.7,1.7,.55)}}
     if(venting.t>venting.life)venting=null}
   if(crack.life){crack.t+=dt;crack.o.visible=true;crack.uniforms.grow.value=smooth(crack.t/crack.life)**1.4;crack.uniforms.time.value=t}
   if(hole){hole.t+=dt;if(!s.frame.venting.some(w=>opening(w)===hole.at))hole=null}
   sparks.update(dt,g);loose.update(dt,{low:low(),high:high(),gravity:g,hole:hole?.at,t})
   inside.people.drift(deck,g,dt,t,free)
   if(blaze.level>.03&&blaze.level>(p.faultSound?.level||0))p.faultSound={...p.faultSound,level:blaze.level,hue:blaze.hue,at:[blaze.at.x,blaze.at.y-6*deck,blaze.at.z],pan:0,key:p.faultSound?.key}
  }}
}
