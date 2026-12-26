// Where the outside camera can stand when there are buildings about. It keeps the direction the
// captain has chosen and only goes up: high enough to see her over whatever is in between.
// It looks a moment ahead of her, so it is already rising when a tower slides into the way.
import {trace,plan,standing} from './capital.js'
const {sin,cos,max,min,exp}=Math
const steepest=1.32,steps=9

// Whether she can be seen from there. Three sight lines: her middle, and to both sides of it.
// `skip` holds the buildings she is touching, which would otherwise hide her from every side.
function visible(x,y,z,heading,tilt,far,skip){
 const c=cos(tilt),d=[sin(heading)*c,sin(tilt),cos(heading)*c],side=[cos(heading),-sin(heading)];let clear=0
 for(const k of [0,-7,7]){const h=trace([x+side[0]*k,y+2.4,z+side[1]*k],d,far,skip);if(!h)clear+=k?1:2;else if(!k)return 0}
 return clear
}
// The lowest angle from which she can be seen, at or above the one asked for.
export function perch({x,y,z},heading,tilt,far,skip){
 let best=tilt,most=-1
 for(let i=0;i<=steps;i++){
   const t=tilt+(steepest-tilt)*i/steps,seen=visible(x,y,z,heading,t,far,skip);if(seen===4)return t
   if(seen>most){most=seen;best=t}
 }
 return most>0?best:steepest
}
// How much to add to the angle this frame. `keep` is a damped spring that lasts from frame to
// frame: `a` is where it is and `v` how fast it moves. It is stiff on the way up and slack on the
// way down, so that a row of towers does not make the picture nod.
export const spring=()=>({a:0,v:0})
export function raised(keep,ship,heading,tilt,far,dt){
 const {x,z,h,yaw,v,slip,blows}=ship,run=min(v,42),way=[cos(yaw)*slip-sin(yaw)*run,-cos(yaw)*run-sin(yaw)*slip],skip=blows?.met.size?blows.met:null;let want=0
 if(tilt<steepest&&h<150)for(const ahead of [0,.45,.9]){
   const at={x:x+way[0]*ahead,y:h+4.71,z:z+way[1]*ahead}
   if(ahead&&plan().index.at(at.x,at.z).some(o=>o.y+standing(o)>at.y+9))continue            // she will not be there: something stands in her own way
   want=max(want,perch(at,heading,tilt,far,skip)-tilt)
 }
 // Solved in closed form, so that a slow frame does not make it swing.
 const w=want>keep.a?4.6:1.5,q=keep.a-want,b=keep.v+w*q,e=exp(-w*dt);keep.a=want+(q+b*dt)*e;keep.v=(keep.v-w*b*dt)*e
 return keep.a
}
