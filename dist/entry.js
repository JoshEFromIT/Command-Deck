// Entry into an atmosphere. Air piles up ahead of the ship, glows, and streams back over her.
// Everything here is laid along the wind, which is the way she is really moving, so a steep
// dive burns under the belly and a flat one round the bow.
import {T,V,PI,tau,group,mesh,rng} from './art.js'
import {wind} from './wounds.js'

const noise=`float e3(vec3 p){p=fract(p*vec3(.1031,.103,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float gas(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(mix(e3(i),e3(i+vec3(1,0,0)),f.x),mix(e3(i+vec3(0,1,0)),e3(i+vec3(1,1,0)),f.x),f.y),mix(mix(e3(i+vec3(0,0,1)),e3(i+vec3(1,0,1)),f.x),mix(e3(i+vec3(0,1,1)),e3(i+1.),f.x),f.y),f.z);}
// Thin air glows violet; as it is squeezed it goes through rose and orange to a pale yellow.
vec3 hot(float t){return mix(mix(mix(vec3(.2,.05,.42),vec3(.95,.16,.24),smoothstep(.04,.34,t)),vec3(1.7,.55,.12),smoothstep(.28,.7,t)),vec3(3.2,2.3,1.25),smoothstep(.66,1.25,t));}`
const glow={transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}
// Flame that also hides a little of what is behind it, so it reads against bright cloud.
const flame={...glow,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor}
const finishColor='\n#include <colorspace_fragment>\n'
// The shock front: a blunt cap ahead of the hull that opens into a long tail.
function cone(rows=46,around=96){
 const pos=[],st=[],index=[],cap=.3
 for(let j=0;j<=rows;j++){
   const s=(j/rows)**1.25,t=Math.min(1,s/cap)*PI/2,u=Math.max(0,(s-cap)/(1-cap)),r=Math.sin(t)*(1+.5*u**.7),z=-16.6+(1-Math.cos(t))*12+u**1.5*92
   for(let i=0;i<=around;i++){const a=i/around*tau;pos.push(Math.cos(a)*r*12.3,.7+Math.sin(a)*r*4.7,z);st.push(i/around,s)}
 }
 for(let j=0;j<rows;j++)for(let i=0;i<around;i++){const a=j*(around+1)+i;index.push(a,a+1,a+around+1,a+1,a+around+2,a+around+1)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(st,2));g.setIndex(index);g.computeVertexNormals();return g
}
const shell=(uniforms,layer)=>new T.ShaderMaterial({...flame,side:T.DoubleSide,uniforms:{...uniforms,layer:{value:layer}},
 vertexShader:`varying vec2 st;varying vec3 n,e;uniform float time,layer;${noise}void main(){st=uv;float a=uv.x*6.28318,s=uv.y;vec3 p=position;
  float w=gas(vec3(cos(a)*2.4,sin(a)*2.4,s*7.-time*5.+layer*9.))-.5;p.xy*=1.+layer*.1+w*(.05+.7*s*s);
  vec4 v=modelViewMatrix*vec4(p,1.);n=normalMatrix*normal;e=-v.xyz;gl_Position=projectionMatrix*v;}`,
 fragmentShader:`varying vec2 st;varying vec3 n,e;uniform float time,power,layer;${noise}void main(){
  float a=st.x*6.28318,s=clamp(st.y,0.,1.),run=s*9.-time*(5.+layer);vec3 q=vec3(cos(a),sin(a),0.);
  float broad=gas(q*3.+vec3(0.,0.,run*.7+layer*7.)),fine=gas(q*11.+vec3(5.,0.,run*1.5)),hair=gas(q*34.+vec3(0.,9.,run*1.1+layer*3.));
  float streak=broad*.45+fine*.33+hair*.22,face=abs(dot(normalize(n),normalize(e))),rim=pow(1.-face,1.7);
  // Brightest where the air is stopped dead, then in strands that thin out down the tail.
  float front=exp(-s*s*26.),flank=smoothstep(.03,.24,s)*pow(1.-s,1.7),strand=smoothstep(.44,.78,streak);
  float t=power*(front*(.27+.44*streak+.22*rim)+flank*(strand*.8+rim*.22));
  // The layer is thin: faint face on, bright where the sight line runs along it.
  float k=clamp(power*(front*(.05+.8*rim*rim+.22*strand)+flank*(strand*.55+rim*.26*streak)),0.,1.)*mix(.8,.45,layer*.5);
  gl_FragColor=vec4(hot(t)*(.5+.75*t)*k,k*.72);${finishColor}}`})
// Embers and burnt-off paint, each a short line drawn out along the wind.
function embers(parent,uniforms){
 const rand=rng(60601),N=300,seed=[],end=[]
 for(let i=0;i<N;i++){const k=[rand(),rand(),rand(),rand()];for(const e of [0,1]){seed.push(...k);end.push(e)}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(N*6),3));g.setAttribute('seed',new T.Float32BufferAttribute(seed,4));g.setAttribute('end',new T.Float32BufferAttribute(end,1))
 const o=new T.LineSegments(g,new T.ShaderMaterial({...glow,uniforms,
  vertexShader:`attribute vec4 seed;attribute float end;uniform float time,power;varying float k;varying float age;
  void main(){float beat=time*(1.1+1.5*seed.z)+seed.w*17.,t=fract(beat),turn=seed.x*6.28318+floor(beat)*2.4,r=sqrt(seed.y);age=t;
   float back=t*t*70.+t*34.;vec3 p=vec3(cos(turn)*r*11.*(1.+t*.8),sin(turn)*r*4.6*(1.+t*1.1),-13.+9.*r*r+back);p.z+=end*(1.5+t*9.)*(.5+seed.z);
   k=power*(1.-end*.92)*smoothstep(0.,.06,t)*(1.-t)*step(seed.z,power*1.2);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
  fragmentShader:`varying float k,age;void main(){gl_FragColor=vec4(mix(vec3(3.2,2.2,1.1),vec3(2.,.42,.08),smoothstep(0.,.5,age)),k);${finishColor}}`}))
 o.frustumCulled=false;parent.add(o);return o
}
// From inside, the same fire seen through any window: it breaks out below the bow and streams
// up and past on every side.
const seen=uniforms=>new T.ShaderMaterial({...flame,side:T.BackSide,uniforms,
 vertexShader:`varying vec3 at;void main(){at=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 at;uniform vec3 into;uniform float time,power;${noise}void main(){
  vec3 d=normalize(at),x=normalize(cross(into,vec3(0.,1.,.01))),y=cross(x,into);float c=dot(d,into),b=acos(clamp(c,-1.,1.));vec2 r=normalize(vec2(dot(d,x),dot(d,y))+1e-5);
  // Strands waver as they are torn off, so none of them runs quite straight.
  float run=b*3.2-time*3.4,sway=(gas(vec3(r*2.2,run*.8))-.5)*.5+(gas(vec3(r*6.,run*2.))-.5)*.16;vec3 q=vec3(r+vec2(-r.y,r.x)*sway*smoothstep(.1,1.,b),0.);
  float broad=gas(q*2.6+vec3(0.,0.,run*.6)),fine=gas(q*9.+vec3(4.,0.,run*1.3)),hair=gas(q*27.+vec3(0.,8.,run)),s=broad*.45+fine*.33+hair*.22;
  float near=exp(-b*b*1.5),far=smoothstep(.12,.7,b)*exp(-b*.75),strand=smoothstep(.44,.84,s),flick=.88+.12*sin(time*31.)*sin(time*17.3);
  float t=power*(near*(.26+.7*s)+far*strand*.75)*flick,k=clamp(power*(near*(.1+.6*s)+far*(strand*.55+.05)),0.,1.);
  gl_FragColor=vec4(hot(t)*(.4+.75*t)*k,k*.7);${finishColor}}`})
export function entryFX(scene,hull,lights){
 const uniforms={time:{value:0},power:{value:0},into:{value:V(0,0,-1)}},flow=group(hull),form=cone()
 for(let k=0;k<3;k++){const o=mesh(flow,form,shell(uniforms,k));o.renderOrder=3+k;o.castShadow=o.receiveShadow=false}
 embers(flow,uniforms)
 const visor=group(scene),fire=mesh(visor,new T.SphereGeometry(300,40,24),seen(uniforms));fire.frustumCulled=false;fire.castShadow=fire.receiveShadow=false
 const lamp=new T.PointLight(0xff8a48,0,60,1.4);lights.carry(hull,lamp)
 const way=V(),turn=new T.Quaternion(),bow=V(0,0,-1);let seared=0
 return {roots:[visor],update(s,p,dt,eye){
   const a=p.air,on=p.airborne&&a.plasma>.012,k=on?Math.min(1.35,a.plasma*.92):0,outside=p.out||p.ground
   // Bare plating glows with the heat it takes; behind the shield only a dull red gets through.
   seared+=((p.airborne?Math.min(1.5,a.heat*1.25):0)-seared)*(1-Math.exp(-dt*(a.heat>seared?.9:.35)));wind.seared.value=seared
   flow.visible=on&&outside;visor.visible=on&&!outside;lamp.intensity=on&&outside?k*150*(.86+.14*Math.sin(s.t*37)*Math.sin(s.t*23)):0
   if(!on&&seared<.004)return
   uniforms.time.value=s.t;uniforms.power.value=k
   way.set(0,a.vh,-Math.max(4,a.v)).normalize();wind.into.value.copy(way);uniforms.into.value.copy(way)
   turn.setFromUnitVectors(bow,way);flow.quaternion.copy(hull.quaternion).invert().multiply(turn)
   lamp.position.copy(way).applyQuaternion(hull.quaternion.clone().invert()).multiplyScalar(17);if(eye)visor.position.copy(eye)
 }}
}
