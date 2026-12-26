import {clamp} from './ship.js'
import {airState,top} from './aero.js'
export const ease=(a,b,rate,dt)=>a+(b-a)*(-Math.expm1(-rate*dt))
const loop=x=>Math.atan2(Math.sin(x),Math.cos(x))
export function smooth5(x){x=clamp(x,0,1);return x*x*x*(10+x*(-15+6*x))}
export const orbitHeight=top
export const skyState=airState
export function motionState(p){
 return {drift:{x:0,y:0,z:0},push:{x:0,y:0,z:0},twist:{turn:0,nod:0},slid:[0,0,0],lag:{x:0,y:0,z:0},sway:{x:0,y:0,z:0},target:0,bank:0,pitch:0,turn:0,nod:0,az:p.orbit,el:p.elev,distance:1,frame:0,angle:0,focus:0,surge:0,dip:.075,zoom:p.zoom||1}
}
// In open space the stick turns her and the keys beside it slide her. With `slide` on they change
// places, so one thumb can move her sideways and up and down.
export const hands=(p,ctrl,y)=>p.slide?{x:(ctrl.yaw||0),y:0,side:ctrl.x||0,rise:(ctrl.rise||0)-(ctrl.y||0)}:{x:ctrl.x||0,y,side:ctrl.yaw||0,rise:ctrl.rise||0}
// How she moves through whatever is round her, in her own axes: starboard, up, aft.
export function making(p,s){
 const a=p.air,m=p.motion
 if(p.landed||p.docked)return [0,0,0]
 if(p.airborne&&!p.trip)return [a.slip,a.vh,-a.v]
 if(p.sail?.v!==undefined&&p.sail.way==='in')return [p.sail.vx,p.sail.vy,-p.sail.v*.3]
 return [m.drift.x,m.drift.y,-m.drift.z-s.speedNow*.3]
}
// How fast the thrusters can move her in open space, in units a second to the side, up and ahead.
export const slideSpeed={x:9,y:7,z:6}
// Damped angular rates preserve momentum across stick releases. Integrate bounded
// substeps so low frame rates do not amplify banking or turn rate. `side`, `rise` and `ahead` work
// the thrusters: the push builds, she gathers way, and the opposite jets bring her to rest again.
export function flySpace(p,s,ctrl,dt){
 if(!(dt>0))return                    // the first frame has no length
 const m=p.motion,steps=Math.max(1,Math.ceil(dt*60)),step=dt/steps
 for(let i=0;i<steps;i++){
   const {turn,nod}=m
   m.turn=ease(m.turn,(ctrl.x||0)*p.sens,2,step)
   m.nod=ease(m.nod,(ctrl.y||0)*p.sens,1.95,step)
   m.twist.turn=ease(m.twist.turn,(m.turn-turn)/step,9,step);m.twist.nod=ease(m.twist.nod,(m.nod-nod)/step,9,step)
   for(const [k,v] of [['x',ctrl.side],['y',ctrl.rise],['z',ctrl.ahead]]){
     m.push[k]=ease(m.push[k],clamp(((v||0)*slideSpeed[k]-m.drift[k])*1.2,-4.6,4.6),3,step);m.drift[k]+=m.push[k]*step
   }
   s.bearing+=(m.turn*.74+s.speedNow*.000066)*step
   s.angle=clamp(s.angle+m.nod*step*.64,-1.4,1.4)
 }
}
const still={x:0,y:0,z:0}
export function viewDynamics(p,s,dt){
 const m=p.motion,a=p.air
 const jump=p.trip?.type==='jump',f=p.trip?.fraction||0
 const warp=jump?smooth5((f-.03)/.16)*(1-smooth5((f-.76)/.2)):0
 const down=p.airborne&&p.trip
 // The camera is not bolted to her. She moves first and it follows, which is how a big thing
 // looks when it starts to slide. In the chair the captain leans against the push instead.
 const v=p.airborne&&!p.trip?{x:a.slip,y:a.hover?a.vh:a.vh*.16,z:a.hover?-a.v:0}:p.sail?.way==='in'?{x:p.sail.vx,y:p.sail.vy,z:0}:p.trip||p.landed||p.docked?still:{x:m.drift.x,y:m.drift.y,z:-m.drift.z}
 const g=p.airborne&&!p.trip?{x:a.push.x,y:(a.lifting-1)*(a.hover?4:0),z:-a.push.z}:p.trip||p.landed||p.docked?still:m.push
 for(const k of ['x','y','z']){m.lag[k]=ease(m.lag[k],clamp(v[k]*.46,-5,5),1.9,dt);m.sway[k]=ease(m.sway[k],g[k],5,dt)}
 const pitch=p.airborne?(down?((['climb','launch'].includes(p.trip.type)?1:-1)*.135*Math.sin(f*Math.PI)):clamp(a.pitch*.8+a.vh*.0012,-.55,.55)):p.trip?0:-m.nod*.134
 m.pitch=ease(m.pitch,p.landed&&!p.airborne?0:pitch,4.77,dt)
 m.bank=ease(m.bank,p.airborne?a.bank:p.landed||p.trip||p.docked?0:-m.turn*.6-m.push.x*.022,p.airborne?4:2,dt)
 m.az+=loop(p.orbit-m.az)*(1-Math.exp(-dt*(jump?2.33:4.78)))
 m.el=ease(m.el,p.elev,5.1,dt)
 const travel=p.airborne?smooth5((orbitHeight-a.h)/300):p.landed?1:0
 m.zoom=ease(m.zoom,p.zoom||1,7,dt)
 m.distance=ease(m.distance,1+.168*travel+s.speedNow*.00069+.29*warp-.13*(p.nav?.spool||0)+m.surge*.0021,3.8,dt)
 // The camera falls behind while the ship gathers speed and closes up as it brakes.
 m.surge=ease(m.surge,p.trip?0:clamp(m.target-s.speed,-60,70),2.1,dt)
 m.frame=ease(m.frame,s.combat||s.incoming?3.15:.21,4.55,dt)
 m.focus=ease(m.focus,travel,3.06,dt)
 m.angle=ease(m.angle,(s.speedNow*.05)+5*(p.nav?.spool||0)**2+(jump?0:p.trip?2.8*Math.sin(f*Math.PI):0),4,dt)
 return warp
}

// ---- Zoom. The view pulls in until the lens is a few metres from the plating and out until
// the ship is a small shape against the planet. Limits follow the hull, not one radius, so
// the closest view is close from every side.
export const zoomRange=[.1,4.2]
const reachOf=[9.8,5.4,19.5]
export function zoomed(distance,zoom,heading,tilt){
 const c=Math.cos(tilt),v=[Math.sin(heading)*c,Math.sin(tilt),Math.cos(heading)*c]
 const skinAt=1/Math.hypot(v[0]/reachOf[0],v[1]/reachOf[1],v[2]/reachOf[2])
 return Math.max(skinAt+1.4,distance*zoom)
}
export const zoomBy=(p,factor)=>{p.zoom=clamp((p.zoom||1)*factor,...zoomRange);if(Math.abs(p.zoom-1)<.035)p.zoom=1;return p.zoom}
