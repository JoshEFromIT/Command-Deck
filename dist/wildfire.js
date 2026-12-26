// Fire in the woods. Each fire is a ring that widens: quickly while there is wood in front of it
// and wind behind it, hardly against the wind, not at all in the rain. The rules know nothing of
// trees or pictures: `grows(x,z)` says how thickly a place is wooded, and the ground, the trees and
// the smoke all read the same short list of rings.
import {clamp} from './ship.js'
const {hypot,sin,cos,min,max,PI}=Math
export const most=8,widest=42
export const wildfires=()=>({list:[]})

// The rim is not a circle. The shaders draw it with the same two waves (scars.js).
export const reachAt=(f,a)=>f.r*(1+.16*sin(a*3+f.x)+.1*sin(a*7+f.z*1.7))
export const rim=(f,a)=>{const r=reachAt(f,a);return [f.x+cos(a)*r,f.z+sin(a)*r]}

// Something hot has come down at x, z. True if it takes hold there.
export function kindle(w,x,z,grows,size=1.4){
 if(grows(x,z)<.3)return false
 for(const f of w.list)if(hypot(f.x-x,f.z-z)<f.r+5)return false
 if(w.list.length>=most){
   // A fire that is out makes room for a new one, the oldest first.
   const i=w.list.findIndex(f=>f.heat<=0);if(i<0)return false;w.list.splice(i,1)
 }
 w.list.push({x,z,r:size,heat:.12,fuel:1,look:0});return true
}
// `wind` in units a second; `rain` from 0 to 1.
export function spread(w,dt,{wind=[0,0],rain=0,grows}){
 const v=hypot(...wind)
 for(const f of w.list){
   if(f.heat<=0)continue
   // Now and then it looks round for what is left to burn, most of all downwind.
   f.look-=dt
   if(f.look<=0){
     f.look=.6;let sum=0,all=0
     for(let i=0;i<12;i++){const a=i/12*2*PI,[x,z]=rim({...f,r:f.r+2.5},a),k=1+min(1,v*.25)*(v?(cos(a)*wind[0]+sin(a)*wind[1])/v:0);sum+=k*grows(x,z);all+=k}
     f.fuel=sum/all
   }
   const goes=.3*(1+.3*v)*f.heat*min(1,f.fuel*2)*(.4+.6*f.fuel);f.r+=goes*dt;if(v>.1){f.x+=wind[0]/v*goes*.5*min(1,v*.3)*dt;f.z+=wind[1]/v*goes*.5*min(1,v*.3)*dt}
   const aim=clamp(f.fuel*2.6-.35-rain*2.6,0,1)*clamp((widest-f.r)/8,0,1);f.heat+=clamp(aim-f.heat,-.075*dt,.2*dt);if(f.heat<.03&&aim<.03)f.heat=0
 }
}
// How much front is alight, for the smoke and the sound: a fire of ten units across counts for about one.
export const blaze=w=>w.list.reduce((sum,f)=>sum+f.heat*f.r/5,0)
