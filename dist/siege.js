// Damage to the world outside, as it looks and sounds. ruin.js decides what falls and what burns;
// this draws it: it moves falling floors, throws smoke, dust and chunks, lays craters and heaps,
// and keeps a list of sounds that arrive when they would have travelled this far.
import {T,V,group,mesh,halo,lit,cyl,ink,silver} from './art.js'
import {plan,turn as heading,toTown,without} from './capital.js'
import {ruins,occupy,step,fires,harmOf,fallingOf,pose,craters} from './ruin.js'
import {matrixOf,lookOf} from './downtown.js'
import {view,shared} from './masonry.js'
import {smoke} from './smoke.js'
import {chunks,rings,bowls,heaps} from './debris.js'
import {ground} from './world.js'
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
 const root=group(world.land),air=smoke(root),bits=chunks(root),waves=rings(root),holes=bowls(root,craters),mounds=heaps(root),{city}=world
 for(let i=0;i<craters;i++)shared.scars.value[i]=new T.Vector4()
 const flash={at:V(),power:0},heard=[],falling=new Map(),old=new Map();let town=ruins(),name='',clock=0,share=1,shake=0,sooty=false;const eye=V(),side=V()
 // How far something is from the eye decides how loud it is and when it is heard.
 const noise=(name,at,gain=1)=>{const d=hypot(at[0]-eye.x,at[1]-eye.y,at[2]-eye.z);heard.push({t:clock+min(4,d/faster),name,gain:gain*min(1,1.6/(1+d/70)),pan:max(-.9,min(.9,((at[0]-eye.x)*side.x+(at[2]-eye.z)*side.z)/max(8,d)))})}
 const quake=(at,power)=>{const d=hypot(at[0]-eye.x,at[1]-eye.y,at[2]-eye.z);shake=max(shake,min(1,power/(1+(d/45)**2)))}
 const light=(at,power)=>{if(power>flash.power){flash.at.set(...at);flash.power=power}}
 const many=n=>{n*=share;return floor(n)+(Math.random()<n%1)},base=(x,z)=>max(sea,ground(x,z)),wet=(x,z)=>ground(x,z)<sea-.4
 const each=(n,f)=>{for(let i=many(n);i>0;i--)f()}

 // ---- Recipes. `S` is about the radius of the fire.
 function fireball(at,S,{chunks:solid=1,dirt=1}={}){
   const floor0=base(at[0],at[2]),low=at[1]-floor0<S*1.2
   light(plus(at,[0,S*.5,0]),S*S*95);quake(at,S*.22)
   air.puff(at,[0,0,0],{life:.16,size:[S*3.4,S*4.4],heat:1.7,drag:3,tone:1})
   each(13+S*2.2,()=>{const v=low?upward(.18):any(),q=roll(1.2,3.1)*S;air.puff(plus(at,v,S*.25),v.map(k=>k*q),{life:roll(1.5,3.3),size:[S*roll(.55,.9),S*roll(1.2,2)],drag:3.4,lift:1+S*.55,heat:roll(.95,1.3),tone:roll(.02,.14)})})
   each(7+S,()=>{const v=upward(.4),q=roll(.5,1.5)*S;air.puff(plus(at,v,S*.5),v.map(k=>k*q),{wait:roll(.1,.5),life:roll(6,11),size:[S*roll(.8,1.1),S*roll(2.1,3.4)],drag:1.1,lift:roll(2,3.6),heat:.42,tone:roll(.05,.2)})})
   if(low&&dirt){
     // Earth and dust go out in fingers, and a skirt of dust runs along the ground.
     each(9,()=>{const v=upward(.55),q=roll(2.6,5.4)*S**.8;each(5,()=>{const k=roll(.25,1);air.puff(at,v.map(w=>w*q*k),{kind:1,life:roll(1.6,3),size:[S*.16,S*roll(.5,.95)*k],drag:.9,lift:-3.4,tone:roll(0,.4)})})})
     each(12+S*2,()=>{const a=roll(0,tau),q=roll(2.2,4.4)*S;air.puff([at[0]+cos(a)*S*.5,floor0+S*.18,at[2]+sin(a)*S*.5],[cos(a)*q,roll(0,.7),sin(a)*q],{kind:1,life:roll(3.5,7),size:[S*.4,S*roll(1.1,1.9)],drag:2.1,lift:.25,tone:roll(.1,.7)})})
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
 const sparks=(at,v,n,q=1)=>each(n,()=>{const w=any();air.puff(at,v.map((k,i)=>k+w[i]*roll(1,5)*q),{kind:3,life:roll(.35,1.2),size:[.1,.04],drag:.5,lift:-5.5,heat:roll(.8,1.3)})})
 const dust=(at,v,size,life,tone=.6)=>air.puff(at,v,{kind:1,life,size:[size*.4,size],drag:1.1,lift:.22,tone})
 // Dust rolling out through the streets from under something that is coming down.
 function billow([x,y,z],w,n,speed,size){each(n,()=>{const a=roll(0,tau),q=roll(.6,1.25)*speed;air.puff([x+cos(a)*w*.55,y+size*.12,z+sin(a)*w*.55],[cos(a)*q,roll(.1,1.1),sin(a)*q],{kind:1,life:roll(8,17),size:[size*.35,size*roll(.9,1.7)],drag:roll(.55,.95),lift:roll(.08,.42),tone:roll(.3,.9)})})}

 // ---- The state of the town, and what its events look like
 function stain([x,,z],{r,soot=0,dust:grey=0}){
   const n=256,a=city.ash,[u,v]=toTown(x,z),cu=(u-view.u)/view.w*n,cv=(v-view.v)/view.d*n,ru=r/view.w*n,rv=r/view.d*n
   for(let j=max(0,floor(cv-rv));j<=min(n-1,ceil(cv+rv));j++)for(let i=max(0,floor(cu-ru));i<=min(n-1,ceil(cu+ru));i++){const d=hypot((i+.5-cu)/ru,(j+.5-cv)/rv);if(d>1)continue;const k=(j*n+i)*4,f=1-d*d;a[k]=max(a[k],255*soot*f);a[k+1]=max(a[k+1],255*grey*f)}
   sooty=true
 }
 const seenAs={
   stain:e=>stain(e.at,e),
   blast:e=>{fireball(e.at,e.fuel?4.6:3);noise('detonate',e.at,1)},
   ignite:e=>{each(6,()=>air.puff(plus(e.at,any(),.4),[roll(-1,1),2.4,roll(-1,1)],{kind:.4,life:roll(.5,1.1),size:[.4,1.3+e.size],heat:roll(.6,.9),drag:1.6,lift:5,tone:.05}))},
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
     if(v>.25)billow(without(o,0,0,0),r,n*.8*v,4+f.v*.7,r*.55+1.6);each(n*.35*v,()=>{const p=without(o,roll(-.5,.5)*o.w,b.top,roll(-.5,.5)*o.d),w=any();bits.throw(p,[w[0]*5,roll(0,3),w[2]*5],roll(.15,.6),{floor:base})})}
   else if(!f.lies){each(n*1.4,()=>{const p=pose(b,[roll(-.5,.5)*o.w,f.at+roll(0,.12)*f.len,roll(-.5,.5)*o.d]);dust(p,[roll(-1,1),roll(-1,.5),roll(-1,1)],r*roll(.3,.8),roll(3,7),roll(.3,.9))});each(n*.5,()=>{const p=pose(b,[roll(-.5,.5)*o.w,f.at+roll(0,1)*f.len,roll(-.5,.5)*o.d]);bits.throw(p,[roll(-2,2),roll(-1,1.5),roll(-2,2)],roll(.12,.55),{floor:base})})}
 }
 let owed=0
 function burning(dt){
   for(let i=embers.length;i-->0;){const e=embers[i],left=(e.until-clock)/(26+e.r*7);if(left<=0){embers.splice(i,1);continue}
     each(dt*(1.2+e.r*.7)*left,()=>{const a=roll(0,tau),q=roll(0,.75)*e.r;air.puff([e.at[0]+cos(a)*q,e.at[1]-e.r*.2,e.at[2]+sin(a)*q],[roll(-.3,.3),roll(.6,1.4),roll(-.3,.3)],{life:roll(5,10),size:[e.r*.35,e.r*roll(1,1.9)],drag:.9,lift:roll(1,1.8),heat:roll(0,.2)*left,tone:roll(.12,.5)})})}
   // Only the fires nearest the eye are drawn in full; far ones share a slower beat.
   const list=[...fires(town)].map(f=>({...f,d:hypot(f.at[0]-eye.x,f.at[1]-eye.y,f.at[2]-eye.z)})).sort((a,b)=>a.d-b.d).slice(0,26);owed+=dt;if(owed<.05)return;const t=owed;owed=0
   for(const {at,size,heat,d} of list){const near=d<150?1:.45,s=.5+size*.8
     each(t*13*heat*near,()=>{const v=any();air.puff(plus(at,v,size*roll(.2,.8)),[v[0]*.6,roll(1.4,3.4),v[2]*.6],{kind:.4,life:roll(.45,1),size:[s*.4,s*roll(.45,.95)],drag:1.2,lift:5,heat:roll(.5,.82),tone:.04})})
     each(t*(2.2+heat*1.9)*near,()=>air.puff(plus(at,[roll(-.4,.4)*size,size*.5,roll(-.4,.4)*size],1),[roll(-.4,.4),roll(1,2.4),roll(-.4,.4)],{life:roll(9,17),size:[s*roll(.8,1.2),s*roll(3.6,6.4)],drag:.8,lift:roll(1.8,2.9),heat:roll(.1,.34),tone:roll(.02,.16)}))}
 }

 // ---- Weapons: what gunnery.js has in the air
 const shots=Array.from({length:14},()=>{const g=group(root),torpedo=group(g),missile=group(g);cyl(missile,silver,0,0,0,.09,.09,1,10,PI/2);cyl(missile,ink,0,0,-.6,.01,.09,.28,10,-PI/2);halo(missile,0,0,.62,1.6,1.6,0xffb054);halo(torpedo,0,0,0,4.6,4.6,0xff9a40);halo(torpedo,0,0,0,1.5,1.5,0xfff2dc);g.visible=false;return {g,torpedo,missile,last:null}})
 const glow=[[0xffffff,.05,1],[0x8fd4ff,.13,.5],[0x3f9dff,.36,.16]],rays=[0,1].map(()=>{const g=group(root);for(const [c,r,a] of glow)mesh(g,new T.CylinderGeometry(r,r,1,10,1,true),lit(c,{transparent:true,opacity:a,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide}));const tip=halo(root,0,0,0,4,4,0xaee0ff);g.visible=tip.visible=false;for(const o of g.children)o.frustumCulled=false;return {g,tip}})
 const a=V(),b=V(),d=V()
 // A gun port over the land, from the hull as it is drawn this frame. From the bridge they are under the deck, so the beams rise into the picture from below it.
 function muzzle(i,hull,flight){const k=cos(flight.yaw),n=sin(flight.yaw);if(!hull.visible)return a.set(flight.x+(i?4.5:-4.5)*k-3*n,flight.h+3.6,flight.z-(i?4.5:-4.5)*n-3*k);b.set(...hardpoints.guns[i]).applyQuaternion(hull.quaternion);return a.set(flight.x+b.x*k+b.z*n,b.y+hull.position.y,flight.z-b.x*n+b.z*k)}
 function weapons(w,dt,hull,flight){
   shots.forEach((o,i)=>{const r=w?.rounds[i];o.g.visible=!!r;if(!r){o.last=null;return}
     o.torpedo.visible=r.kind==='torpedo';o.missile.visible=!o.torpedo.visible;o.g.position.set(...r.p);o.g.quaternion.setFromUnitVectors(a.set(0,0,-1),b.set(...r.v).normalize());if(o.torpedo.visible)o.torpedo.scale.setScalar(1+.12*sin(clock*47+i))
     if(o.last){const gone=hypot(...r.p.map((v,k)=>v-o.last[k])),gap=o.torpedo.visible?.9:1,n=min(24,floor(gone/gap));for(let k=0;k<n;k++){const p=mix(o.last,r.p,(k+1)/n);const wait=-dt*(1-(k+1)/n);o.torpedo.visible?air.puff(p,[0,0,0],{wait,life:.45,size:[1.2,.3],heat:1,tone:.4}):(air.puff(p,r.v.map(q=>-q*.12),{wait,kind:.4,life:roll(2,4.4),size:[.75,roll(1.5,2.5)],drag:1.6,lift:.25,tone:.8}),air.puff(p,r.v.map(q=>q*.6),{wait,kind:.4,life:.09,size:[.5,.3],heat:.9,tone:.5}))}if(n)o.last=[...r.p]}else o.last=[...r.p]})
   rays.forEach((r,i)=>{const on=w?.beam>.02&&w.hit;r.g.visible=r.tip.visible=!!on;if(!on)return
     muzzle(i,hull,flight);b.set(...w.hit.at);d.subVectors(b,a);const l=d.length(),k=w.beam*(.86+.14*sin(clock*83+i*2));r.g.position.addVectors(a,b).multiplyScalar(.5);r.g.quaternion.setFromUnitVectors(up,d.normalize());r.g.scale.set(k,l,k);r.tip.position.copy(b).addScaledVector(d,-.4);r.tip.material.opacity=k;r.tip.scale.setScalar(5*k)})
 }
 function cut(at,n,{water=false,power=1}={}){
   if(water){each(2,()=>air.puff([at[0]+roll(-.5,.5),sea+.2,at[2]+roll(-.5,.5)],[roll(-1,1),roll(2,5),roll(-1,1)],{kind:2,life:roll(1.4,3),size:[.5,roll(1.6,3)],drag:1.2,lift:1.4,tone:1}));return}
   sparks(at,n.map(k=>k*5),4,power);each(1.6,()=>air.puff(plus(at,n,.3),n.map(k=>k*2+roll(-.6,.6)),{life:roll(1,2.4),size:[.4,roll(1.2,2.4)],drag:1.4,lift:2.4,heat:.95,tone:.1}));light(plus(at,n,1.5),150)
 }

 // What the weapons hit this frame: gunnery.js has already done the damage.
 function hits(events){
   for(const e of events){
     if(e.kind==='beam'){cut(e.at,e.n,{water:e.water});if(!e.lot&&!e.water&&Math.random()<.4)stain(e.at,{r:1.7,soot:.75});continue}
     if(e.water){plume(e.at,e.size*1.15);noise('plume',e.at,e.by==='torpedo'?1:.7)}
     else{fireball(e.at,e.size,{chunks:e.lot?1.4:1});noise('detonate',e.at,e.by==='torpedo'?1.25:.8)}
   }
 }

 return {root,near:[air.mesh,waves.mesh,...rays.flatMap(r=>[...r.g.children,r.tip])],air,bits,flash,get town(){return town},get shake(){return shake},fireball,plume,sparks,dust,billow,cut,noise,quake,stain,waves,hits,
   // What the lens must draw after the sky: everything of ours that is lit up and see-through.
   glowing(){const out=[air.mesh,waves.mesh];for(const s of shots)if(s.g.visible)s.g.traverse(o=>{if(o.isSprite)out.push(o)});for(const r of rays)if(r.g.visible)out.push(...r.g.children,r.tip);return out},
   // Take on the damage done so far to the city of one system.
   visit(where,who,burnt){
     name=where;if(!old.has(name))old.set(name,ruins({...who},burnt));town=old.get(name);occupy(town);falling.clear();embers.length=0;for(const s of city.sets)s.loose.clear();air.clear();bits.clear();waves.clear();mounds.clear();city.ash.fill(0)
     for(const b of town.of.values()){show(b.o.id);if(b.gone){const r=max(b.o.w,b.o.d);mounds.pile([b.o.x,b.o.y,b.o.z],b.o.w,b.o.d,b.top,heading+b.o.turn,brick[b.o.style],true);stain([b.o.x,0,b.o.z],{r:r*.9+4,soot:.15,dust:1})}}
     for(const c of town.scars)stain([c.x,0,c.z],{r:c.r*2.4,soot:.9});layBowls();lay=false;sooty=true
   },
   forget(name){name?old.delete(name):old.clear()},
   update(dt,{time,camera,renderer,depth,star,hull,air:at,arms,haze=0,still=false,lean=false}){
     clock=time;share=lean?.5:1;eye.copy(camera.position);world.land.updateWorldMatrix(true,false);root.worldToLocal(eye);side.setFromMatrixColumn(camera.matrixWorld,0).applyAxisAngle(up,at.yaw);air.uniforms.murk.value.set(haze?0:.0006,1/150,haze,0);flow.value=town.life*(1-.92*town.fled)
     const said=still?[]:step(town,dt);for(const e of said)seenAs[e.kind]?.(e)
     if(!still){for(const [id,b] of falling){if(!b.fall||b.fall.lies&&b.fall.settle>=1)falling.delete(id);else shed(plan().lots[id],b,dt);town.changed.add(id)}burning(dt)}
     if(town.changed.size){for(const id of town.changed)show(id);town.changed.clear()}
     if(lay){lay=false;layBowls()}if(sooty){sooty=false;city.soot.needsUpdate=true;city.stale()}
     weapons(arms,dt,hull,at);mounds.update(dt);bits.update();waves.update();air.update(time,camera,world.land,renderer,{depth,star})
     flash.power*=exp(-dt*5.5);if(flash.power<.5)flash.power=0;shake*=exp(-dt*2.4)
     return said
   },
   // Sounds whose time has come.
   sounds(){const out=[];for(let i=heard.length;i-->0;)if(heard[i].t<=clock){const h=heard.splice(i,1)[0];if(h.gain>.03)out.push(h)}return out.slice(0,5)}}
}
