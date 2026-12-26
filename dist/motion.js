import {clamp} from './ship.js'
import {airspeed,top} from './helm.js'
export const ease=(a,b,rate,dt)=>a+(b-a)*(-Math.expm1(-rate*dt))
const loop=x=>Math.atan2(Math.sin(x),Math.cos(x))
export function smooth5(x){x=clamp(x,0,1);return x*x*x*(10+x*(-15+6*x))}
export const orbitHeight=top
export const skyState=()=>({x:0,z:0,yaw:0,h:0,bank:0,bound:false,turn:0,vh:0,entry:false,trim:0,lift:0,v:null,heat:0,g:0})
export function motionState(p){
 return {target:0,bank:0,pitch:0,turn:0,nod:0,az:p.orbit,el:p.elev,distance:1,frame:0,angle:0,focus:0,surge:0}
}
// Damped angular rates preserve momentum across stick releases. Integrate bounded
// substeps so low frame rates do not amplify banking or turn rate.
export function flySpace(p,s,ctrl,dt){
 const m=p.motion,steps=Math.max(1,Math.ceil(dt*60)),step=dt/steps
 for(let i=0;i<steps;i++){
   m.turn=ease(m.turn,(ctrl.x||0)*p.sens,3.7,step)
   m.nod=ease(m.nod,(ctrl.y||0)*p.sens,3.55,step)
   s.bearing+=(m.turn*.74+s.speedNow*.000066)*step
   s.angle=clamp(s.angle+m.nod*step*.64,-1.4,1.4)
 }
}
export function cruise(p,s,ctrl,dt,terrain=()=>0){
 const a=p.air,steps=Math.max(1,Math.ceil(dt*60)),step=dt/steps
 const x=ctrl.x||0,y=ctrl.y||0
 const commanded=s.speedNow*.32
 for(let k=0;k<steps;k++){
   // Airspeed starts at orbital velocity and bleeds off as the air thickens.
   const speed=airspeed(a,commanded,step)
   const r=Math.hypot(a.x,a.z)
   const buffer=smooth5((r-178)/54)
   const heading=loop(Math.atan2(a.x,a.z)-a.yaw)
   const turn=clamp(heading*2.1,-1.24,1.24)
   a.bound=buffer>.35
   a.turn=ease(a.turn,(-x*.741*(p.sens||1))*(1-buffer)+buffer*turn,3.8,step)
   a.yaw+=a.turn*step
   a.bank=ease(a.bank,a.turn*.53,3.64,step)
   const dx=-Math.sin(a.yaw),dz=-Math.cos(a.yaw)
   const glide=1-.69*smooth5((a.h-146)/164)
   a.x+=dx*speed*glide*step;a.z+=dz*speed*glide*step
   const out=Math.hypot(a.x,a.z)
   if(out>241){a.x*=241/out;a.z*=241/out}
   // Sample the same elevation data that formed the rendered valley. Look
   // ahead to clear the next ridge well before crossing it.
   let floor=16
   for(let t=0;t<=2;t+=.25){
     const u=a.x+dx*speed*t,v=a.z+dz*speed*t
     floor=Math.max(floor,terrain(u,v)+17-t*3)
     if(u>34&&u<87&&v>-15&&v<43)floor=Math.max(floor,44)
   }
   if(a.h<76||y<-.45&&a.h<157)a.entry=false
   const descent=a.entry?-Math.min(35,Math.max(2,(a.h-67)*.63))*(.14+.86*Math.min(1,speed/15)):0
   const command=clamp(descent-y*32,-51,35*Math.min(1,.2+speed/18))
   a.lift=ease(a.lift,floor,5.8,step)
   const correction=(a.lift-a.h)*2.9
   a.trim=correction>command+.12&&a.h<floor+8
   a.vh=ease(a.vh,Math.max(correction,command),4.28,step)
   a.h=clamp(a.h+a.vh*step,Math.max(15,floor-8),orbitHeight)
   if(a.h>=orbitHeight-.02&&a.vh>1&&!a.entry)a.escape=true
   if(a.h>orbitHeight-1&&a.vh>0)a.vh=0
 }
}
export function viewDynamics(p,s,dt){
 const m=p.motion,a=p.air
 const jump=p.trip?.type==='jump',f=p.trip?.fraction||0
 const warp=jump?smooth5((f-.03)/.16)*(1-smooth5((f-.76)/.2)):0
 const down=p.airborne&&p.trip
 const pitch=p.airborne?(down?((['climb','launch'].includes(p.trip.type)?1:-1)*.135*Math.sin(f*Math.PI)):clamp(a.vh*.008,-.23,.22)):p.trip?0:-m.nod*.134
 m.pitch=ease(m.pitch,p.landed&&!p.airborne?0:pitch,4.77,dt)
 m.bank=ease(m.bank,p.airborne?a.bank:p.landed||p.trip||p.docked?0:-m.turn*.44,3.4,dt)
 m.az+=loop(p.orbit-m.az)*(1-Math.exp(-dt*(jump?2.33:4.78)))
 m.el=ease(m.el,p.elev,5.1,dt)
 const travel=p.airborne?smooth5((orbitHeight-a.h)/135):p.landed?1:0
 m.distance=ease(m.distance,1+.168*travel+s.speedNow*.00069+.29*warp-.13*(p.nav?.spool||0)+m.surge*.0021,3.8,dt)
 // The camera falls behind while the ship gathers speed and closes up as it brakes.
 m.surge=ease(m.surge,p.trip?0:clamp(m.target-s.speed,-60,70),2.1,dt)
 m.frame=ease(m.frame,s.combat||s.incoming?3.15:.21,4.55,dt)
 m.focus=ease(m.focus,travel,3.06,dt)
 m.angle=ease(m.angle,(s.speedNow*.05)+5*(p.nav?.spool||0)**2+(jump?0:p.trip?2.8*Math.sin(f*Math.PI):0),4,dt)
 return warp
}
