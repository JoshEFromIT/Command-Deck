// The weather close by: what falls or blows past the eye, and lightning. The rules are in
// climate.js; here they are only drawn. One mesh holds everything that falls: a box of drops that
// wraps round the eye, so there are always enough of them and none is ever made or thrown away.
import {T} from './art.js'
import {heavens,level,falls,deck} from './air.js'
import {lit} from './climate.js'
const {random,floor,max,min,hypot,cos,sin,PI}=Math
// One row for each thing that comes down: how fast, how wide, how much of its path the eye sees
// at once (in seconds), how far it sways, how solid it is, how much light it gives off, and its colour.
const stuffs={
 rain:{fall:25,carry:2.6,wide:.0075,trail:.034,sway:0,solid:.42,glow:0,tone:[.86,.93,1]},
 snow:{fall:2.2,carry:3.2,wide:.019,trail:.02,sway:.5,solid:.8,glow:0,tone:[1.1,1.13,1.17]},
 ash:{fall:.9,carry:2,wide:.021,trail:.012,sway:.8,solid:.85,glow:.07,ember:[2.6,.62,.09],tone:[.17,.16,.155]},
 sand:{fall:.8,carry:5,wide:.0055,trail:.022,sway:.2,solid:.5,glow:0,tone:[.8,.6,.4]},
 motes:{fall:-.3,carry:1.1,wide:.013,trail:.01,sway:1.1,solid:.7,glow:1,ember:[.9,.62,2.4],tone:[.5,.45,.7]}
}
const dropShader=`attribute vec4 seed;uniform vec3 eyeAt,gone,pace,box,ahead;uniform vec4 shape;uniform float clock,share,near;varying vec2 at;varying float a,hot;
void main(){
  float own=.75+.5*seed.w;vec3 away=vec3(sin(clock*1.3+seed.w*40.),.4*sin(clock*.9+seed.w*91.),cos(clock*1.1+seed.w*57.))*shape.z;
  vec3 p=mod(seed.xyz*box+gone*own+away-eyeAt-ahead,box)-box*.5+ahead;mat3 turned=mat3(viewMatrix)*mat3(modelMatrix);
  vec3 v=turned*p,q=turned*(pace*own);vec2 d=normalize(q.xy+vec2(0.,1e-3));float l=length(p),size=max(shape.x*(.7+.6*fract(seed.w*31.)),-v.z*.00085),run=min(length(q.xy)*shape.y,box.y*.075);
  at=position.xy*2.;v.xy+=d*position.y*(run+size*2.)+vec2(d.y,-d.x)*position.x*size*2.;hot=step(1.-shape.w,fract(seed.w*77.))*(.6+.4*seed.w);
  vec3 edge=1.-smoothstep(vec3(.36),vec3(.5),abs(p-ahead)/box);a=step(fract(seed.w*17.3),share)*smoothstep(near,near*1.5+.6,-v.z)*edge.x*edge.y*edge.z*shape.x*1.3/size;
  gl_Position=a<.004?vec4(2.,2.,2.,1.):projectionMatrix*vec4(v,1.);
}`
const dropColour=`varying vec2 at;varying float a,hot;uniform vec4 tint;uniform vec3 ember;uniform float clock,flash;uniform vec3 hazeTint;uniform vec4 gloom;uniform float round0;
void main(){float k=mix((1.-at.y*at.y)*(1.-abs(at.x)),1.-smoothstep(.25,1.,length(at)),round0);
  vec3 light=pow(mix(hazeTint,gloom.rgb*1.12,gloom.a),vec3(2.2))*2.1+.02+flash*vec3(.5,.56,.75);
  gl_FragColor=vec4(mix(tint.rgb*light,ember*(.55+.45*sin(clock*7.+hot*40.)),step(.5,hot)),min(1.,a)*k*tint.a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`
function precipitation(parent,room){
 const g=new T.InstancedBufferGeometry(),seeds=Float32Array.from({length:room*4},random)
 g.setAttribute('position',new T.Float32BufferAttribute([-.5,-.5,0,.5,-.5,0,.5,.5,0,-.5,.5,0],3));g.setIndex([0,1,2,0,2,3]);g.setAttribute('seed',new T.InstancedBufferAttribute(seeds,4))
 const vec=()=>({value:new T.Vector3()}),u={...heavens,eyeAt:vec(),gone:vec(),pace:vec(),box:vec(),ahead:vec(),shape:{value:new T.Vector4()},tint:{value:new T.Vector4()},ember:vec(),clock:{value:0},share:{value:0},near:{value:0},round0:{value:0}}
 const o=new T.Mesh(g,new T.ShaderMaterial({uniforms:u,vertexShader:dropShader,fragmentShader:dropColour,transparent:true,depthWrite:false,fog:false}))
 o.frustumCulled=false;o.castShadow=o.receiveShadow=false;o.renderOrder=7;o.userData.keep=true;o.visible=false;parent.add(o)
 const was=new T.Vector3(),speed=new T.Vector3(),fall=new T.Vector3();let fresh=true
 return {mesh:o,
   // `amount` from 0 to 1. `eye` and `look` are in the frame of the land.
   update(dt,{stuff,amount,wind,eye,look,clock,indoors,lean}){
     o.visible=amount>.01;if(!o.visible){fresh=true;return}
     const k=stuffs[stuff],scale=indoors?2.6:1;g.instanceCount=lean?floor(room*.4):room
     fall.set(wind[0]*k.carry,-k.fall,wind[1]*k.carry)
     // How fast the eye itself goes through it. A cut from one camera to another is not a movement.
     if(dt>0){const v=was.subVectors(eye,was).divideScalar(dt);if(fresh||v.length()>140)speed.set(0,0,0);else speed.lerp(v,1-Math.exp(-dt*9))}was.copy(eye);fresh=false
     u.gone.value.addScaledVector(fall,dt);u.pace.value.subVectors(fall,speed);u.eyeAt.value.copy(eye);u.box.value.set(18,14,18).multiplyScalar(scale);u.ahead.value.copy(look).multiplyScalar(7.4*scale)
     u.shape.value.set(k.wide*scale,k.trail,k.sway,k.glow);u.tint.value.set(...k.tone,k.solid);if(k.ember)u.ember.value.set(...k.ember);u.round0.value=stuff==='rain'||stuff==='sand'?0:1;u.clock.value=clock;u.share.value=amount;u.near.value=indoors?9:1.9
   }}
}

// ---- Lightning. The path is broken in half again and again, each time a little aside, and sheds
// branches on the way down. It is a set of ribbons that turn to face the eye: a thin core and a wide glow.
const boltShader=`attribute vec3 to;attribute vec4 side;uniform float thin;varying vec2 at;varying float a,core;
${falls}
void main(){
  vec4 p=modelMatrix*vec4(position,1.),q=modelMatrix*vec4(to,1.);p.xyz=falls(p.xyz);q.xyz=falls(q.xyz);vec3 v=(viewMatrix*p).xyz,w=(viewMatrix*q).xyz,d=normalize(w-v),n=normalize(cross(d,v));
  core=step(.5,side.w);float size=max(mix(4.6,.17,core)*side.z,-v.z*mix(.006,.0011,core));at=vec2(side.x,side.y);
  float y=mix(position.y,to.y,side.y);a=side.z*(1.-smoothstep(${(deck.base-14).toFixed(1)},${(deck.base+46).toFixed(1)},y))*exp(-length(v)*thin);
  gl_Position=projectionMatrix*vec4(mix(v,w,side.y)+n*side.x*size+d*(side.y*2.-1.)*size*.3,1.);
}`
const boltColour=`varying vec2 at;varying float a,core;uniform float power;
void main(){float x=1.-abs(at.x);gl_FragColor=vec4(mix(vec3(.16,.24,.62)*x*x*x*.55,vec3(4.4,4.8,6.)*smoothstep(0.,.6,x),core)*a*power,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`
export function path(from,to,rand){
 const out=[],jag=(a,b,wide,depth,size)=>{
   if(!depth){out.push([a,b,size]);return}
   const m=a.map((v,i)=>(v+b[i])/2+(rand()-.5)*wide*(i===1?.35:1));jag(a,m,wide*.52,depth-1,size);jag(m,b,wide*.52,depth-1,size)
   // Now and then a branch, which never reaches the ground.
   if(depth<5&&depth>1&&size>.35&&rand()<.42){const q=rand()*2*PI,l=wide*(.7+rand());jag(m,[m[0]+cos(q)*l,max(to[1]+2,m[1]-wide*(.8+rand())),m[2]+sin(q)*l],wide*.4,2,size*.42)}
 }
 jag(from,to,hypot(from[0]-to[0],from[1]-to[1],from[2]-to[2])*.26,5,1);return out
}
const seeded=n=>()=>(n=(n*16807+11)%2147483647)/2147483647
function lightning(parent,count=4){
 const most=170,u={upright:level.upright,pivot:level.pivot}
 const bolts=Array.from({length:count},()=>{
   const g=new T.BufferGeometry(),n=most*8,of={position:3,to:3,side:4},index=[];for(let i=0;i<most*2;i++){const k=i*4;index.push(k,k+1,k+2,k+1,k+3,k+2)}
   for(const [k,size] of Object.entries(of))g.setAttribute(k,new T.BufferAttribute(new Float32Array(n*size),size).setUsage(T.DynamicDrawUsage));g.setIndex(index)
   const o=new T.Mesh(g,new T.ShaderMaterial({uniforms:{...u,power:{value:0},thin:{value:.0006}},vertexShader:boltShader,fragmentShader:boltColour,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,forceSinglePass:true}))
   o.frustumCulled=false;o.castShadow=o.receiveShadow=false;o.renderOrder=6.5;o.userData.keep=true;o.visible=false;parent.add(o);return {o,of:null}
 })
 const draw=(b,q)=>{
   const rand=seeded(floor(q.seed)+7),[x,y,z]=q.at,away=60+rand()*90,turn=rand()*2*PI,parts=path([x+cos(turn)*away,deck.base+58,z+sin(turn)*away],[x,y,z],rand).slice(0,most),{position,to,side}=b.o.geometry.attributes;let k=0
   for(const layer of [0,1])for(const [p,e,size] of parts)for(const [s,t] of [[-1,0],[1,0],[-1,1],[1,1]]){position.setXYZ(k,...p);to.setXYZ(k,...e);side.setXYZW(k++,s,t,size,layer)}
   b.o.geometry.setDrawRange(0,parts.length*12);for(const a of [position,to,side])a.needsUpdate=true;b.of=q.seed
 }
 return {bolts,update(strokes,haze,gentle){
   for(const b of bolts)if(b.of!==null&&!strokes.some(q=>q.seed===b.of)){b.of=null;b.o.visible=false}
   for(const q of strokes){
     if(q.what==='cloud')continue
     const b=bolts.find(b=>b.of===q.seed)||bolts.find(b=>b.of===null);if(!b)continue;if(b.of!==q.seed)draw(b,q)
     const k=lit(q)*q.power;b.o.visible=k>.01;b.o.material.uniforms.power.value=k*(gentle?.6:1);b.o.material.uniforms.thin.value=.0007*min(4,haze)
   }}}
}
export function tempest(parent,room=2600){
 const falling=precipitation(parent,room),strokes=lightning(parent)
 return {falling:falling.mesh,near:[falling.mesh,...strokes.bolts.map(b=>b.o)],
   shown(){return this.near.filter(o=>o.visible)},
   update(dt,c,frame){falling.update(dt,frame);strokes.update(frame.above?[]:c.strokes,c.now.haze,frame.gentle)}}
}

// ---- Rain on a window. Small drops sit where they fell until they dry; larger ones gather, run
// down and leave beads behind them. A drop turns the view upside down, so each is bright below.
export function wetGlass(geometry,w,h){
 const u={...heavens,size:{value:new T.Vector2(w,h)},clock:{value:0},amount:{value:0},rush:{value:0}}
 const o=new T.Mesh(geometry,new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,vertexShader:'varying vec2 at;void main(){at=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`varying vec2 at;uniform vec2 size;uniform float clock,amount,rush,flash;uniform vec3 hazeTint;uniform vec4 gloom;
    float h1(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
    float water(vec2 p){float w=0.;
      for(int k=0;k<2;k++){vec2 q=p*(k==0?7.:12.)+float(k)*5.3,i=floor(q),f=fract(q)-.5;float s=h1(i+float(k)*31.),t=clock*(.11+.12*s)+s*9.,n=floor(t);vec2 o=(vec2(h1(i+n+3.),h1(i+n+9.))-.5)*.6;
        w=max(w,(1.-smoothstep(.04,.13+.17*s,length(f-o)))*(1.-fract(t))*step(h1(i+n+21.),amount*.62));}
      vec2 q=p*vec2(3.1,.62);float c=floor(q.x),s=h1(vec2(c,1.));q.y+=clock*(.22+.4*s)*(1.+rush)+s*19.;vec2 i=vec2(c,floor(q.y)),f=vec2(fract(q.x)-.5,fract(q.y));
      float x=(h1(i)-.5)*.55+.07*sin(q.y*11.+s*20.),up=f.y-.12,d=length(vec2(f.x-x,up*5.)),on=step(h1(i+7.),amount*.8);
      w=max(w,on*(1.-smoothstep(.05,.2,d)));w=max(w,on*step(0.,up)*(1.-smoothstep(.02,.075,abs(f.x-x)))*(1.-up)*(.35+.65*step(.45,h1(vec2(c,floor(p.y*17.))))));return w;}
    void main(){vec2 p=at*size;float w=water(p);if(w<.02)discard;vec2 n=vec2(water(p+vec2(.012,0.))-w,water(p+vec2(0.,.012))-w);
      vec3 sky=pow(mix(hazeTint,gloom.rgb,gloom.a),vec3(2.2))+flash*.5;float low=clamp(.5+n.y*2.2,0.,1.),edge=clamp(length(n)*2.2,0.,1.);
      gl_FragColor=vec4(sky*(.22+1.9*low*low+1.2*pow(max(0.,n.y+n.x*.5)*2.,3.)),smoothstep(.02,.2,w)*(.16+.4*edge));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`}))
 o.userData.keep=true;o.visible=false;o.castShadow=o.receiveShadow=false
 return {mesh:o,update(dt,falls,speed){const a=u.amount;a.value+=(falls-a.value)*(1-Math.exp(-dt*(falls>a.value?1.2:.25)));o.visible=a.value>.01;u.clock.value+=dt;u.rush.value=min(3,speed/22)}}
}
