// A small pool of real lights that serves every ceiling fixture on the ship. The nearest
// fixtures in the occupied room borrow a light; one that falls behind fades out before its
// light is lent to the next, so nothing visibly jumps.
import {T} from './art.js'
import {lamps,volume} from './rooms.js'
export function fixtures(scene,count=4){
 const pool=Array.from({length:count},()=>{const light=new T.PointLight(0xffffff,0,13,1.35);scene.add(light);return {light,lamp:null,level:0}})
 const cache=new Map(),tone=new T.Color()
 return {pool,update({id,x,z,level,power=1,tint},dt){
   if(!cache.has(id))cache.set(id,lamps(id))
   const near=id==null?[]:cache.get(id).map(lamp=>({lamp,d:Math.hypot(lamp[0]-x,lamp[2]-z)})).sort((a,b)=>a.d-b.d).slice(0,count).map(o=>o.lamp)
   const free=near.filter(lamp=>!pool.some(o=>o.lamp===lamp)),v=volume(id,level)
   for(const o of pool){
     if(!near.includes(o.lamp)){
       o.level=o.lamp?Math.max(0,o.level-dt*5):0
       if(o.level===0){o.lamp=free.shift()||null;if(o.lamp)o.light.position.set(o.lamp[0],o.lamp[1]+level,o.lamp[2])}
     }else{o.level=Math.min(1,o.level+dt*4);o.light.position.y=o.lamp[1]+level}
     if(v)o.light.color.copy(tone.set(tint??v.tone))
     const reach=o.lamp?.[3]||1;o.light.distance=reach>1?26:13;o.light.intensity=o.level*(v?.lamp??1)*17*power*reach*reach
   }
 }}
}
