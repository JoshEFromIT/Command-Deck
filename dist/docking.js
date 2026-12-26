// The docking computer. It flies the ship down the lane, through the gate and alongside, and
// it accepts the captain's hands at any point: the lane is a corridor, not a rail. Pure state
// and arithmetic; positions are in the station's frame (see concord.js), headings in radians
// off the lane.
import {lane,berth,gate} from './concord.js'
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v)),ease=(a,b,rate,dt)=>a+(b-a)*-Math.expm1(-rate*dt)
const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)}

export const outerMark=1180,brake=2.6      // where control takes the ship, and how hard she brakes
export const stages=['Approach','Gate','Harbour','Alongside','Clamps','Boarding bridge','Pressure','Docked']
export function begin(z=outerMark,manual=false){
 return {way:'in',x:0,y:0,z,vx:0,vy:0,push:{x:0,y:0,z:0,turn:0},v:70,yaw:0,roll:0,nose:0,manual,stage:0,clamp:0,bridge:0,seal:0,t:0,off:0,done:false,scrape:0}
}
export function moored(){return {...begin(berth[2]),x:berth[0],y:berth[1],v:0,stage:7,clamp:1,bridge:1,seal:1,done:true}}
// `push` is what her thrusters are doing, read back from how she really moved: across, up, and along.
function feel(d,was,dt){
 const h=heading(d),c=Math.cos(h),k=Math.sin(h),v=[d.x-was[0],d.y-was[1],d.z-was[2],h-was[3]].map(q=>q/dt),w=d.moved||v,a=v.map((q,i)=>(q-w[i])/dt)
 const q=d.push,most=6,to=[a[0]*c+a[2]*k,a[1],-a[0]*k+a[2]*c,a[3]*4];d.moved=v
 if(d.v>34)to[2]=0                                          // the main engines see to that
 ;['x','y','z','turn'].forEach((n,i)=>q[n]=ease(q[n],clamp(to[i],-most,most),4,dt))
}
export function cast(){return {...moored(),way:'out',done:false,stage:6}}

// The most she may carry at each point on the way in, so that she stops exactly at the berth.
export function limit(z){
 const togo=Math.max(0,z-berth[2]),stop=Math.sqrt(2*brake*togo)
 const inside=z<gate.front+30?28:z<gate.front+320?28+(z-gate.front-30)*.24:98
 return Math.min(98,inside,stop)
}
// How far off the centreline a hull can go before something touches it.
export const room=z=>z>gate.front+90?120:z>gate.back-10?14:z>330?60:z>berth[2]+30?26:9

function inbound(d,{x=0,y=0,throttle=.8},dt,events){
 const [cx,cy]=lane(d.z),togo=d.z-berth[2],top=limit(d.z)
 if(d.stage<3){
   const want=d.manual?Math.min(top*1.35,throttle*98):top
   // The harbour tractor holds her to the braking curve near the pier, whoever is flying.
   d.v=ease(d.v,togo<70?Math.min(want,top):want,togo<70?6:1.3,dt)
   if(d.manual&&togo<70&&d.v<1.6)d.v=Math.min(1.6,Math.max(.4,togo*.4))
   if(!d.manual)d.v=Math.max(d.v,Math.min(1.1,togo*.9+.12))
   d.z=Math.max(berth[2],d.z-d.v*dt)
   const [nx,ny]=lane(d.z),slide=[(nx-cx)/Math.max(dt,1e-6),(ny-cy)/Math.max(dt,1e-6)]
   // Hands on: sideways thrusters, with a gentle pull back to the centre. Hands off: a firm one.
   const hold=d.manual?.35:1.6,push=9+d.v*.12
   d.vx=ease(d.vx,d.manual?x*push:0,1.8,dt);d.vy=ease(d.vy,d.manual?y*push:0,1.8,dt)
   const ox=(d.x-cx+d.vx*dt)*Math.exp(-hold*dt*(d.manual&&Math.abs(x)>.05?.2:1)),oy=(d.y-cy+d.vy*dt)*Math.exp(-hold*dt*(d.manual&&Math.abs(y)>.05?.2:1))
   const far=Math.hypot(ox,oy),most=room(d.z);let k=1
   if(far>most){
     k=most/far;const speed=Math.hypot(d.vx,d.vy)+d.v*.25
     if(d.scrape<=0&&d.z<gate.front+60){events.push({kind:'scrape',power:clamp(speed/30,.1,1)});d.scrape=1.2}
     d.vx*=-.4;d.vy*=-.4
   }
   d.x=nx+ox*k;d.y=ny+oy*k;d.off=Math.hypot(ox*k,oy*k)
   d.yaw=ease(d.yaw,clamp(-(slide[0]+d.vx)*.022,-.22,.22),1.8,dt);d.roll=ease(d.roll,clamp(-(slide[0]*.3+d.vx)*.022,-.3,.3),1.8,dt);d.nose=ease(d.nose,clamp((slide[1]*.4+d.vy)*.014,-.12,.12),1.8,dt)
   d.stage=d.z>gate.front?0:d.z>gate.back?1:togo>.05?2:3
 }else{
   d.x=ease(d.x,berth[0],1.1,dt);d.y=ease(d.y,berth[1],1.1,dt);d.off=Math.hypot(d.x-berth[0],d.y-berth[1])
   for(const k of ['yaw','roll','nose'])d[k]=ease(d[k],0,1.6,dt)
   if(d.stage===3&&d.off<.06&&Math.abs(d.yaw)<.01)d.stage=4
   else if(d.stage===4&&(d.clamp=Math.min(1,d.clamp+dt/3.2))===1)d.stage=5
   else if(d.stage===5&&(d.bridge=Math.min(1,d.bridge+dt/2.8))===1)d.stage=6
   else if(d.stage===6&&(d.seal=Math.min(1,d.seal+dt/1.6))===1){d.stage=7;d.done=true}
 }
}
// Out again: everything lets go, she slides clear of the pier, turns about in the basin and
// leaves by the gate. `turn` runs from 0 to 1 as the bow comes round.
function outbound(d,dt){
 if(d.seal>0)d.seal=Math.max(0,d.seal-dt/1.1)
 else if(d.bridge>0){d.stage=5;d.bridge=Math.max(0,d.bridge-dt/1.8)}
 else if(d.clamp>0){d.stage=4;d.clamp=Math.max(0,d.clamp-dt/2)}
 else{
   d.gone=(d.gone||0)+dt;d.stage=d.z>gate.front?0:d.z>gate.back?1:2
   const clear=smooth(d.gone/6);d.turn=smooth((d.gone-3.2)/7.5)
   const [cx,cy]=lane(d.z),basin=[berth[0]-26,berth[1]+8],q=smooth((d.z-berth[2]-20)/150)
   d.v=ease(d.v,d.gone<7?0:Math.min(d.z>gate.front?90:32,4+(d.gone-7)*3.2),1.1,dt);d.z+=d.v*dt
   d.x=(berth[0]+(basin[0]-berth[0])*clear)*(1-q)+cx*q;d.y=(berth[1]+(basin[1]-berth[1])*clear)*(1-q)+cy*q
   d.roll=.09*Math.sin(d.turn*Math.PI);if(d.z>gate.front+190){d.done=true}
 }
}
// One step. `stick` is {x,y,throttle}: x to starboard, y up. Returns what happened.
export function sail(d,stick,dt){
 const events=[],was=d.stage;d.scrape=Math.max(0,d.scrape-dt)
 for(let left=dt;left>1e-9&&!d.done;left-=1/30){const h=Math.min(left,1/30);const at=[d.x,d.y,d.z,heading(d)];d.t+=h;d.way==='in'?inbound(d,stick,h,events):outbound(d,h);feel(d,at,h)}
 if(d.stage!==was)events.push({kind:'stage',stage:d.stage})
 return events
}
// Bow of the ship off the lane, in the station's frame: 0 looks down the lane, pi back out.
export const heading=d=>d.yaw+(d.way==='out'?(d.turn||0)*Math.PI:0)
// How much of the trip is behind us, for a progress bar.
export function progress(d){
 if(d.way==='in')return clamp(d.stage<3?.8*(1-(d.z-berth[2])/(outerMark-berth[2])):.8+.05*(d.stage>3)+.06*d.clamp+.05*d.bridge+.04*d.seal,0,1)
 return clamp(.12*(3-d.clamp-d.bridge-d.seal)/3+.88*(d.z-berth[2])/(gate.front+190-berth[2]),0,1)
}
