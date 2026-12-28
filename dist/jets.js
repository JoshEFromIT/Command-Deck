// The manoeuvring thrusters as they are seen: a flame at every nozzle that is working, a glow at
// its mouth, and vapour that leaves with the gas and is left behind as she moves. How hard each
// one burns comes from thrusters.js. Three draw calls for the whole ship; the graphics card
// ages the vapour, so only new puffs are sent to it.
import {T,group,screenColor} from './art.js'
import {nozzles} from './thrusters.js'
const seen={transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}
const puffs=360,rand=Math.random
export function jets(hull){
 const root=group(hull),n=nozzles.length,level=new T.InstancedBufferAttribute(new Float32Array(n),1).setUsage(T.DynamicDrawUsage)
 const time={value:0},tall={value:700}
 // ---- Flames: one open cone, drawn once per nozzle and stretched by how hard it burns.
 const cone=new T.CylinderGeometry(1,1,1,18,10,true).rotateX(-Math.PI/2).translate(0,0,.5),flame=new T.InstancedBufferGeometry()
 flame.index=cone.index;for(const k of ['position','uv'])flame.setAttribute(k,cone.attributes[k])
 const each=(size,of)=>new T.InstancedBufferAttribute(new Float32Array(nozzles.flatMap(of)),size)
 flame.setAttribute('at',each(3,o=>o.p));flame.setAttribute('way',each(3,o=>o.out));flame.setAttribute('form',each(2,o=>[o.size,o.kind==='lift'?1:0]));flame.setAttribute('level',level);flame.instanceCount=n
 const fire=new T.Mesh(flame,new T.ShaderMaterial({...seen,side:T.DoubleSide,uniforms:{time},
  vertexShader:`attribute vec3 at,way;attribute vec2 form;attribute float level;uniform float time;varying float along,soft,power,lift,turn;
  void main(){along=position.z;power=level;lift=form.y;turn=atan(position.y,position.x);
   vec3 u=normalize(cross(abs(way.y)>.9?vec3(1.,0.,0.):vec3(0.,1.,0.),way)),w=cross(way,u);
   float beat=1.+.05*sin(time*61.+at.x*7.+at.z*3.)+.035*sin(time*97.+at.z*5.),reach=form.x*level*mix(3.1,5.4,lift)*beat,wide=form.x*(.17+.3*along*mix(1.25,.8,lift))*(.55+.45*level);
   vec3 out3=u*position.x+w*position.y;vec4 p=modelViewMatrix*vec4(at+way*along*reach+out3*wide,1.);
   soft=abs(dot(normalize(normalMatrix*out3),normalize(-p.xyz)));gl_Position=level>.012?projectionMatrix*p:vec4(0.,0.,2.,1.);}`,
  fragmentShader:`varying float along,soft,power,lift,turn;uniform float time;
  void main(){float v=clamp(along,0.,1.),rings=.72+.42*lift*pow(max(0.,cos(v*21.-.6)),3.)*(1.-v),flow=.86+.14*sin(turn*5.+v*17.-time*47.);
   float body=pow(1.-v,mix(1.35,1.8,lift))*smoothstep(0.,.04,v)*pow(min(soft,1.),1.6)*rings*flow;
   vec3 c=mix(mix(vec3(.6,.78,.98),vec3(.24,.55,1.),lift),vec3(.96,.99,1.),pow(1.-v,5.));gl_FragColor=vec4(c*1.5,min(1.,body*(.35+.75*power)));${screenColor}}`}))
 fire.frustumCulled=false;fire.renderOrder=6;root.add(fire)
 // ---- Mouths.
 const spots=new T.BufferGeometry(),lit=new T.BufferAttribute(level.array,1).setUsage(T.DynamicDrawUsage)
 spots.setAttribute('position',new T.Float32BufferAttribute(nozzles.flatMap(o=>o.p.map((c,i)=>c+o.out[i]*.12)),3));spots.setAttribute('level',lit);spots.setAttribute('size',new T.Float32BufferAttribute(nozzles.map(o=>o.size),1))
 const glow=new T.Points(spots,new T.ShaderMaterial({...seen,uniforms:{tall},
  vertexShader:'attribute float level,size;uniform float tall;varying float k;void main(){k=min(1.,level);vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=k>.012?projectionMatrix*p:vec4(0.,0.,2.,1.);gl_PointSize=min(260.,size*(1.1+1.5*k)*projectionMatrix[1][1]*tall*.5/max(.5,-p.z));}',
  fragmentShader:`varying float k;void main(){float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;float c=exp(-r*r*5.)*1.1+pow(1.-r,3.)*.4;gl_FragColor=vec4(vec3(.55,.8,1.)*1.4,c*k*(1.-r));${screenColor}}`}))
 glow.frustumCulled=false;glow.renderOrder=6;root.add(glow)
 // ---- Vapour. A ring of puffs: the newest takes the place of the oldest.
 const cloud=new T.BufferGeometry(),from=new Float32Array(puffs*3),away=new Float32Array(puffs*3),life=new Float32Array(puffs*4).fill(-99)
 for(const [k,a,size] of [['position',from,3],['away',away,3],['life',life,4]])cloud.setAttribute(k,new T.BufferAttribute(a,size).setUsage(T.DynamicDrawUsage))
 const vapour=new T.Points(cloud,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{time,tall,tone:{value:new T.Color(.8,.88,.97)}},
  vertexShader:'attribute vec3 away;attribute vec4 life;uniform float time,tall;varying float k,q;void main(){float t=(time-life.x)/life.y;q=life.w;k=t<0.||t>1.?0.:life.z*(1.-t)*(1.-t)*smoothstep(0.,.05,t);float s=(time-life.x);vec3 at=position+away*(1.-exp(-s*2.1))/2.1;vec4 p=modelViewMatrix*vec4(at,1.);gl_Position=k>.002?projectionMatrix*p:vec4(0.,0.,2.,1.);gl_PointSize=min(300.,(.3+2.3*sqrt(max(0.,t)))*projectionMatrix[1][1]*tall*.5/max(.8,-p.z));}',
  fragmentShader:`varying float k,q;uniform vec3 tone;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);}
  void main(){vec2 c=gl_PointCoord-.5;float r=length(c)*2.,w=n(c*5.+q*40.)*.6+n(c*11.+q*90.)*.4,a=k*smoothstep(1.,.15,r+.55*(w-.5));if(a<.004)discard;gl_FragColor=vec4(tone,a);${screenColor}}`}))
 vapour.frustumCulled=false;vapour.renderOrder=5;root.add(vapour)
 let next=0,due=new Float32Array(n)
 function emit(o,strong,past,now){
   const i=next;next=(next+1)%puffs;const fast=o.size*(9+7*strong)
   for(let k=0;k<3;k++){from[i*3+k]=o.p[k]+o.out[k]*o.size*(.5+rand());away[i*3+k]=o.out[k]*fast*(.75+rand()*.5)+(rand()-.5)*2.6-past[k]}
   life.set([now,.5+rand()*.55,.34*strong,rand()],i*4)
 }
 // `past` is how the ship moves through what the gas is left in, in her own axes.
 return {root,update(q,s,p,past,height){
   time.value=s.t;tall.value=height;let working=0,fresh=false
   const dt=Math.min(.1,Math.max(0,s.t-(this.then??s.t)));this.then=s.t
   for(let i=0;i<n;i++){
     const v=level.array[i]=q.level[i];working=Math.max(working,v)
     // Lift jets are hot and clear; the small ones throw a white plume, thickest as they open.
     if(v>.1&&p.graphics!=='Performance'){due[i]+=dt*v*(nozzles[i].kind==='lift'?5:26);while(due[i]>1){due[i]--;emit(nozzles[i],Math.min(1,v)*(nozzles[i].kind==='lift'?.4:1),past,s.t);fresh=true}}
   }
   root.visible=working>.012||s.t-(this.last??-9)<1.2;if(working>.012)this.last=s.t
   if(!root.visible)return
   level.needsUpdate=lit.needsUpdate=true;if(fresh)for(const k of ['position','away','life'])cloud.attributes[k].needsUpdate=true
 }}
}
