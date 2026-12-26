// The manoeuvring thrusters. Each nozzle has a place on the hull and a way its exhaust leaves,
// and the rest follows from that: a flight model asks for a push and a twist, and every nozzle
// that would help burns in proportion. What the pilot sees firing is what is moving the ship.
// Pure arithmetic: jets.js draws it, hearing.js makes it heard, and the tests check the balance.
import {ring,ringAt,trench,drum,pod,mirrored,lifted} from './hullform.js'
import {clamp} from './ship.js'
const {hypot,max,min,abs,PI}=Math,ease=(a,b,rate,dt)=>a+(b-a)*-Math.expm1(-rate*dt)

// [surface, where on it, exhaust, size, part of the hull it goes with]. Starboard; port mirrors it.
const rim=a=>[trench,[a/(2*PI)+.5,.5]],over=(a,v)=>[ring,ringAt(a,v)]
const half=[
 // Lift jets: four under the saucer, two under the keel, two under the engine pods.
 [...over(.78,.8),[.05,-1,-.04],1,'saucer'],[...over(2.24,.8),[.05,-1,.04],1,'saucer'],[drum,[drum.u(4.2),.81],[.05,-1,.03],.86,'keel'],[pod,[pod.u(9.6),.75],[.04,-1,.05],.8,'pod'],
 // The same the other way up, smaller: they push her down.
 [...over(.9,.24),[0,1,0],.42,'saucer'],[...over(2.2,.24),[0,1,0],.42,'saucer'],[pod,[pod.u(9.6),.25],[0,1,0],.4,'pod'],
 // Side jets, at the widest part of the rim and well aft, so that she can slide without turning.
 [...rim(1.34),[1,0,-.03],.58,'saucer'],[...rim(1.8),[1,0,.03],.58,'saucer'],[pod,[pod.u(7.2),0],[1,0,0],.42,'pod'],[pod,[pod.u(11.4),0],[1,0,0],.36,'pod'],
 // Fore and aft, for creeping.
 [...rim(.3),[.08,0,-1],.5,'saucer'],[...rim(2.66),[.05,0,1],.5,'saucer']
]
const lever=8.6
const nozzle=(side,[surface,at,exhaust,size,part])=>{
 const p=lifted(side>0?surface:mirrored(surface),...at,.02),d=exhaust.map((v,i)=>i?v:v*side),n=hypot(...d),out=d.map(v=>v/n),f=out.map(v=>-v)
 const kind=['side','lift','creep'][out.map(abs).indexOf(max(...out.map(abs)))]
 // The turn each one gives about the ship's middle: place crossed with push.
 return {p,out,f,t:[p[1]*f[2]-p[2]*f[1],p[2]*f[0]-p[0]*f[2],p[0]*f[1]-p[1]*f[0]].map(v=>v/lever),size,kind:kind==='lift'&&out[1]>0?'press':kind,part:part==='pod'?(side>0?'starboardPod':'portPod'):part==='keel'?'engineering':side>0?'starboard':'port'}
}
export const nozzles=half.flatMap(h=>[nozzle(1,h),nozzle(-1,h)])
export const thrusterState=()=>({level:new Float32Array(nozzles.length),lift:0,side:0,puff:0,pan:0,rest:0})

// How hard each nozzle burns for a push [starboard, up, aft] and a twist [nose up, bow to port,
// roll to port]. One is all that a nozzle has; they can be overdriven a little.
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
export const burn=(n,push,twist)=>min(1.35,max(0,dot(n.f,push))+max(0,dot(n.t,twist))*.9)
// The whole push that a set of levels gives, for checking that she goes where she is asked to.
export const sum=level=>nozzles.reduce((a,n,i)=>{for(let k=0;k<3;k++){a.push[k]+=n.f[k]*n.size*level[i];a.twist[k]+=n.t[k]*n.size*level[i]}return a},{push:[0,0,0],twist:[0,0,0]})

// What the ship is asking of them right now, whichever way she is being flown.
const none=[0,0,0]
export function demand(s,p){
 const a=p.air,m=p.motion,d=p.sail
 if(p.landed||p.docked||s.perish)return {push:none,twist:none}
 if(p.airborne&&!p.trip)return {push:[a.push.x/4,a.lifting,-a.push.z/4.6],twist:a.hover?[0,a.twist*2.1,0]:[0,0,0]}
 if(d?.push&&p.trip)return {push:[d.push.x/3.4,d.push.y/3.4,d.push.z/3.4],twist:[0,-d.push.turn*1.6,0]}
 if(p.trip)return {push:none,twist:none}
 return {push:[m.push.x/4,m.push.y/4,-m.push.z/4],twist:[-m.twist.nod*.8,-m.twist.turn*.8,0]}
}
// One frame: gas takes a moment to build and to die away. Jets on a part that is gone stay dark.
export function work(q,s,p,dt){
 const {push,twist}=demand(s,p),power=s.hp.drive>8?1:0;let lift=0,side=0,rising=0,lifts=0,pan=0
 nozzles.forEach((n,i)=>{
   const want=s.frame.shed[n.part]||!power?0:burn(n,push,twist),was=q.level[i],now=q.level[i]=ease(was,want<.05?0:want,want>was?13:5.5,dt)
   if(n.kind==='lift'){lift+=now;lifts++}else{side=max(side,now);if(want>.3&&was<.12&&want>rising){rising=want;pan=n.p[0]/12}}
 })
 q.lift=lift/lifts;q.side=side
 // A new burst from a cold nozzle is heard; a steady one is not heard starting again and again.
 q.rest=max(0,q.rest-dt);q.puff=0
 if(rising&&!q.rest){q.puff=clamp(rising,0,1);q.pan=pan;q.rest=.28}
 return q
}
