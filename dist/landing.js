// Setting her down in steps, on thrusters. Each row says how the crew flies the step, how low the
// lever may take her while it lasts, and what has to be true before the next one begins. The crew
// flies a step when the captain says so; a captain who would rather fly it by hand just does, and
// it counts the same. Pure state and arithmetic, so the tests can land with it.
import {clamp} from './ship.js'
import {guide,pad} from './glide.js'
import {ground,over,sites} from './world.js'
import {open} from './capital.js'
import {sea} from './aero.js'
const {hypot,abs,sin,cos,atan2,max,min}=Math,wrap=x=>atan2(sin(x),cos(x))

// Sideways and fore-and-aft thrust that brings her over a mark and stops her there.
export function station(a,g,square=true){
 const near=clamp(a.agl/26,.34,1)
 return {hover:true,ahead:clamp(clamp(g.forth*.36,-4.5,9)/(13*near),-1,1),x:clamp(clamp(g.side*.36,-5.5,5.5)/(10*near),-1,1),rudder:square?clamp(wrap(a.yaw)*1.5,-1,1):0}
}
const still=a=>hypot(a.v,a.slip)<.7&&abs(a.vh)<.55
const height=(a,h)=>clamp((h-a.agl)*.2,-.7,.5)
export const holdAt=13                                      // seventy-eight metres
// How high above the ground under her she has to be to pass whatever stands on the way to the mark.
export function tallest(a,g){
 const c=cos(a.yaw),k=sin(a.yaw),dx=g.side*c-g.forth*k,dz=-g.side*k-g.forth*c,r=hypot(dx,dz)||1,x=dx/r,z=dz/r;let top=0
 // She may be going sideways, so it is her length that has to pass, not her width.
 for(const f of [-13,-6,0,7,14,22,31,42,54])for(const s of [-15,-7.5,0,7.5,15]){const q=min(f,r+14);top=max(top,over(a.x+x*q-z*s,a.z+z*q+x*s))}
 return top-ground(a.x,a.z)
}
// Up first, then across.
const across=(a,g)=>{const top=tallest(a,g),want=max(holdAt,top>holdAt-9?top+9:0),s=station(a,g,false),k=clamp(1-(want-a.agl)/12,0,1);return {...s,ahead:s.ahead*k,x:s.x*k,lift:height(a,want)}}
const down=(id,metres)=>({id,name:'Down to '+metres+' m',order:'Down to '+metres+' m',call:metres+' metres',to:metres/6,low:metres/6-.35,done:a=>a.agl<metres/6+.6&&still(a),fly:(a,g)=>({...station(a,g),lift:height(a,metres/6)})})
export const steps=[
 {id:'over',name:'Over the mark',order:'Over the mark',call:'Side thrusters',to:holdAt,low:8,done:(a,g)=>g.r<2&&still(a),fly:across},
 {id:'line',name:'Come into line',order:'Come into line',call:'Turning into line',to:holdAt,low:8,skip:l=>l.site.free,done:a=>abs(wrap(a.yaw))<.05&&abs(a.turn)<.05,fly:(a,g)=>({...station(a,g),lift:height(a,holdAt)})},
 {id:'gear',name:'Landing gear',order:'Lower the gear',call:'Gear coming down',low:5,skip:l=>l.site.wet,done:a=>a.gear>.98,fly:(a,g)=>({...station(a,g),lift:0,gear:true})},
 down('thirty',30),down('ten',10),
 {id:'down',name:'Touchdown',order:'Set her down',call:'Setting her down',to:0,low:-99,done:()=>false,fly:(a,g)=>({...station(a,g),lift:-.42})}
]
// The steps this landing needs, and where it is among them.
export const list=l=>steps.filter(o=>!o.skip?.(l))
export const current=l=>list(l)[l.at]
export const progress=l=>({at:l.at+1,of:list(l).length,step:current(l)})

// How far the ground under her legs is out of level, in units.
export function tilt(x,z,r=5.5){
 let low=1e9,high=-1e9;for(let i=0;i<=8;i++){const q=i*Math.PI/4,k=i<8?r:0,h=ground(x+cos(q)*k,z+sin(q)*k);low=min(low,h);high=max(high,h)}
 return high-low
}
export const steepest=1.7
// Where to put her down from here: the pad, the city's port or the mission's mark when it is
// close, open water under her, or the most level ground nearby with nothing standing on it.
export function place(a,marks=[pad]){
 const near=[...marks,sites.skyport].map(m=>({...m,far:hypot(m.x-a.x,m.z-a.z)})).filter(m=>m.far<90).sort((p,q)=>p.far-q.far)[0]
 if(near)return near
 let best=null
 for(let i=0;i<170;i++){
   const q=i*2.4,r=5*Math.sqrt(i),x=a.x+cos(q)*r,z=a.z+sin(q)*r,h=ground(x,z),wet=h<sea-.5
   if(wet&&h>sea-7||!open(x,z,15))continue                 // too shallow to float her, or built on
   const out=wet?0:tilt(x,z),cost=out*9+r*.2
   if((wet||out<steepest)&&(!best||cost<best.cost))best={name:wet?'Open water':'Level ground',x,z,h:max(h,wet?sea:h),r:12,free:true,wet,cost}
 }
 return best||sites.skyport                                 // nowhere among these towers
}
export const begin=site=>({site,at:0,go:false,all:false,t:0,flown:false,called:-1})

// One step of time. `hand` is whether the captain is flying; the answer is what the thrusters
// should do, or nothing when they are the captain's. `events` collects what was said and done.
export function run(l,a,hand,dt,events=[]){
 l.t+=dt
 const g=guide(a,l.site)
 if(hand){if(l.go){l.go=l.all=false;events.push('hand')}l.flown=true}
 let step=current(l)
 while(step.done(a,g)&&l.at<list(l).length-1){
   l.at++;l.go=l.all;l.t=0;step=current(l);events.push('step')
 }
 if(l.go&&l.called!==l.at){l.called=l.at;events.push('call')}
 return l.go?step.fly(a,g):null
}
// The lever cannot take her below the height of the step she is on.
export const floor=(l,a,lift)=>lift<0?max(lift,clamp((current(l).low-a.agl)*.5,-1,.3)):lift
