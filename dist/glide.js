// The way down to a landing place, and how well it was done. Pure arithmetic: the autopilot,
// the instruments and the tests all read the same glide path.
import {clamp} from './ship.js'
const {hypot,atan2,cos,sin,abs}=Math
export const pad={name:'Pad 07',x:0,z:0,h:0,r:21}
// Values that belong to a range, joined by straight lines.
const along=(table,x)=>{let i=1;while(i<table.length-1&&x>table[i][0])i++;const [a,b]=table[i-1],[c,d]=table[i];return b+(d-b)*Math.max(0,(x-a)/(c-a))}
// Height over the site: a hover to finish with, a glide before that, and a steeper fall from space.
export const slope=r=>along([[0,13],[36,13],[420,150],[1500,905]],r)
// Speed for that range.
export const pace=r=>along([[0,2],[40,8],[150,24],[500,46],[1150,104],[1500,116]],r)
// Where a landing place lies from the ship: `side` to starboard, `forth` over the bow.
export function guide(a,site=pad){
 const dx=site.x-a.x,dz=site.z-a.z,c=cos(a.yaw),k=sin(a.yaw),r=hypot(dx,dz),side=dx*c-dz*k,forth=-(dx*k+dz*c),h=a.h-Math.max(site.h,-4.43),want=slope(r)
 // `high` and `wide` run from -1 to 1 across the marks of the approach display.
 return {r,side,forth,off:atan2(side,forth),h,want,high:clamp((h-want)/Math.max(9,want*.34),-1.5,1.5),wide:clamp(atan2(side,Math.max(forth,1))/.4,-1.5,1.5),pace:pace(r),fast:a.v-pace(r)}
}
// Heights called on the way down, in metres above the ground.
export const calls=[300,150,100,60,30,20,10,5]
export const call=(before,now)=>now<before?calls.find(m=>before*6>m&&now*6<=m):undefined
// Every landing is measured the same way, whoever flew it.
export function grade({sink=0,drift=0},off,r=pad.r){
 const speed=sink*6,slide=drift*6,wide=off*6,inside=off<r
 const points=Math.round(clamp(100-Math.max(0,speed-1.2)*7-slide*3.2-(inside?wide*.32:18)))
 return {points,word:points>=94?'Perfect':points>=82?'Smooth':points>=64?'Firm':points>=40?'Hard':'Rough',speed,slide,wide,inside}
}
