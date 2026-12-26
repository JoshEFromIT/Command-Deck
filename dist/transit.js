// The transit lines of Concord: how a car gets from one district to another without going
// through a building. Pure arithmetic in the city's own frame, so the route can be tested.
import {core,discs,pier,berth,add,dot,unit,cross} from './concord.js'
import {districts} from './districts.js'
const {hypot,min,max}=Math,smooth=x=>{x=min(1,max(0,x));return x*x*(3-2*x)}
export const harbourStop={name:'Meridian · Berth 07',note:'Back aboard through the airlock',site:{at:[4,-10,166],up:[0,1,0],look:[0,0,1]}}
const mix=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k)
// Things a car must keep away from, all rounded so the line bends around them: the core, the tower
// clusters on its axes, the pier with the ship alongside, and the towns with everything on them.
const spikes=[[0,1,0],[0,-1,0],[1,0,0],[-1,0,0],[0,0,-1]]
function shove(p){
 const r=hypot(...p);if(r<core.r+24)p=p.map(v=>v/(r||1)*(core.r+24))
 for(const a of spikes){const h=dot(p,a);if(h<0||h>core.r+240)continue;const off=add(p,a,-h),d=hypot(...off),wide=60-34*smooth((h-core.r-70)/60)-26*smooth((h-core.r-190)/50);if(d<wide)p=add(a.map(v=>v*h),off.map(v=>v/(d||1)),wide)}
 for(const d of discs){const v=add(p,d.at,-1),h=dot(v,d.up),flat=add(v,d.up,-h),far=hypot(...flat),k=hypot(far/(d.r+8),(h-20)/46);if(k<1){const m=max(k,.05);p=add(add(add(d.at,d.up,20),flat.map(v=>v/m)),d.up,(h-20)/m)}}
 const x=(p[0]-pier.x+7)/30,y=(p[1]-pier.y)/11,z=max(0,pier.from-p[2],p[2]-pier.to)/20,k=hypot(x,y,z);if(k<1){const m=max(k,.05);p=[pier.x-7+(p[0]-pier.x+7)/m,pier.y+(p[1]-pier.y)/m,p[2]]}
 return p
}
// Forty-nine points from door to door. The ends leave and arrive on the open side of a district.
export function line(from,to){
 const a=from.site,b=to.site,out=(s,k)=>add(add(s.at,s.look,k*.7),s.up,8+k*.16),far=hypot(...add(b.at,a.at,-1)),k=min(90,far*.34+10),P=[out(a,8),out(a,k),out(b,k),out(b,8)],n=48
 // Between the berth and the concourse beside it the car goes once around the ship.
 if(far<30)return Array.from({length:n+1},(_,i)=>{const t=i/n*2*Math.PI;return [berth[0]+27*Math.cos(t),-4.6+3*(1-Math.cos(t)),berth[2]+35*Math.sin(t)]})
 let pts=Array.from({length:n+1},(_,i)=>{const t=i/n,u=1-t;return [0,1,2].map(j=>u**3*P[0][j]+3*u*u*t*P[1][j]+3*u*t*t*P[2][j]+t**3*P[3][j])})
 // Push the line clear of the buildings, then let it relax into an easy curve; repeat.
 const relax=()=>{pts=pts.map((p,i)=>i<1||i>n-1?p:mix(p,mix(pts[i-1],pts[i+1],.5),.7))}
 for(let pass=0;pass<40;pass++){pts=pts.map((p,i)=>i<2||i>n-2?p:shove(p));for(let i=0;i<5;i++)relax()}
 return pts
}
const long=pts=>pts.reduce((n,p,i)=>i?n+hypot(...add(p,pts[i-1],-1)):0,0)
export const boarding=.9                   // seconds to fade out on one platform or in at the next
// A trip: where the car is at each moment, and which way is up for the people in it.
export function trip(from,to){
 const pts=line(from,to),run=Math.min(13,Math.max(7,long(pts)/44)),n=pts.length-1
 const at=u=>{const x=min(n-1e-6,max(0,u*n)),i=Math.floor(x),t=x-i,p=pts[max(0,i-1)],a=pts[i],b=pts[i+1],c=pts[min(n,i+2)];return [0,1,2].map(j=>.5*(2*a[j]+(b[j]-p[j])*t+(2*p[j]-5*a[j]+4*b[j]-c[j])*t*t+(3*a[j]-p[j]-3*b[j]+c[j])*t**3))}
 // Which way is up: carried along the line without rolling, then turned to suit the far platform
 // a little at a time, so nobody in the car feels it happen.
 const count=160,way=k=>unit(add(at(min(1,k+.012)),at(max(0,k-.012)),-1)),flat=(u,w)=>unit(add(u,w,-dot(u,w))),ups=[flat(from.site.up,way(0))]
 for(let i=1;i<=count;i++)ups.push(flat(ups[i-1],way(i/count)))
 const last=way(1),goal=flat(to.site.up,last),twist=Math.atan2(dot(cross(ups[count],goal),last),dot(ups[count],goal))
 return {length:boarding*2+run,pts,pose(time){
   const k=smooth((time-boarding*.5)/(run+boarding)),look=way(k),x=min(count-1e-6,k*count),i=Math.floor(x),up=flat(mix(ups[i],ups[i+1],x-i),look),a=twist*smooth((k-.06)/.88),side=cross(look,up)
   return {at:at(k),up:up.map((v,j)=>v*Math.cos(a)+side[j]*Math.sin(a)),look,fade:max(0,1-time/boarding,1-(this.length-time)/boarding)}
 }}
}
