// Concord as seen from the ship. One rule keeps every view honest: the ship never moves, the
// city does. harbourmaster.js says where she is in the city's frame, and the city is drawn at
// the inverse of that.
import {T,V} from './art.js'
import {pier,berth,sunward} from './concord.js'
import {moored,heading} from './docking.js'
import {course,distance,harbour} from './harbourmaster.js'
import {hardpoints} from './hullform.js'
import {proceed} from './jobs.js'
const smooth=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)}
const dock=hardpoints.dock,cabin=[2.75-6*dock[0],1.2-6*dock[1],35-6*dock[2]]
export function cityView(scene){
 let city=null,works=null,loading=null,near=0,fresh=false,met=false;const turn=new T.Quaternion(),nod=new T.Quaternion(),X=V(1,0,0),Y=V(0,1,0),sun=V(),at=V()
 const fetch=()=>loading||=import('./metropolis.js').then(m=>{works=m.metropolis({lite:matchMedia('(pointer:coarse)').matches})})
 // Goes on building for about `ms`, or until it is done. True while there is more to do.
 const work=(ms=Infinity)=>{if(city)return false;fetch();if(!works)return true;const {done,value}=proceed(works,ms);if(done){city=value;scene.add(city.root);works=null;fresh=true}return !done}
 return {work,sun,
  // What has just been built, once. From afar she is shown only after everything about her has been
  // rehearsed, which whoever asked for this says with `meet`.
  finished(){const r=fresh?city.root:null;fresh=false;return r},meet(){met=true},get met(){return met},
  get near(){return near},get shown(){return !!city?.root.visible},get city(){return city},
  // `ashore` is a place in the city to look from: {at,q} in its own frame, scaled for people.
  update(s,p,cam,{tall,ashore=null,inHall=false,away=false}={}){
   if(!p.docked&&!p.trip?.sail)p.sail=null
   const here=harbour(p)&&!away;if(p.docked&&here&&!p.sail)p.sail=moored()
   // From far off she is a light among others and is built in quiet frames. Close to her there is no waiting.
   near=0;if(here&&(p.sail||ashore||p.docked||p.nav.city.range<.5)){if(!city)work();met=true}
   if(!city)return
   city.root.visible=here&&met;if(!here)return
   const d=p.sail,m=p.out?1:6
   if(ashore){city.root.quaternion.copy(ashore.back);city.root.scale.setScalar(6);city.root.position.set(...ashore.at).multiplyScalar(-6).applyQuaternion(ashore.back).add(at.set(...ashore.eye));near=1}
   else{
     const pos=d?[d.x,d.y,d.z]:[0,0,distance(p.nav.city.range)],far=Math.hypot(...pos),k=m*Math.min(1,1500/far)
     city.root.quaternion.copy(nod.setFromAxisAngle(X,s.angle)).multiply(turn.setFromAxisAngle(Y,s.bearing-course))
     city.root.position.set(-pos[0],-pos[1],-pos[2]).applyQuaternion(city.root.quaternion).multiplyScalar(k);city.root.scale.setScalar(k)
     if(m>1)city.root.position.add(at.set(...cabin))
     near=smooth((3200-far)/1900);tall*=k/m
   }
   sun.set(...sunward).applyQuaternion(city.root.quaternion);city.lit(sun,!p.out)
   city.quay.visible=!!ashore||!(p.docked&&p.walk&&!p.out&&p.deck===0&&p.x>16)
   city.hall.visible=!inHall
   city.update(s,cam,d,{alert:s.alert&&d?.6:0,tall,near})
  },
  // The ship herself, as people ashore see her: at her berth, at their own scale.
  berthed(hull){const r=city?.root;hull.visible=!!r?.visible;if(!r)return;hull.position.set(...berth).multiplyScalar(6).applyQuaternion(r.quaternion).add(r.position);hull.quaternion.copy(r.quaternion);hull.scale.setScalar(6);hull.updateMatrixWorld(true)},
  // Keeps the outside camera out of the pier she is lying against.
  clear(cam,p){const d=p.sail;if(!d||!city)return;const x=d.x+cam.position.x,y=d.y+cam.position.y,z=d.z+cam.position.z;if(Math.abs(heading(d))<.4&&Math.abs(x-pier.x)<pier.half+2.4&&z>pier.from-4&&z<pier.to+4&&y<pier.y+9&&y>pier.y-8)cam.position.y=pier.y+9-d.y}
 }
}
