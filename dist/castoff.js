// Parts of the ship that are torn off in the air: an engine, a quarter of the saucer. From that
// moment they belong to the land. They fall on fire through the air she has left behind, break
// what they come down on, and lie there for as long as she stays on this world.
//
// Only arithmetic and the place of the object, so the tests can drop things too.
import {over,ground} from './world.js'
import {sea} from './aero.js'
const {hypot,max,exp}=Math
const pull=7,drag=.2                          // slower than a brick: they are large, and it should be seen

// `trail` lays smoke behind something that moves, `hit` is told where a part has come down.
export function castoffs(root,{trail=()=>{},hit=()=>{}}={}){
 const list=[]
 return {list,
   // `o` still hangs where it was on the ship. `v` is how it was moving over the land, `size` about its radius.
   take(o,{v,spin=[0,0,0],size=4}){root.attach(o);list.push({o,v:[...v],spin,size,lies:false,sinks:false})},
   clear(){for(const {o} of list){o.visible=false;o.removeFromParent()}list.length=0},
   update(dt){
     for(const q of list){
       const {o,v,size,spin}=q,{position:p,rotation:r}=o
       if(q.sinks){p.y-=1.8*dt;if(p.y<sea-size*1.6)q.sinks=o.visible=false}
       if(q.lies)continue
       v[1]-=pull*dt;const k=1-exp(-dt*drag),speed=hypot(...v);for(let i=0;i<3;i++)v[i]-=v[i]*k
       p.x+=v[0]*dt;p.y+=v[1]*dt;p.z+=v[2]*dt;r.x+=spin[0]*dt;r.y+=spin[1]*dt;r.z+=spin[2]*dt
       trail([{at:[p.x,p.y,p.z],r:size*.24,heat:.9}],v.map(c=>c/max(speed,1e-3)),speed,dt)
       const g=ground(p.x,p.z),y=over(p.x,p.z),roof=y>g+.5,wet=!roof&&g<sea-.5,floor=max(y,sea);if(p.y-size*.3>floor)continue
       q.lies=true;hit({at:[p.x,floor,p.z],v:speed,size,roof,wet})
       // Through a roof there is nothing of it left to see; in the sea it goes under; on open ground it stays.
       if(roof)o.visible=false
       else if(wet)q.sinks=true
       else{p.y=g+size*.16;r.x*=.15;r.z*=.3}
     }
   }}
}
