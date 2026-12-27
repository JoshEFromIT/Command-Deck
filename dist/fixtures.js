// A small pool of real lights that serves every ceiling fixture on the ship. The nearest
// fixtures in the occupied room borrow a light; one that falls behind fades out before its
// light is lent to the next, so nothing visibly jumps. With the eye outside, the same lights
// serve whatever glows out there: the drive, the heat of entry, a blast. How many lights there
// are is part of every shader, so it never changes; if it did, all of them would be made anew.
import {T} from './art.js'
import {lamps,volume} from './rooms.js'
export function fixtures(scene,count=4){
 const pool=Array.from({length:count},()=>{const light=new T.PointLight(0xffffff,0,13,1.35);scene.add(light);return {light,lamp:null,level:0}})
 const cache=new Map(),tone=new T.Color(),guests=[]
 const shown=o=>{while(o){if(!o.visible)return false;o=o.parent}return true}
 return {pool,
  // `light` is never hung in the scene itself. It says where on its owner one of the pool should shine, and how.
  carry(owner,light){guests.push({owner,light});return light},
  update({id,x,z,level,power=1,tint},dt){
   if(!cache.has(id))cache.set(id,lamps(id))
   const near=id==null?[]:cache.get(id).map(lamp=>({lamp,d:Math.hypot(lamp[0]-x,lamp[2]-z)})).sort((a,b)=>a.d-b.d).slice(0,count).map(o=>o.lamp)
   const free=near.filter(lamp=>!pool.some(o=>o.lamp===lamp)),v=volume(id,level)
   for(const [i,o] of pool.entries()){
     const g=id==null&&guests[i];if(g){
       o.lamp=null;o.level=0;g.owner.updateWorldMatrix(true,false);o.light.position.copy(g.light.position).applyMatrix4(g.owner.matrixWorld)
       o.light.color.copy(g.light.color);o.light.distance=g.light.distance;o.light.decay=g.light.decay;o.light.intensity=shown(g.owner)?g.light.intensity:0;continue
     }
     o.light.decay=1.35
     if(!near.includes(o.lamp)){
       o.level=o.lamp?Math.max(0,o.level-dt*5):0
       if(o.level===0){o.lamp=free.shift()||null;if(o.lamp)o.light.position.set(o.lamp[0],o.lamp[1]+level,o.lamp[2])}
     }else{o.level=Math.min(1,o.level+dt*4);o.light.position.y=o.lamp[1]+level}
     if(v)o.light.color.copy(tone.set(tint??v.tone))
     const reach=o.lamp?.[3]||1;o.light.distance=reach>1?26:13;o.light.intensity=o.level*(v?.lamp??1)*17*power*reach*reach
   }
 }}
}
