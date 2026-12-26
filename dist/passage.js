import {entries,places} from './ship.js'
import {ashore} from './floors.js'

// Plan against the same clearance checks as manual walking. The quarter-metre
// grid fits the aisle between the reactor and the maintenance consoles.
export function plan(can,x,z,tx,tz){
 if(!can(tx,tz))return null
 function clear(a,b){
   const len=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.105)
   for(let i=1;i<=len;i++)if(!can(a[0]+(b[0]-a[0])*i/len,a[1]+(b[1]-a[1])*i/len))return false
   return true
 }
 let from=[x,z],to=[tx,tz]
 if(clear(from,to))return [to]
 let queue=[],found=null,seen=new Set()
 function add(x,z,prev){
   const key=x*500+z
   if(seen.has(key))return
   seen.add(key)
   if(!can(x,z))return
   queue.push({point:[x,z],prev})
 }
 for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){
   let a=(Math.round(x*4)+dx)/4,b=(Math.round(z*4)+dz)/4
   if(clear(from,[a,b]))add(a,b,null)
 }
 for(let i=0;i<queue.length&&i<45000;i++){
   const q=queue[i],[a,b]=q.point
   if(Math.hypot(a-tx,b-tz)<.74&&clear(q.point,to)){found=q;break}
   add(a+.25,b,q);add(a-.25,b,q);add(a,b+.25,q);add(a,b-.25,q)
 }
 if(!found)return null
 const raw=[to]
 while(found){raw.unshift(found.point);found=found.prev}
 const smooth=[]
 for(let i=0;i<raw.length;){
   let n=raw.length-1
   while(n>i&&!clear(from,raw[n]))n--
   if(!clear(from,raw[n]))return null
   from=raw[n];smooth.push(from);i=n+1
 }
 return smooth
}
// The next hop of a journey: the lift within the ship, a transit car between her and the city or
// from one district to another. `to` is where it sets you down, `goal` where to stand for it.
export const platform=[19.7,30.56],cab=[0,41.5]
export function hop(from,to){
 if(from===to)return null
 if(ashore(from))return {goal:cab,to:ashore(to)?to:0,tube:true}
 if(ashore(to))return from?{goal:cab,to:0}:{goal:platform,to,tube:true}
 return {goal:cab,to}
}
export function route(p,inside,dest){
 const [x,z,look,d]=dest.point
 const lift=hop(p.deck,d)
 const goal=lift?lift.goal:[x,z]
 const pts=plan((a,b)=>inside.canMove(a,b,p.deck,p.docked),p.x,p.z,...goal)
 if(!pts)return null
 return {dest,pts,lift,look}
}
export function endpoint(id,d){
 if(id===9)return {point:[0,41.5,0,d],name:'Lift'}
 return {point:entries[id],name:places[id]}
}
export function approachAngle(from,to,k){
 const diff=to-from
 return from+Math.atan2(Math.sin(diff),Math.cos(diff))*(1-Math.exp(-k))
}
export function distance(p){
 let a=p.x,b=p.z,total=0
 for(let [x,z] of p.route.pts){total+=Math.hypot(x-a,z-b);a=x;b=z}
 return Math.ceil(total)
}
