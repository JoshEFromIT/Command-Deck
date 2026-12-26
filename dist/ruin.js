// What has happened to the city. Pure state and arithmetic: which buildings are holed, burnt or
// down, and what that leads to next. The renderer draws it and the tests run it.
//
// A building that has been hurt is described in its own frame: `top` is how high it still stands,
// `ragged` how uneven the break is, `burn` how black it is, `hot` how much of it is on fire, and
// each hole is [across, up, along, radius].
import {plan,dice} from './capital.js'
const {min,max,floor}=Math

// A city left to itself for years: some of it down, some of it open to the sky, all of it dark.
export function aged(share,burnt=.3){
 const rand=dice(9173),out=new Map()
 for(const o of plan().lots){
   if(rand()>share)continue
   const cut=rand()<.7,top=cut?o.h*(.22+.7*rand()):o.h,holes=[]
   for(let i=floor(rand()*3)+(cut?0:1);i>0;i--){const side=floor(rand()*4),along=(rand()-.5)*.8,x=side<2?(side?1:-1)*o.w/2:along*o.w,z=side<2?along*o.d:(side===2?1:-1)*o.d/2;holes.push([x,top*(.15+.7*rand()),z,min(3.6,(.5+rand())*min(o.w,o.d)*.24)])}
   out.set(o.id,{top,ragged:cut?min(2.4,.3+o.h*.05)*(.6+.8*rand()):0,burn:burnt*(.5+.8*rand()),hot:0,holes})
 }
 return out
}
export const none=[0,0,0,0]
// The numbers the shader takes for one building.
export const harmOf=(o,b)=>({harm:[b.top>=o.h?o.h+9:b.top,max(.001,b.ragged),b.burn,b.hot],woundA:b.holes[0]||none,woundB:b.holes[1]||none,woundC:b.holes[2]||none})
