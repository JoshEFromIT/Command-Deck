// Damage to the world outside, as it looks and sounds. ruin.js decides what falls and what burns;
// this draws it: it moves falling floors, throws smoke, dust and chunks, lays craters and heaps,
// and keeps a list of sounds that arrive when they would have travelled this far.
import {T,V,group,mesh,halo,lit,cyl,ink,silver} from './art.js'
import {plan,turn as heading,toTown,without,avenue} from './capital.js'
import {ruins,occupy,step,fires,harmOf,fallingOf,pose,craters,crater,blast} from './ruin.js'
import {matrixOf,lookOf} from './downtown.js'
import {view,marks,shared} from './masonry.js'
import {smoke} from './smoke.js'
import {chunks,rings,bowls,heaps,furrows,wakes} from './debris.js'
import {castoffs} from './castoff.js'
import {ground} from './world.js'
import {wooded} from './grove.js'
import {wildfires,kindle,spread,rim,blaze} from './wildfire.js'
import {falls,level} from './air.js'
import {hardpoints} from './hullform.js'
import {flow} from './traffic.js'
import {sea} from './aero.js'
const {sin,cos,PI,hypot,min,max,floor,ceil,abs,sqrt,exp}=Math,tau=PI*2
const roll=(a,b)=>a+(b-a)*Math.random(),mix=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k),plus=(a,b,k=1)=>a.map((v,i)=>v+b[i]*k)
// A direction at random: anywhere, or in the upper half for things thrown up from the ground.
const any=()=>{const z=roll(-1,1),a=roll(0,tau),r=sqrt(1-z*z);return [cos(a)*r,z,sin(a)*r]},upward=(lean=.2)=>{const v=any();v[1]=abs(v[1])*(1-lean)+lean;return v}
const faster=57                               // units a second: the speed of sound
const brick=[0x4a5157,0x857a62,0x8f8b86,0x6b2f1f,0x59605f,0x5c5a57]

export function siege(world){
 const root=group(world.land),air=smoke(root),bits=chunks(root),waves=rings(root),holes=bowls(root,craters),mounds=heaps(root),furrow=furrows(root),foam=wakes(root,air.uniforms),{city}=world
 for(let i=0;i<craters;i++)shared.scars.value[i]=new T.Vector4()
 const flash={at:V(),power:0},heard=[],falling=new Map(),old=new Map();let town=ruins(),name='',clock=0,share=1,shake=0,sooty=false;const eye=V(),side=V()
 // How far something is from the eye decides how loud it is and when it is heard.
 const noise=(name,at,gain=1,late=4)=>{const d=hypot(at[0]-eye.x,at[1]-eye.y,at[2]-eye.z);heard.push({t:clock+min(late,d/faster),name,gain:gain*min(1,1.6/(1+d/70)),pan:max(-.9,min(.9,((at[0]-eye.x)*side.x+(at[2]-eye.z)*side.z)/max(8,d)))})}
 const quake=(at,power)=>{const d=hypot(at[0]-eye.x,at[1]-eye.y,at[2]-eye.z);shake=max(shake,min(1,power/(1+(d/45)**2)))}
 const light=(at,power)=>{if(power>flash.power){flash.at.set(...at);flash.power=power}}
 const many=n=>{n*=share;return floor(n)+(Math.random()<n%1)},base=(x,z)=>max(sea,ground(x,z)),wet=(x,z)=>ground(x,z)<sea-.4
 const each=(n,f)=>{for(let i=many(n);i>0;i--)f()}

 // ---- Recipes. `S` is about the radius of the fire.
 function fireball(at,S,{chunks:solid=1,dirt=1}={}){
   const floor0=base(at[0],at[2]),low=at[1]-floor0<S*1.2
   light(plus(at,[0,S*.5,0]),S*S*95);quake(at,S*.22);ablaze(at,S)
   air.puff(at,[0,0,0],{life:.16,size:[S*3.4,S*4.4],heat:1.7,drag:3,tone:1})
   each(13+S*2.2,()=>{const v=low?upward(.18):any(),q=roll(1.2,3.1)*S;air.puff(plus(at,v,S*.25),v.map(k=>k*q),{life:roll(1.5,3.3),size:[S*roll(.55,.9),S*roll(1.2,2)],drag:3.4,lift:1+S*.55,heat:roll(.95,1.3),tone:roll(.02,.14)})})
   each(7+S,()=>{const v=upward(.4),q=roll(.5,1.5)*S;air.puff(plus(at,v,S*.5),v.map(k=>k*q),{wait:roll(.1,.5),life:roll(6,11),size:[S*roll(.8,1.1),S*roll(2.1,3.4)],drag:1.1,lift:roll(2,3.6),heat:.42,tone:roll(.05,.2)})})
   if(low&&dirt){
     // Earth and dust go out in fingers, and a skirt of dust runs along the ground.
     each(9,()=>{const v=upward(.55),q=roll(2.6,5.4)*S**.8;each(5,()=>{const k=roll(.25,1);air.puff(at,v.map(w=>w*q*k),{kind:1,life:roll(1.6,3),size:[S*.16,S*roll(.5,.95)*k],drag:.9,lift:-3.4,tone:roll(0,.4)})})})
     each(12+S*2,()=>{const a=roll(0,tau),q=roll(2.2,4.4)*S;air.puff([at[0]+cos(a)*S*.5,floor0+S*.18,at[2]+sin(a)*S*.5],[cos(a)*q,roll(0,.7),sin(a)*q],{kind:Math.random()<.45?1.2:1,life:roll(3.5,7),size:[S*.4,S*roll(1.1,1.9)],drag:2.1,lift:.25,tone:roll(.1,.7)})})
     waves.spread([at[0],floor0+.16,at[2]],S*4.6,.7)
   }
   each(24+S*5,()=>{const v=low?upward(.1):any(),q=roll(3,8)*S**.75;air.puff(at,v.map(k=>k*q),{kind:3,life:roll(.5,1.7),size:[.1+S*.02,.05],drag:.7,lift:-5,heat:roll(.7,1.25)})})
   each(solid*(7+S*2.6),()=>{const v=low?upward(.3):any(),q=roll(1.5,4.4)*S**.75;bits.throw(at,v.map(k=>k*q),roll(.12,.34)*S**.55,{burnt:roll(0,.9),floor:base})})
 }
 // Something large goes into the water, or goes off in it: a column, a skirt of spray, and rings.
 function plume(at,S){
   const p=[at[0],sea,at[2]];waves.spread([p[0],sea+.09,p[2]],S*6,5+S*.4,{water:true});quake(p,S*.1)
   each(34+S*6,()=>{const a=roll(0,tau),r=roll(0,.34)*S,late=roll(0,.42),q=roll(2,5.2)*S**.72*(1-late*.9);air.puff([p[0]+cos(a)*r,sea,p[2]+sin(a)*r],[cos(a)*q*.11,q,sin(a)*q*.11],{kind:2,wait:late,life:roll(1.7,3.3),size:[S*.12,S*roll(.34,.78)],drag:.4,lift:-4.4,tone:roll(.6,1)})})
   each(18+S*2,()=>{const a=roll(0,tau),q=roll(1.5,3.4)*S**.8;air.puff([p[0]+cos(a)*S*.4,sea+.2,p[2]+sin(a)*S*.4],[cos(a)*q,roll(.5,1.5)*S**.5,sin(a)*q],{kind:2,life:roll(1.4,3),size:[S*.2,S*roll(.5,1)],drag:1.5,lift:-1.8,tone:roll(.4,.8)})})
   each(9+S,()=>{const v=any();air.puff(plus(p,[v[0]*S*.5,roll(.2,1.2)*S,v[2]*S*.5]),v.map(k=>k*S*.3),{kind:2,wait:roll(.5,1.4),life:roll(4,7),size:[S*.7,S*roll(1.4,2.2)],drag:1.2,lift:.1,tone:.12})})
   each(16+S*3,()=>{const v=upward(.6),q=roll(3,6)*S**.7;air.puff(p,v.map(k=>k*q),{kind:2,life:roll(1,2.3),size:[.1*S**.5,.2*S**.5],drag:.25,lift:-6,tone:1})})
 }
 // Panes blown out of a wall: a glitter that falls into the street.
 const glass=(at,v,n,q=1,wait=0,wide=.5)=>each(n,()=>{const w=any();air.puff(plus(at,w,wide*Math.random()),v.map((k,i)=>k*roll(.3,1)+w[i]*roll(.6,3)*q),{kind:4,wait:wait+roll(0,.12),life:roll(1.4,3.4),size:[roll(.07,.2),.05],drag:.5,lift:-3.2})})
 // The front of a blast in clear air, seen as a bubble that is gone in a moment.
 const domes=Array.from({length:5},()=>{const o=mesh(root,new T.SphereGeometry(1,36,20),new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,uniforms:{upright:level.upright,pivot:level.pivot,age:{value:1},tint:{value:new T.Color(1,1,1)}},
  vertexShader:`varying vec3 n,v;${falls}void main(){vec4 w=modelMatrix*vec4(position,1.);n=normalize(mat3(modelMatrix)*position);v=cameraPosition-w.xyz;w.xyz=falls(w.xyz);gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:`varying vec3 n,v;uniform float age;uniform vec3 tint;void main(){float r=1.-abs(dot(normalize(n),normalize(v))),left=1.-age;gl_FragColor=vec4(tint,(pow(r,3.)*.62+.05)*left*left);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`}));o.visible=o.castShadow=o.receiveShadow=false;o.frustumCulled=false;o.renderOrder=5.5;o.userData.keep=true;return {o,t:0,life:1,r:1}});let nextDome=0
 function dome(at,r,life=1){const d=domes[nextDome++%domes.length];Object.assign(d,{t:0,life,r});d.o.position.set(...at);d.o.scale.setScalar(.1);d.o.visible=true}
 // A warhead of two or three charges: the bubble, a ring of mist squeezed out of the air, dust
 // running out along the ground, and a cloud that climbs on a stem.
 function mushroom(at,S){
   const y=base(at[0],at[2]),p=[at[0],y,at[2]],up=S**.8,ring=(n,f)=>each(n,()=>{const a=roll(0,tau);f(cos(a),sin(a))});dome([p[0],y+S*.6,p[2]],S*5.6,1.15);quake(at,S*.3)
   ring(30,(c,s)=>{const q=roll(4.6,5.6)*S;air.puff([p[0]+c*S,y+S*1.9,p[2]+s*S],[c*q,roll(-.4,.8),s*q],{kind:2.2,wait:.09,life:roll(.8,1.4),size:[S*.4,S*1.1],drag:2.2,tone:.3})})
   ring(36,(c,s)=>{const q=roll(2.4,4.8)*S;air.puff([p[0]+c*S*.7,y+S*.2,p[2]+s*S*.7],[c*q,roll(.2,1.2),s*q],{kind:Math.random()<.5?1.2:1,life:roll(7,13),size:[S*.5,S*roll(1.3,2.2)],drag:1.7,lift:.3,tone:roll(.1,.7)})})
   ring(34,(c,s)=>{const r=roll(0,.36)*S,q=roll(.25,1);air.puff([p[0]+c*r,y+S*.2,p[2]+s*r],[c*.4,up*2.4*q,s*.4],{wait:roll(0,1.7),life:roll(9,14),size:[S*.5,S*roll(1,1.5)],drag:.5,lift:roll(.35,.8),heat:roll(.5,1.1),tone:roll(.06,.3)})})
   ring(44,(c,s)=>{const r=roll(.1,.5)*S,q=roll(.5,1.15);air.puff([p[0]+c*r,y+S*roll(.6,1.2),p[2]+s*r],[c*up*q,up*roll(2.1,2.8),s*up*q],{wait:roll(.1,.7),life:roll(10,16),size:[S*.8,S*roll(1.7,2.5)],drag:.52,lift:roll(.4,.8),heat:roll(.7,1.35),tone:roll(.05,.26)})})
 }
 const sparks=(at,v,n,q=1)=>each(n,()=>{const w=any();air.puff(at,v.map((k,i)=>k+w[i]*roll(1,5)*q),{kind:3,life:roll(.35,1.2),size:[.1,.04],drag:.5,lift:-5.5,heat:roll(.8,1.3)})})
 const dust=(at,v,size,life,tone=.6)=>air.puff(at,v,{kind:1,life,size:[size*.4,size],drag:1.1,lift:.22,tone})
 // The same once it has spread: a few wide veils make one cloud.
 const veil=(at,v,size,life,tone=.4)=>air.puff(at,v,{kind:1.2,life,size:[size*.55,size],drag:1.2,lift:.16,tone})
 // Dust rolling out from under something that is coming down. Between buildings it can only go along
 // the streets, so most of it does, and further than what is thrown up into the open air.
 function billow([x,y,z],w,n,speed,size){
   const s=avenue(x,z),town0=s.off<16&&toTown(x,z).every((v,i)=>v>[view.u,view.v][i]&&v<[view.u+view.w,view.v+view.d][i])
   each(n,()=>{
     if(town0&&Math.random()<.6){const k=Math.random()<.5?-1:1,q=k*roll(.8,2.3)*speed,t=k*roll(.2,1)*w,j=roll(-1.2,1.2),[a,b]=s.way;air.puff([s.at[0]+a*t-b*j,y+size*roll(.08,.3),s.at[1]+b*t+a*j],[a*q-b*j*.4,roll(0,.8),b*q+a*j*.4],{kind:1,wait:roll(0,.9),life:roll(11,21),size:[size*.4,size*roll(1.1,2)],drag:roll(.34,.6),lift:roll(.03,.2),tone:roll(.3,.9)});return}
     const a=roll(0,tau),q=roll(.6,1.25)*speed;air.puff([x+cos(a)*w*.55,y+size*.12,z+sin(a)*w*.55],[cos(a)*q,roll(.1,1.1),sin(a)*q],{kind:1,life:roll(8,17),size:[size*.35,size*roll(.9,1.7)],drag:roll(.55,.95),lift:roll(.08,.42),tone:roll(.3,.9)})})
 }
 // Air driven out of the windows by the floors coming down above them: short, hard and level.
 function jets(o,y,n,q){each(n,()=>{const k=Math.random()<.5,e=Math.random()<.5?-1:1,s=roll(-.46,.46),p=without(o,k?e*o.w*.51:s*o.w,y-roll(.4,2.4),k?s*o.d:e*o.d*.51),c=without(o,k?e:0,0,k?0:e),v=[(c[0]-o.x)*q,0,(c[2]-o.z)*q]
   for(let i=0;i<4;i++)air.puff(p,v.map(w=>w*(.35+.3*i)+roll(-.5,.5)),{kind:1,life:roll(2.2,5),size:[.3,roll(.9,1.7)+i*.3],drag:2.3,lift:roll(-.5,.1),tone:roll(.4,.95)});if(o.style<4)glass(p,v,3,1)})}

 // ---- The state of the town, and what its events look like
 // `flat` marks where nothing is left standing: no trees, lamps or cars.
 function stain([x,,z],{r,soot=0,dust:grey=0,flat=0}){
   const {w,h}=marks,a=city.ash,[u,v]=toTown(x,z),cu=(u-view.u)/view.w*w,cv=(v-view.v)/view.d*h,ru=r/view.w*w,rv=r/view.d*h
   for(let j=max(0,floor(cv-rv));j<=min(h-1,ceil(cv+rv));j++)for(let i=max(0,floor(cu-ru));i<=min(w-1,ceil(cu+ru));i++){const d=hypot((i+.5-cu)/ru,(j+.5-cv)/rv);if(d>1)continue;const k=(j*w+i)*4,f=1-d*d;a[k]=max(a[k],255*soot*f);a[k+1]=max(a[k+1],255*grey*f);if(flat&&d<.8)a[k+2]=255}
   sooty=true
 }
 const seenAs={
   stain:e=>stain(e.at,e),
   blast:e=>{fireball(e.at,e.fuel?4.6:3);noise('detonate',e.at,1)},
   ignite:e=>{each(6,()=>air.puff(plus(e.at,any(),.4),[roll(-1,1),2.4,roll(-1,1)],{kind:.4,life:roll(.5,1.1),size:[.4,1.3+e.size],heat:roll(.6,.9),drag:1.6,lift:5,tone:.05}))},
   // Windows go as the front of the blast reaches them.
   shatter:e=>glass(e.at,e.n.map(k=>k*3.4),7+e.size*6,1.5,e.wait,1.2+e.size*.8),
   // Two or three storeys under the ones that are being crushed.
   floor:e=>{const {o}=e.b,big=max(o.w,o.d);if(e.n%(o.h>26?2:1))return;jets(o,e.at[1]-o.y,1.4+big*.12,4+min(5,e.b.fall?.v||0));if(e.n%5===0){quake(e.at,.3);each(big*.3,()=>{const w=upward(.1);bits.throw(plus(e.at,[w[0]*o.w*.5,0,w[2]*o.d*.5]),w.map(k=>k*roll(2,6)),roll(.15,.5),{floor:base,sort:roll(0,.95)})})}},
   creak:e=>{const {o}=e.b,f=e.b.fall;if(!f)return;noise('groan',e.at,.35+.5*Math.random());quake(e.at,.12);const w=f.side[0]?o.d:o.w;each(5,()=>dust(plus(e.at,any(),1.4),[roll(-1,1),roll(-1.6,.2),roll(-1,1)],roll(.8,2),roll(2,4)));if(o.style<4)each(4,()=>{const y=f.at+f.len*Math.random(),s=roll(-.5,.5)*w;glass(pose(e.b,[f.side[0]?f.side[0]*f.half:s,y,f.side[0]?s:f.side[1]*f.half]),[f.side[0]*1.2,-.4,f.side[1]*1.2],7,1)})},
   // A cover blown out of the street, a jet of fire after it, and slabs of paving.
   gas:e=>{const p=e.at;noise('detonate',p,.55);light(plus(p,[0,2,0]),900);quake(p,.35);each(16,()=>air.puff(p,[roll(-.7,.7),roll(5,13),roll(-.7,.7)],{wait:roll(0,.5),life:roll(.5,1.2),size:[.7,roll(1.4,2.6)],heat:roll(.9,1.35),drag:1.4,lift:2,tone:.04}));each(7,()=>air.puff(plus(p,[0,1.5,0]),[roll(-1,1),roll(2,5),roll(-1,1)],{wait:roll(.2,.7),life:roll(5,9),size:[1.2,roll(3,5)],heat:.35,drag:.9,lift:2.2,tone:.08}));
     each(11,()=>{const v=upward(.6);bits.throw(p,v.map(k=>k*roll(4,10)),roll(.3,.9),{sort:roll(0,.45),floor:base})});sparks(p,[0,7,0],16,1.4);waves.spread([p[0],p[1],p[2]],7,.5);each(8,()=>{const a=roll(0,tau),q=roll(3,7);dust(p,[cos(a)*q,.4,sin(a)*q],2.6,roll(3,6),.6)});embers.push({at:p,r:.8,until:clock+22})},
   groan:e=>{noise('groan',e.at,min(1.2,.4+e.size/60));const [x,y,z]=e.at;each(8,()=>{const v=any();dust(plus(e.at,v,2),v.map(k=>k*2),2.4,roll(2,4))})},
   break:e=>{noise(e.size>14?'collapse':'crash',e.at,min(1.3,.35+e.size/40));quake(e.at,min(.8,e.size/50));const {o}=e.b,r=max(o.w,o.d);each(6+r*1.6,()=>{const v=any();v[1]*=.4;dust(plus(e.at,v,r*.5),v.map(k=>k*roll(2,5)),r*.5,roll(3,6))})},
   slam:e=>{
     noise(e.size>4?'rubble':'crash',e.at,.9);quake(e.at,e.from===e.at?.2:.7)
     if(e.long){for(let i=0,n=ceil(e.long/4);i<=n;i++){const p=mix(e.from,e.to,i/n);p[1]=base(p[0],p[2]);billow(p,e.size,5,3+e.speed*.35,e.size*1.3+1.5);each(4,()=>{const v=upward(.4),q=roll(2,7);bits.throw(plus(p,[0,e.size*.6,0]),v.map(k=>k*q),roll(.2,.8),{floor:base,sort:roll(0,.95)})})}}
     else each(9,()=>{const v=any();dust(plus(e.at,v,1),v.map(k=>k*3),e.size,roll(3,6));bits.throw(e.at,v.map(k=>k*3),roll(.15,.5),{floor:base})})
   },
   heap:e=>{const {o}=e.b;mounds.pile(e.at,e.w,e.d,e.h,heading+e.turn,brick[o.style]);const r=max(e.w,e.d);billow(e.at,r,10+r*1.5,3.4+e.size*.08,r*.7+2);if(e.size>8)quake(e.at,min(1,e.size/70))},
   crater:e=>{lay=true;embers.push({at:e.at,r:e.r,until:clock+26+e.r*7})}
 },embers=[];let lay=false
 function layBowls(){holes.lay(town.scars,ground);town.scars.forEach((c,i)=>shared.scars.value[i].set(c.x,c.z,c.r,c.t));shared.pits.value=town.scars.length}

 // The matrix of a falling part: stood in its own frame, turned about its middle, then placed.
 const M=new T.Matrix4(),A=new T.Matrix4(),q=new T.Quaternion(),up=V(0,1,0),axis=V(),one=V(1,1,1)
 function placed(o,b){
   const f=b.fall;if(f.kind==='sink')return M.makeTranslation(0,-f.drop,0).multiply(matrixOf(o))
   const [a,c]=f.side;M.compose(V(o.x,o.y,o.z),q.setFromAxisAngle(up,-(heading+o.turn)),one).multiply(A.makeTranslation(f.s*a,f.h,f.s*c)).multiply(A.makeRotationAxis(axis.set(c,0,-a),f.angle)).multiply(A.makeTranslation(0,-(f.at+f.len/2),0))
   // Lying in the street it settles under its own weight, toward the side it fell on.
   if(f.lies){const k=1-.38*f.settle*(2-f.settle);M.multiply(A.makeTranslation(a*f.half,0,c*f.half)).multiply(A.makeScale(a?k:1,1,c?k:1)).multiply(A.makeTranslation(-a*f.half,0,-c*f.half))}
   return M.multiply(A.makeTranslation(0,-.6,0)).multiply(A.makeScale(o.w,o.h+.6,o.d))
 }
 function show(id){
   const o=plan().lots[id],b=town.of.get(id),loose=city.sets[o.form].loose;city.show(o,b?harmOf(o,b):null)
   if(b?.fall){loose.put(id,placed(o,b),{look:lookOf(o),...fallingOf(o,b)});if(!b.fall.lies||b.fall.settle<1)falling.set(id,b)}else{loose.drop(id);falling.delete(id)}
 }
 // While it comes down: dust from the edge that is being crushed, and pieces that come loose.
 function shed(o,b,dt){
   const f=b.fall,r=max(o.w,o.d),n=dt*(5+r*1.5)*(o.h>6?1:.5)
   if(f.kind==='sink'){const v=min(1,f.v/6);each(n*(.5+2*v),()=>{const s=roll(-.5,.5),k=Math.random()<.5,e=Math.random()<.5?-.55:.55,p=without(o,(k?s:e)*o.w,b.top+roll(-.4,1),(k?e:s)*o.d),c=without(o,0,b.top,0),d=hypot(p[0]-c[0],p[2]-c[2])||1,q=roll(2,5)*(.4+v);air.puff(p,[(p[0]-c[0])/d*q,roll(-1.5,.6),(p[2]-c[2])/d*q],{kind:1,life:roll(5,12),size:[r*.16,r*roll(.45,1)],drag:.8,lift:roll(-.1,.35),tone:roll(.35,.9)})})
     if(v>.2)billow(without(o,0,0,0),r,n*(.8+min(1.4,o.h*.03))*v,4+f.v*.8,r*.55+1.6+min(4,o.h*.07));
     // And it climbs round what still stands.
     each(n*min(1.6,o.h*.04)*v,()=>{const a=roll(0,tau),w=r*roll(.5,.8);air.puff([o.x+cos(a)*w,o.y+roll(0,b.top*.35+2),o.z+sin(a)*w],[cos(a)*roll(1,4),roll(1.5,5),sin(a)*roll(1,4)],{kind:1,life:roll(8,16),size:[r*.3,r*roll(.7,1.3)],drag:.7,lift:roll(.2,.7),tone:roll(.35,.9)})});each(n*.35*v,()=>{const p=without(o,roll(-.5,.5)*o.w,b.top,roll(-.5,.5)*o.d),w=any();bits.throw(p,[w[0]*5,roll(0,3),w[2]*5],roll(.15,.6),{floor:base})})}
   else if(f.kind==='shear'){
     // Dust boils up along the foot of the wall, and off the face it is tearing away from.
     const wide=f.side[0]?o.d:o.w,at=(s,y,j)=>without(o,f.side[0]?f.side[0]*s:j*wide,max(.2,y),f.side[0]?j*wide:f.side[1]*s),[ox,,oz]=at(0,0,0),[tx,,tz]=at(1,0,0),v=min(1,abs(f.vh)/6)
     each(n*(.8+2.4*v),()=>{const p=at(f.half+f.s+roll(-1,2),f.at-(f.at+f.len/2-f.h)+roll(0,1.4),roll(-.55,.55)),q=roll(2,6)*(.4+v);air.puff(p,[(tx-ox)*q+roll(-1.5,1.5),roll(.2,2.4),(tz-oz)*q+roll(-1.5,1.5)],{kind:1,life:roll(5,13),size:[r*.18,r*roll(.45,1)],drag:.8,lift:roll(.05,.5),tone:roll(.35,.95)})})
     each(n*.9,()=>{const k=Math.random(),p=at(f.half*(1-1.4*k),f.at+k*f.len*.8,roll(-.5,.5));dust(p,[(tx-ox)*2,roll(-2,0),(tz-oz)*2],r*roll(.2,.5),roll(3,6),roll(.4,.9));if(k<.45)bits.throw(p,[(tx-ox)*roll(1,5)+roll(-1,1),roll(-1,2),(tz-oz)*roll(1,5)+roll(-1,1)],roll(.12,.6),{floor:base,sort:roll(0,.95)})})
   }
   else if(!f.lies){each(n*1.4,()=>{const p=pose(b,[roll(-.5,.5)*o.w,f.at+roll(0,.12)*f.len,roll(-.5,.5)*o.d]);dust(p,[roll(-1,1),roll(-1,.5),roll(-1,1)],r*roll(.3,.8),roll(3,7),roll(.3,.9))});each(n*.5,()=>{const p=pose(b,[roll(-.5,.5)*o.w,f.at+roll(0,1)*f.len,roll(-.5,.5)*o.d]);bits.throw(p,[roll(-2,2),roll(-1,1.5),roll(-2,2)],roll(.12,.55),{floor:base})})}
 }
 let owed=0,alight=[],wetting=0;const woods=wildfires(),ablaze=(at,size)=>{if(at[1]-ground(at[0],at[2])<2.5+(size||0))kindle(woods,at[0],at[2],wooded,1.2+(size||0)*.3)}
 function burning(dt){
   // The woods: flames along the part of the rim that is nearest, and smoke rolling away from all of it.
   spread(woods,dt,{wind:[air.uniforms.wind.value.x,air.uniforms.wind.value.z],rain:wetting,grows:wooded});for(let i=0;i<shared.blaze.value.length;i++){const f=woods.list[i];f?shared.blaze.value[i].set(f.x,f.z,f.r,f.heat):shared.blaze.value[i].set(0,0,0,0)}
   for(const f of woods.list)if(f.heat>.02){
     const d=hypot(f.x-eye.x,f.z-eye.z),near=d-f.r<170?1:.35;if(d>1100)continue
     each(dt*min(80,14+f.r*7)*f.heat*near,()=>{const a=roll(0,tau),[x,z]=rim(f,a),k=wooded(x,z);if(k<.2)return;air.puff([x+roll(-.8,.8),base(x,z)+roll(.1,1.3),z+roll(-.8,.8)],[roll(-.4,.4),roll(1.4,3.6),roll(-.4,.4)],{kind:.4,life:roll(.5,1.2),size:[.45,roll(.7,2.1)*(.6+.5*k)],drag:1.1,lift:5,heat:roll(.5,.86),tone:.04})})
     each(dt*min(17,4+f.r*.8)*f.heat*(.4+.6*near),()=>{const a=roll(0,tau),[x,z]=rim(f,a);air.puff([x,base(x,z)+1.5,z],[roll(-.4,.4),roll(1.2,2.6),roll(-.4,.4)],{kind:Math.random()<.8?.2:0,life:roll(9,17),size:[roll(1.2,2.4),roll(6,12)],drag:.8,lift:roll(1.4,2.5),heat:roll(0,.2),tone:roll(.12,.5)})})
     if(near===1)each(dt*3*f.heat,()=>{const [x,z]=rim(f,roll(0,tau));air.puff([x,base(x,z)+1,z],[roll(-1,1),roll(2,5),roll(-1,1)],{kind:3.3,life:roll(1.4,3.4),size:[.07,.03],drag:.5,lift:1.2,heat:roll(.8,1.2)})})
   }
   for(let i=embers.length;i-->0;){const e=embers[i],left=(e.until-clock)/(26+e.r*7);if(left<=0){embers.splice(i,1);continue}
     each(dt*(1.2+e.r*.7)*left,()=>{const a=roll(0,tau),q=roll(0,.75)*e.r;air.puff([e.at[0]+cos(a)*q,e.at[1]-e.r*.2,e.at[2]+sin(a)*q],[roll(-.3,.3),roll(.6,1.4),roll(-.3,.3)],{life:roll(5,10),size:[e.r*.35,e.r*roll(1,1.9)],drag:.9,lift:roll(1,1.8),heat:roll(0,.2)*left,tone:roll(.12,.5)})})}
   // Only the fires nearest the eye are drawn in full; far ones share a slower beat.
   const list=(alight=[...fires(town)]).map(f=>({...f,d:hypot(f.at[0]-eye.x,f.at[1]-eye.y,f.at[2]-eye.z)})).sort((a,b)=>a.d-b.d).slice(0,26);owed+=dt;if(owed<.05)return;const t=owed;owed=0
   for(const {at,size,heat,d} of list){const near=d<150?1:.45,s=.5+size*.8
     each(t*13*heat*near,()=>{const v=any();air.puff(plus(at,v,size*roll(.2,.8)),[v[0]*.6,roll(1.4,3.4),v[2]*.6],{kind:.4,life:roll(.45,1),size:[s*.4,s*roll(.45,.95)],drag:1.2,lift:5,heat:roll(.5,.82),tone:.04})})
     each(t*(2.2+heat*1.9)*near,()=>air.puff(plus(at,[roll(-.4,.4)*size,size*.5,roll(-.4,.4)*size],1),[roll(-.4,.4),roll(1,2.4),roll(-.4,.4)],{life:roll(9,17),size:[s*roll(.8,1.2),s*roll(3.6,6.4)],drag:.8,lift:roll(1.8,2.9),heat:roll(.1,.34),tone:roll(.02,.16)}))}
 }

 // ---- Weapons: what gunnery.js has in the air
 const shots=Array.from({length:26},()=>{const g=group(root),torpedo=group(g),missile=group(g);cyl(missile,silver,0,0,0,.09,.09,1,10,PI/2);cyl(missile,ink,0,0,-.6,.01,.09,.28,10,-PI/2);halo(missile,0,0,.62,1.6,1.6,0xffb054);halo(torpedo,0,0,0,4.6,4.6,0xff9a40);halo(torpedo,0,0,0,1.5,1.5,0xfff2dc);g.visible=false;return {g,torpedo,missile,last:null}})
 const glow=[[0xffffff,.05,1],[0x8fd4ff,.13,.5],[0x3f9dff,.36,.16]],rays=[0,1].map(()=>{const g=group(root);for(const [c,r,a] of glow)mesh(g,new T.CylinderGeometry(r,r,1,10,1,true),lit(c,{transparent:true,opacity:a,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide}));const tip=halo(root,0,0,0,4,4,0xaee0ff);g.visible=tip.visible=false;for(const o of g.children)o.frustumCulled=false;return {g,tip}})
 const a=V(),b=V(),d=V()
 // A gun port over the land, from the hull as it is drawn this frame. From the bridge they are under the deck, so the beams rise into the picture from below it.
 function muzzle(i,hull,flight){const k=cos(flight.yaw),n=sin(flight.yaw);if(!hull.visible)return a.set(flight.x+(i?4.5:-4.5)*k-3*n,flight.h+3.6,flight.z-(i?4.5:-4.5)*n-3*k);b.set(...hardpoints.guns[i]).applyQuaternion(hull.quaternion);return a.set(flight.x+b.x*k+b.z*n,b.y+hull.position.y,flight.z-b.x*n+b.z*k)}
 function weapons(w,dt,hull,flight){
   shots.forEach((o,i)=>{const r=w?.rounds[i];o.g.visible=!!r;if(!r){o.last=null;return}
     o.torpedo.visible=r.kind==='torpedo';o.missile.visible=!o.torpedo.visible;o.g.position.set(...r.p);o.g.quaternion.setFromUnitVectors(a.set(0,0,-1),b.set(...r.v).normalize());if(o.torpedo.visible)o.torpedo.scale.setScalar((1+.12*sin(clock*47+i))*(r.near?.42:1)*r.power**.25)
     if(o.last){const gone=hypot(...r.p.map((v,k)=>v-o.last[k])),gap=o.torpedo.visible?.9:1,n=min(24,floor(gone/gap));for(let k=0;k<n;k++){const p=mix(o.last,r.p,(k+1)/n);const wait=-dt*(1-(k+1)/n);o.torpedo.visible?r.near||air.puff(p,[0,0,0],{wait,life:.45,size:[1.2,.3],heat:1,tone:.4}):(air.puff(p,r.v.map(q=>-q*.12),{wait,kind:.4,life:roll(2,4.4),size:[.75,roll(1.5,2.5)],drag:1.6,lift:.25,tone:.8}),air.puff(p,r.v.map(q=>q*.6),{wait,kind:.4,life:.09,size:[.5,.3],heat:.9,tone:.5}))}if(n)o.last=[...r.p]}else o.last=[...r.p]})
   rays.forEach((r,i)=>{const on=w?.beam>.02&&w.hit;r.g.visible=r.tip.visible=!!on;if(!on)return
     muzzle(i,hull,flight);b.set(...w.hit.at);d.subVectors(b,a);const l=d.length(),k=w.beam*(.86+.14*sin(clock*83+i*2))*(1+1.1*(w.focus||0));r.g.position.addVectors(a,b).multiplyScalar(.5);r.g.quaternion.setFromUnitVectors(up,d.normalize());r.g.scale.set(k,l,k);r.tip.position.copy(b).addScaledVector(d,-.4);r.tip.material.opacity=min(1,k);r.tip.scale.setScalar(5*k)})
 }
 // The rail gun: a line of light that is gone at once, the air it tore open, and what it did to the walls.
 const bolt=group(root),wake={t:9};for(const [c,r,o] of [[0xffffff,.1,1],[0xa9dcff,.3,.55],[0x4fa6ff,.9,.2]]){const m=mesh(bolt,new T.CylinderGeometry(r,r,1,10,1,true),lit(c,{transparent:true,opacity:o,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide}));m.frustumCulled=false;m.userData.full=o}bolt.visible=false
 function slash(from,to){
   a.set(...from);b.set(...to);d.subVectors(b,a);const l=d.length(),n=min(260,l/1.2),way=d.normalize().toArray(),u=V(way[2],0,-way[0]).normalize(),w=V().crossVectors(u,d)
   bolt.position.addVectors(a,b).multiplyScalar(.5);bolt.quaternion.setFromUnitVectors(up,d);bolt.scale.set(1,l,1);bolt.visible=true;wake.t=0;light(plus(from,way,6),900);quake(from,.8)
   for(let i=0;i<n;i++){const k=(i+Math.random())/n,t=k*l*.5,x=cos(t)*u.x+sin(t)*w.x,y=sin(t)*w.y,z=cos(t)*u.z+sin(t)*w.z;air.puff(mix(from,to,k),[x*2.2,y*2.2+.2,z*2.2],{kind:.4,life:roll(2.2,5),size:[.5,roll(1.4,2.8)],drag:1.5,lift:.12,tone:.95})}
   each(10,()=>{const v=any();air.puff(plus(from,v,.6),plus(v.map(k=>k*3),way,roll(4,16)),{kind:.4,life:roll(.5,1.1),size:[.7,2.6],drag:3,tone:.9})})
 }
 function slug(e){
   const {at,n,lot,out}=e
   if(e.water){plume(at,e.size*1.7);noise('plume',at,.7);return}
   if(!lot){fireball(at,e.size,{chunks:1.6});noise('detonate',at,.5);return}
   const q=out?1:.55;glass(at,n.map(k=>k*12*q),out?46:26);sparks(at,n.map(k=>k*9*q),out?16:9)
   each(out?12:5,()=>{const w=any();air.puff(at,n.map((k,i)=>k*roll(3,17)*q+w[i]*1.6),{kind:1,life:roll(2,5),size:[.6,roll(1.6,3.4)],drag:1.5,lift:.2,tone:roll(.4,.95)})})
   each(out?9:3,()=>{const w=any();bits.throw(at,n.map((k,i)=>k*roll(3,12)*q+w[i]*2),roll(.12,.42),{floor:base})});each(3,()=>air.puff(at,n.map(k=>k*roll(1,5)*q),{kind:.4,life:roll(.4,.9),size:[.6,1.9],heat:.9,drag:2,lift:3,tone:.05}));if(out)noise('crash',at,.9)
 }
 function cut(at,n,{water=false,power=1}={}){
   if(water){each(2,()=>air.puff([at[0]+roll(-.5,.5),sea+.2,at[2]+roll(-.5,.5)],[roll(-1,1),roll(2,5),roll(-1,1)],{kind:2,life:roll(1.4,3),size:[.5,roll(1.6,3)],drag:1.2,lift:1.4,tone:1}));each(.7,()=>air.puff([at[0]+roll(-1,1),sea+.3,at[2]+roll(-1,1)],[roll(-.6,.6),roll(1.5,3.4),roll(-.6,.6)],{kind:2.2,life:roll(3,7),size:[1,roll(3.4,6.4)],drag:.9,lift:roll(1.2,2.4),tone:.7}));return}
   sparks(at,n.map(k=>k*5),4*power,power);each(1.6,()=>air.puff(plus(at,n,.3),n.map(k=>k*2+roll(-.6,.6)),{life:roll(1,2.4),size:[.4,roll(1.2,2.4)],drag:1.4,lift:2.4,heat:.95,tone:.1}));light(plus(at,n,1.5),150)
 }

 // ---- The ship herself: where she meets a wall, comes out of the other side, or digs into the ground.
 let rang=-9
 const strikes={
   // She tears her way in: glass and masonry come off the wall, and sparks off her plating.
   bite({at,way,n,v,o,e}){
     const q=min(1.7,.3+sqrt(e)*.17),back=way.map((w,i)=>n[i]*.6-w*.35);quake(at,.12+q*.3)
     each(1+q*2.4,()=>{const w=any();dust(plus(at,w,1.8),plus(back.map(k=>k*v*roll(.05,.3)),w,1.2),roll(1.4,3)*q+.6,roll(2,4.5),roll(.3,.95))});each(1+q*2.6,()=>{const w=any();veil(plus(at,w,2.4),plus(back.map(k=>k*v*roll(.03,.2)),w,1),roll(3.4,6.4)*q+1.6,roll(4,8),roll(.4,.95))})
     each(1+q*4,()=>{const w=any();bits.throw(plus(at,w,1.5),plus(back.map(k=>k*v*roll(.1,.42)),w,2.2),roll(.14,.62)*(.6+q*.4),{floor:base,sort:roll(0,.95)})})
     if(o?.style<4)glass(at,back.map(k=>k*v*.3),4+q*9,1.3,0,2.6);sparks(at,way.map(w=>-w*v*.22),3+q*5,.8);if(q>.9)light(at,q*130)
     if(clock-rang>.17){rang=clock;noise('crash',at,min(1.1,.3+q*.45))}
   },
   // Out through the far wall, with a good part of the building in front of her.
   through({at,way,v,o,size}){
     const r=max(o.w,o.d),big=min(1.6,.4+size/40),out=plus(at,way,r*.4);noise(size>9?'collapse':'rubble',at,big);quake(at,.4+big*.35)
     each(18+r*2.4,()=>{const w=any(),k=roll(.2,1);bits.throw(plus(out,w,r*.3),way.map((d,i)=>d*v*k*.8+w[i]*roll(1,5)+(i===1?roll(0,3):0)),roll(.2,1)*(.5+big*.5),{floor:base,sort:roll(0,.95)})})
     each(16+r,()=>{const w=any();dust(plus(out,w,r*.35),way.map((d,i)=>d*v*roll(.1,.6)+w[i]*2),r*roll(.3,.7),roll(5,11),roll(.35,.95))});if(o.style<4)glass(out,way.map(d=>d*v*.5),40,2,0,r*.4)
   },
   // Something heavy comes down on her back.
   struck({at,blast}){if(blast)return;quake(at,.8);noise('rubble',at,1.1);noise('crash',at,.9);sparks(at,[0,3,0],18,1.4);each(14,()=>{const w=upward(.2);bits.throw(plus(at,w,1.5),w.map(k=>k*roll(2,7)),roll(.2,.9),{floor:base,sort:roll(0,.95)});dust(plus(at,w,2),w.map(k=>k*roll(1,4)),roll(1.6,3.6),roll(3,7))})},
   // Earth thrown up along the way she was going, and a hole where she struck.
   dig({at,n,v,way,speed}){
     const S=min(5,.7+v*.13);if(wet(at[0],at[2])){plume(at,S*1.5);noise('plume',at,.9);return}
     quake(at,min(1,.25+v*.035));noise('crash',at,min(1.2,.4+v*.04));if(v>9)noise('rubble',at,.8);light(plus(at,n,1),S*S*22)
     each(9+S*5,()=>{const w=upward(.45);air.puff(plus(at,w,S*.4),w.map((k,i)=>k*roll(2,6)*S**.6+way[i]*speed*roll(.1,.5)),{kind:1,life:roll(1.2,2.6),size:[S*.2,S*roll(.4,1)],drag:1,lift:-3.4,tone:roll(0,.45)})})
     each(10+S*5,()=>{const w=upward(.3);veil(plus(at,w,S*.8),w.map((k,i)=>k*roll(1.4,4.4)*S**.6+way[i]*speed*roll(.05,.4)),S*roll(1.7,3.4)+1,roll(4,9),roll(.05,.6))})
     each(6+S*4,()=>{const w=upward(.4);bits.throw(at,w.map((k,i)=>k*roll(2,6)*S**.5+way[i]*speed*roll(.05,.45)),roll(.12,.5)*S**.4,{floor:base,sort:roll(0,.5)})})
     sparks(at,way.map(k=>k*speed*.3),10+S*4,1.3);waves.spread([at[0],at[1]+.16,at[2]],S*4,.7);if(v>8)crater(town,at,min(4.6,S*.85),'ship')
   },
   // On her belly: sparks under the keel, dust behind her, and the ground torn open where she has been.
   slide({at,way,v,built}){
     if(wet(at[0],at[2]))return;const q=min(1,v/26);quake(at,.1+.22*q);furrow.mark(at,way,2.1+q*1.6,ground);if(built)stain(at,{r:5.6,soot:.24,dust:.8,flat:1})
     each(1+q*3,()=>{const j=roll(-1,1);air.puff([at[0]-way[2]*j*2.6,at[1]+.1,at[2]+way[0]*j*2.6],[way[0]*v*roll(.05,.4)-way[2]*j*5,roll(1.4,4.6)*(.5+q),way[2]*v*roll(.05,.4)+way[0]*j*5],{kind:1,life:roll(.6,1.5),size:[.3,roll(.7,1.7)*(.5+q)],drag:1.4,lift:-4,tone:built?roll(.3,.8):roll(0,.3)})})
     each(1.4+q*3.4,()=>{const w=any();veil(plus(at,[w[0]*3.6,.4,w[2]*3.6]),[way[0]*v*roll(-.05,.2)+w[0]*3.4,roll(.3,1.9),way[2]*v*roll(-.05,.2)+w[2]*3.4],roll(3.6,7.4)*(.5+q*.7),roll(4,9),built?roll(.4,.9):roll(.05,.55))})
     each(1+q*5,()=>{const j=roll(-1.6,1.6);air.puff([at[0]-way[2]*j,at[1]+.15,at[2]+way[0]*j],[-way[0]*v*roll(.1,.5)+roll(-2,2),roll(1,5),-way[2]*v*roll(.1,.5)+roll(-2,2)],{kind:3,life:roll(.4,1.3),size:[.12,.05],drag:.5,lift:-6,heat:roll(.9,1.4)})})
     each(q*1.6,()=>{const w=upward(.4);bits.throw(at,w.map((k,i)=>k*roll(1,4)+way[i]*v*roll(.1,.5)),roll(.12,.45),{floor:base,sort:roll(0,.5)})})
   },
   // On her legs: dust driven out from under her in a ring, more of it off bare ground than off a pad.
   touch({at,power}){
     if(wet(at[0],at[2]))return;const y=ground(at[0],at[2]),paved=hypot(at[0],at[2])<21,q=(.3+power*.5)*(paved?.55:1);quake(at,.1+power*.2)
     each(20+q*26,()=>{const a=roll(0,tau),r=roll(3,8),k=roll(4,10)*(.6+q);veil([at[0]+cos(a)*r,y+.3,at[2]+sin(a)*r],[cos(a)*k,roll(.2,1.4)*q,sin(a)*k],roll(3,6)*(.5+q*.6),roll(2.6,6),paved?roll(.5,.9):roll(.1,.6))})
   },

   crash(e){strikes.touch({...e,power:1.7});const {at}=e,y=base(at[0],at[2]);noise('rubble',at,.8);each(26,()=>{const w=upward(.35);bits.throw([at[0]+w[0]*6,y+.2,at[2]+w[2]*6],w.map(k=>k*roll(2,6)),roll(.14,.5),{floor:base,sort:roll(0,.5)})})},

   // Into the sea. Her hull drives two sheets of water aside, spray hangs over them, and when the
   // hole she made falls shut a column shoots up out of the middle of it.
   splash({at,way,v,sink=4,skips}){
     const S=min(2.1,.45+v*.024+sink*.035)*(skips?.8:1),beam=[-way[2],0,way[0]],from=(f,side,out=1)=>{const e=9.4*sqrt(max(.04,1-((f+2)/13.5)**2))*out;return [at[0]+way[0]*f+beam[0]*side*e,sea+.1,at[2]+way[2]*f+beam[2]*side*e]}
     noise('plume',at,.6+S*.5);if(S>1.1)noise('crash',at,.35+S*.2);quake(at,min(1,.25+S*.35));waves.spread([at[0],sea+.09,at[2]],14+S*17,5+S*2,{water:true});foam.mark(at,way,5+S*2.6,()=>sea)
     each(64*S,()=>{const side=Math.random()<.5?-1:1,f=roll(-11,11),q=roll(.35,1)*S,late=max(0,(4-f)/max(v,12))*roll(.4,1);air.puff(from(f,side),[way[0]*v*roll(.08,.42)+beam[0]*side*q*roll(4,11),q*roll(4.5,12),way[2]*v*roll(.08,.42)+beam[2]*side*q*roll(4,11)],{kind:2,wait:late,life:roll(1.2,2.9),size:[.55*S,roll(1.5,3.6)*S],drag:.42,lift:-5.4,tone:roll(.55,1)})})
     each(40*S,()=>{const side=Math.random()<.5?-1:1,f=roll(-11,12),q=roll(.6,1.3)*S;air.puff(from(f,side),[way[0]*v*roll(.1,.6)+beam[0]*side*q*roll(3,12),q*roll(5,14),way[2]*v*roll(.1,.6)+beam[2]*side*q*roll(3,12)],{kind:2,wait:roll(0,.25),life:roll(1,2.4),size:[.12,.3+.2*S],drag:.2,lift:-6.5,tone:1})})
     each(26*S,()=>{const side=roll(-1,1),f=roll(-10,10);air.puff(plus(from(f,side),[0,roll(.5,3)*S,0]),[way[0]*v*roll(.05,.25)+beam[0]*side*4,roll(.6,3.4)*S,way[2]*v*roll(.05,.25)+beam[2]*side*4],{kind:2.2,wait:roll(.05,.6),life:roll(3.4,7.5),size:[2.2*S,roll(5,9)*S],drag:1.1,lift:-.12,tone:.5})})
     if(!skips)each(30*S,()=>{const a=roll(0,tau),r=roll(0,1.7)*S,late=roll(0,.5);air.puff([at[0]+way[0]*2+cos(a)*r,sea,at[2]+way[2]*2+sin(a)*r],[cos(a)*1.1+way[0]*v*.16,S*roll(6,15)*(1-late),sin(a)*1.1+way[2]*v*.16],{kind:2,wait:.62+late,life:roll(1.6,3.2),size:[.7*S,roll(1.6,3.2)*S],drag:.4,lift:-5.2,tone:roll(.7,1)})})
     bubbles(at,16*S,8)
   },
   // Up out of it again: the sea is lifted with her and falls back.
   surface({at,way,v}){
     const beam=[-way[2],0,way[0]];noise('plume',at,.7);waves.spread([at[0],sea+.09,at[2]],24,5.5,{water:true})
     each(70,()=>{const f=roll(-12,13),b=roll(-1,1)*9.4*sqrt(max(.04,1-(f/14)**2));air.puff([at[0]+way[0]*f+beam[0]*b,sea+roll(0,1.4),at[2]+way[2]*f+beam[2]*b],[way[0]*v*roll(.3,.8)+beam[0]*b*.4,roll(3,8),way[2]*v*roll(.3,.8)+beam[2]*b*.4],{kind:2,life:roll(1,2.3),size:[.5,roll(1.2,3)],drag:.5,lift:-6,tone:roll(.6,1)})})
     each(18,()=>{const f=roll(-12,13),b=roll(-9,9);air.puff([at[0]+way[0]*f+beam[0]*b,sea+1,at[2]+way[2]*f+beam[2]*b],[way[0]*v*.3,roll(.5,2),way[2]*v*.3],{kind:2.2,life:roll(3,6),size:[2,roll(5,8)],drag:1.1,lift:-.1,tone:.5})})
   },
   // Under way in it: her bow turns the water over to both sides and leaves a white road behind.
   wade({at,way,v,sub}){
     const q=min(1.5,v/20),wide=2.4+7*min(1,sub*2.2),beam=[-way[2],0,way[0]];foam.mark(at,way,wide,()=>sea);quake(at,.05+q*.12)
     each(.6+q*7,()=>{const side=Math.random()<.5?-1:1,a=roll(0,1.35),f=cos(a)*wide*1.25,b=side*sin(a)*wide,k=roll(.4,1)*q;air.puff([at[0]+way[0]*f+beam[0]*b,sea+.05,at[2]+way[2]*f+beam[2]*b],[way[0]*v*roll(.3,.75)+beam[0]*side*k*roll(3,8),k*roll(2,6.4),way[2]*v*roll(.3,.75)+beam[2]*side*k*roll(3,8)],{kind:2,life:roll(.7,1.7),size:[.3,roll(.7,2.1)*(.5+q*.6)],drag:.6,lift:-5.6,tone:roll(.5,1)})})
     if(q>.4)each(q*2,()=>{const f=roll(-10,8),b=roll(-1,1)*wide;air.puff([at[0]+way[0]*f+beam[0]*b,sea+.6,at[2]+way[2]*f+beam[2]*b],[way[0]*v*.3,roll(.3,1.6),way[2]*v*.3],{kind:2.2,life:roll(2.4,5),size:[1.6,roll(3.4,6.6)],drag:1.1,lift:-.08,tone:.5})})
   },
   // The end of her: everything that was left aboard goes up at once.
   end({at,way,water}){
     const [x,,z]=at,y=base(x,z);quake(at,1);noise('detonate',at,1.6);noise('blast',at,1.2)
     if(water){plume(at,15);dome([x,sea,z],44,1.3);fireball([x,sea+3,z],6,{dirt:0});return}
     fireball([x,y+2.5,z],10);mushroom([x,y,z],8.5);crater(town,[x,y,z],8,'ship');blast(town,[x,y+2.5,z],440,64,'ship');embers.push({at:[x,y+1,z],r:7,until:clock+75})
     for(let i=0;i<5;i++){const a=roll(0,tau),r=roll(7,17);embers.push({at:[x+cos(a)*r,base(x+cos(a)*r,z+sin(a)*r)+.3,z+sin(a)*r],r:roll(1.2,2.6),until:clock+roll(35,60)})}
     each(90,()=>{const w=upward(.25);bits.throw([x+w[0]*4,y+2,z+w[2]*4],w.map((k,i)=>k*roll(7,24)+way[i]*4),roll(.2,1.1),{floor:base,sort:roll(.6,.95),burnt:roll(0,1)})})
   },
   // What she has shipped runs off her again.
   pour({list,v,left}){for(const at of list)each(.6+left*3.4,()=>{const k=roll(0,1);air.puff([at[0]+roll(-.3,.3),at[1]-k*1.4,at[2]+roll(-.3,.3)],[v[0]*.95,v[1]-1.6-k*4,v[2]*.95],{kind:2,life:roll(.8,1.5),size:[.15,roll(.24,.6)*(.6+left*.6)],drag:.2,lift:-7,tone:1})})}
 }
 // Air going up through the water in strings.
 const bubbles=(at,n,wide)=>each(n,()=>{const w=any();air.puff([at[0]+w[0]*wide,min(sea-.6,at[1]+w[1]*wide*.4),at[2]+w[2]*wide],[w[0],roll(0,1.4),w[2]],{kind:2,life:roll(1,2.6),size:[.16,roll(.3,.95)],drag:1.3,lift:roll(2,4.4),tone:1})})

 // Her own wounds burn and smoke, and the smoke stays behind in the air when she has gone on.
 // It is laid by the distance she covers, so that it is one trail at any speed.
 function trail(list,way,v,dt){
   for(const {at,r,heat} of list.slice(0,4)){
     // Under water it is the air inside her that gets out.
     if(at[1]<sea-.2&&wet(at[0],at[2])){each(dt*(6+r*14),()=>bubbles(at,1,r*.5));continue}
     const thick=.4+.6*heat,gone=v*dt,back=()=>{const k=gone*Math.random();return at.map((c,i)=>c-way[i]*k)}
     // Close behind the wound it is thick and quick; what lasts is wide and slow.
     each(gone*.8*thick+dt*4,()=>{const w=any();air.puff(plus(back(),w,r*.4),way.map((k,i)=>k*v*roll(.35,.6)+w[i]*.6),{life:roll(.7,1.5),size:[.4+r*.5,(1.2+r*1.4)*roll(.7,1.2)],drag:1.4,lift:roll(.6,1.8),heat:roll(0,.3)*heat,tone:roll(.02,.16)})})
     each(gone*.75*thick+dt*2,()=>{const w=any();air.puff(plus(back(),w,r*.6),way.map((k,i)=>k*v*roll(.2,.4)+w[i]*.8),{kind:.2,life:roll(5,10),size:[1.3+r,(4.4+r*3.4)*roll(.7,1.3)],drag:1.3,lift:roll(.4,1.3),tone:roll(.03,.3)})})
     if(heat>.2)each(dt*20*heat,()=>{const w=any();air.puff(plus(at,w,r*.35),way.map((k,i)=>k*v*.75+w[i]*.5),{kind:.4,life:roll(.25,.6),size:[.2+r*.4,.3+r*roll(.5,1.1)],drag:1.6,lift:2.4,heat:roll(.5,.84),tone:.04})})
   }
 }

 // Engines and pieces of the saucer that have come off her, and what they do where they land.
 const parts=castoffs(root,{trail,hit({at,size,roof,wet:under}){
   if(under){plume(at,size*1.1);noise('plume',at,1.1);return}
   fireball(plus(at,[0,size*.25,0]),size*.9,{chunks:1.6});dome(at,size*3.4,.8);noise('detonate',at,1.2);noise('rubble',at,.8);if(!roof)crater(town,at,size*.5,'ship')
   blast(town,plus(at,[0,.6,0]),70+size*24,size*3.4,'ship');embers.push({at:plus(at,[0,.4,0]),r:size*.5,until:clock+60})
 }})

 // Where lightning has gone to ground: a burst of sparks, and steam or a wisp of smoke.
 function struck({at,what,power}){
   light(plus(at,[0,1.5,0]),1700*power);if(what==='water'){each(14,()=>{const a=roll(0,tau),q=roll(1,4);air.puff(at,[cos(a)*q,roll(2,6),sin(a)*q],{kind:2,life:roll(.8,1.6),size:[.2,roll(.8,1.6)],drag:.8,lift:-5,tone:.9})});waves.spread([at[0],sea+.09,at[2]],9,2.4,{water:true});return}
   sparks(at,[0,5,0],26,1.7);each(6,()=>air.puff(plus(at,any(),.4),[roll(-.3,.3),roll(.6,1.6),roll(-.3,.3)],{life:roll(2,4),size:[.4,roll(1.6,2.6)],drag:.8,lift:.7,heat:roll(0,.5),tone:.3,wait:roll(0,.3)}));if(what==='ground'){stain(at,{r:1.6,soot:.8});ablaze(at,1)}
 }

 // What the weapons hit this frame: gunnery.js has already done the damage.
 function hits(events){
   for(const e of events){
     if(e.kind==='rail'){slash(e.from,e.to);continue}if(e.kind==='slug'){slug(e);continue}
     if(e.kind==='beam'){cut(e.at,e.n,{water:e.water,power:e.power});if(e.lot)for(let i=0;i<2;i++)air.puff(plus(e.at,e.n,.12),[0,roll(-.12,0),0],{kind:.4,life:roll(2,3.6),size:[.42,.26],drag:8,heat:1.15,tone:.02});if(!e.lot&&!e.water&&Math.random()<.4){stain(e.at,{r:1.7,soot:.75});ablaze(e.at,1)}continue}
     if(e.water){plume(e.at,e.size*1.15);if(e.power>1.5)dome([e.at[0],sea,e.at[2]],e.size*4,1);noise('plume',e.at,e.by==='torpedo'?1:.7)}
     else{fireball(e.at,e.size,{chunks:e.lot?1.4:1});if(e.lot)glass(e.at,e.n.map(k=>k*5),e.size*9,1.6);if(e.power>1.5)mushroom(e.at,e.size);else if(e.by==='torpedo')dome(e.at,e.size*3.4,.7);noise('detonate',e.at,(e.by==='torpedo'?1.25:.8)*min(1.5,e.power**.3))}
   }
 }

 return {root,near:[air.mesh,waves.mesh,foam.mesh,...domes.map(d=>d.o),...bolt.children,...rays.flatMap(r=>[...r.g.children,r.tip])],air,bits,flash,get town(){return town},get shake(){return shake},get woods(){return woods},
   // How much smoke hangs over the land, from 0 to 1, and how loud the fires are from where the eye is.
   get pall(){return min(1,(alight.length*.55+blaze(woods)*1.6)/17)},
   get roar(){let k=0;for(const f of woods.list)k+=f.heat*min(1,f.r/8)/(1+(max(0,hypot(f.x-eye.x,eye.y-ground(f.x,f.z),f.z-eye.z)-f.r)/26)**2);for(const f of alight.slice(0,40))k+=.4*f.heat*min(1.4,.4+f.size*.2)/(1+(hypot(f.at[0]-eye.x,f.at[1]-eye.y,f.at[2]-eye.z)/24)**2);return min(1,k)},light,struck,fireball,mushroom,dome,glass,slash,plume,sparks,dust,billow,cut,noise,quake,stain,waves,hits,strike:e=>strikes[e.kind]?.(e),trail,drop:parts.take,
   // What the lens must draw after the sky: everything of ours that is lit up and see-through.
   glowing(){const out=[air.mesh,waves.mesh,foam.mesh];for(const d of domes)if(d.o.visible)out.push(d.o);if(bolt.visible)out.push(...bolt.children);for(const s of shots)if(s.g.visible)s.g.traverse(o=>{if(o.isSprite)out.push(o)});for(const r of rays)if(r.g.visible)out.push(...r.g.children,r.tip);return out},
   // Take on the damage done so far to the city of one system.
   visit(where,who,burnt){
     name=where;if(!old.has(name))old.set(name,ruins({...who},burnt));town=old.get(name);occupy(town);falling.clear();embers.length=woods.list.length=0;for(const s of city.sets)s.loose.clear();air.clear();bits.clear();waves.clear();mounds.clear();furrow.clear();foam.clear();parts.clear();city.ash.fill(0)
     for(const b of town.of.values()){show(b.o.id);if(b.gone){const r=max(b.o.w,b.o.d);mounds.pile([b.o.x,b.o.y,b.o.z],b.o.w,b.o.d,b.top,heading+b.o.turn,brick[b.o.style],true);stain([b.o.x,0,b.o.z],{r:r*.9+4,soot:.15,dust:1})}}
     for(const c of town.scars)stain([c.x,0,c.z],{r:c.r*2.4,soot:.9});layBowls();lay=false;sooty=true
   },
   forget(name){name?old.delete(name):old.clear()},
   prepare:renderer=>air.prepare(renderer),
   update(dt,{time,camera,indoors=false,renderer,depth,star,sunk=null,hull,air:at,arms,haze=0,thick=1,still=false,lean=false,wind=null,rain=0,sky=1,flash:lit=0}){
     clock=time;wetting=rain;share=lean?.5:1;eye.copy(camera.position);world.land.updateWorldMatrix(true,false);root.worldToLocal(eye);side.setFromMatrixColumn(camera.matrixWorld,0).applyAxisAngle(up,at.yaw);air.uniforms.murk.value.set(haze?0:.0006*thick,1/150,haze,0);if(wind)air.uniforms.wind.value.set(wind[0],0,wind[1]);flow.value=town.life*(1-.92*town.fled)
     const said=still?[]:step(town,dt);for(const e of said)seenAs[e.kind]?.(e)
     if(!still){for(const [id,b] of falling){if(!b.fall||b.fall.lies&&b.fall.settle>=1)falling.delete(id);else shed(plan().lots[id],b,dt);town.changed.add(id)}burning(dt)}
     if(town.changed.size){for(const id of town.changed)show(id);town.changed.clear()}
     if(lay){lay=false;layBowls()}if(sooty){sooty=false;city.soot.needsUpdate=true;city.stale()}
     for(const d of domes)if(d.o.visible){d.t+=dt/d.life;d.o.visible=d.t<1;d.o.scale.setScalar(max(.1,d.r*(1-(1-d.t)**3)));d.o.material.uniforms.age.value=d.t}
     if(bolt.visible){wake.t+=dt;const k=exp(-wake.t*13);bolt.visible=k>.02;bolt.scale.x=bolt.scale.z=1+wake.t*5;for(const m of bolt.children)m.material.opacity=m.userData.full*k}
     if(!still)parts.update(dt);weapons(arms,dt,hull,at);mounds.update(dt);bits.update();waves.update();air.update(time,camera,world.land,renderer,{depth,star,sky,flash:lit,indoors,sunk})
     flash.power*=exp(-dt*5.5);if(flash.power<.5)flash.power=0;shake*=exp(-dt*2.4)
     return said
   },
   // Sounds whose time has come.
   sounds(){const out=[];for(let i=heard.length;i-->0;)if(heard[i].t<=clock){const h=heard.splice(i,1)[0];if(h.gain>.03)out.push(h)}return out.slice(0,5)}}
}
