// The ship can hold her own stick. Each programme looks at the flight and answers with the same
// input a pilot would give, so it obeys the same physics and can be taken over at any moment.
import {clamp} from './ship.js'
import {canHover} from './aero.js'
import {guide,slope,pad} from './glide.js'
import {station} from './landing.js'
import {ground} from './world.js'
const {hypot,sin,cos,abs,asin,max,min,PI,atan2}=Math
const wrap=x=>atan2(sin(x),cos(x)),smooth=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)}
const level=pitch=>clamp(-pitch/.62,-1,1)
// The highest ground on the way round to a bearing, out to a few seconds' flight.
function crest(a,off,far){
 let top=-9,x=a.x,z=a.z;for(let i=1;i<=9;i++){const way=a.yaw-off*min(1,i/4);x-=sin(way)*far/9;z-=cos(way)*far/9;top=max(top,ground(x,z))}
 return top
}
export const programmes={
 // Down the glide path to a hover over the mark, then straight down.
 land:{name:'Autoland',fly(a,{site=pad}={}){
   const g=guide(a,site)
   if(!a.hover){
     const speed=min(a.v,42+max(0,a.v-42)*.14)
     // Too high to glide straight in: circle down around the pad until the path is right.
     const spare=g.h-(slope(g.r)*1.22+26),circle=smooth(0,120,spare)*smooth(620,380,g.r)*(g.side>0?-1:1)
     const fall=(slope(g.r+12)-slope(max(0,g.r-12)))/24*speed*max(0,cos(g.off))
     const hill=a.h<330?crest(a,g.off,min(g.r-40,240)):-9,vh=clamp(max(circle?-27:-fall+(g.want-g.h)*.3,(hill+24-a.h)*.8),-40,18)
     const quick=circle?58:g.pace,late=a.v-quick
     if(g.r<62&&a.v<19&&canHover(a))return {hover:true,label:'Final'}
     return {x:clamp(wrap(g.off+circle*1.45)*1.7+a.turn*.5,-1,1),y:level(asin(clamp(vh/max(12,a.v),-.56,.5))),thrust:clamp(.24-late*.05,0,1),brake:clamp((late-4)*.12,0,1),
       label:a.h>470?'Entry':circle?'Circling down':g.r>150?'Glide path':'Final'}
   }
   const still=hypot(a.v,a.slip)<.7&&g.r<1.3
   return {...station(a,g),lift:still||a.agl<4?-.5:clamp((slope(0)-g.h)*.12,-.75,.5),label:still?'Descending to the pad':'Hover'}
 }},
 // Straight up off the ground, then nose up and away until the air is gone. A gentle climb keeps
 // under the 1.6 g that patients can take.
 orbit:{name:'Climb to orbit',fly(a,{gentle}={}){
   if(a.sub>.05||a.hover&&a.agl<15)return {hover:true,lift:gentle?.7:1,label:'Lift off'}
   if(a.hover)return {hover:false,gear:false,label:'Climbing'}
   return {x:clamp(a.turn*.8,-1,1),y:-smooth(0,26,a.v)*(gentle?.4:.82),thrust:gentle?.7:1,label:a.h>470?'Leaving the air':'Climbing'}
 }},
 // Off the ground to a low hover, and then the ship is the pilot's.
 lift:{name:'Lift off',fly(a){return a.agl>9?{done:true}:{hover:true,lift:clamp((13-a.agl)*.14,.3,.9),label:'Lift off'}}},
 // Back up to where a landing starts.
 rise:{name:'Going around',fly(a){return a.agl>12.4?{done:true}:{hover:true,lift:clamp((14-a.agl)*.14,.3,.8),label:'Climbing'}}},
 // Keep this height and course. The lever stays with the pilot.
 hold:{name:'Course hold',fly(a,{h,yaw}){
   return {x:clamp(-wrap(yaw-a.yaw)*1.8+a.turn*.6,-1,1),y:level(asin(clamp((h-a.h)*.28/max(12,a.v),-.4,.4))),label:'Holding course'}
 }}
}
