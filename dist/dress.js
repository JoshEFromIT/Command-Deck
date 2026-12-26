// Author the walking paths independently of asynchronous model downloads.
// The same local GLB and material are shared by all copies in the scene.
import {T,group,box,rim} from './art.js'
import {GLTFLoader} from './assets/loader.js'
const cache=new Map(),loader=new GLTFLoader()
function instance(parent,name,x,y,z,size,yaw=0,part=''){
 if(!cache.has(name))cache.set(name,loader.loadAsync('assets/'+name+'.glb'))
 return cache.get(name).then(({scene})=>{
   const object=(part?scene.getObjectByName('modular_industrial_pipes_01_'+part):scene).clone(true)
   const root=group(parent,x,y,z);root.rotation.y=yaw
   const bounds=new T.Box3().setFromObject(object,true)
   const v=bounds.getSize(new T.Vector3()),c=bounds.getCenter(new T.Vector3())
   const scale=size/Math.max(v.x,v.y,v.z)
   object.position.sub(new T.Vector3(c.x,bounds.min.y,c.z))
   object.traverse(o=>{if(o.isMesh){
     o.castShadow=o.receiveShadow=true
     o.material.envMapIntensity=.44
     if(name==='plant')o.material.alphaTest=.52
   }})
   root.scale.setScalar(scale);root.add(object)
 }).catch(e=>console.warn('Prop unavailable',name,e.message))
}
// The same photographed plant everywhere, turned so no two read as copies.
export const potted=(parent,x,z,size=1)=>instance(parent,'plant',x,.03,z,size*1.12,x*2.4+z*1.7)
export function dress(levels,rooms,block){
 const med=rooms[4],garden=rooms[5],lounge=rooms[3],eng=levels[2],cmd=levels[0]
 // No downloaded scene defines a collision or mission boundary.
 for(const side of [-1,1]){
   instance(cmd,'breaker',side*2.34,1.31,37.25,1.04,-side*Math.PI/2)
   instance(eng,'breaker',side*2.36,.92,36.66,1.58,-side*Math.PI/2)
   instance(eng,'pipes',side*2.35,.05,33.12,3.94,-side*Math.PI/2,'pipe02')
   instance(eng,'pipes',side*2.31,.09,32.52,3.93,-side*Math.PI/2,'pipe02')
   instance(eng,'pipes',side*3.3,.09,28.58,4.05,Math.PI,'pipe03')
   instance(eng,'pipes',side*2.59,.14,28.43,3.63,Math.PI,'pipe02')
   instance(eng,'pipes',side*3.43,1.01,28.08,.76,Math.PI,'pipe08')
   instance(eng,'breaker',side*4.86,.84,28.6,1.78,Math.PI)
 }
 instance(eng,'cart',-5.82,.05,26.82,1.58,Math.PI*.41)
 block(2,-5.82,26.82,1.2,1.76)
 box(eng,rim,4.9,.45,26.95,2.18,.9,.98)
 instance(eng,'tools',4.9,.91,26.95,1.42,Math.PI)
 block(2,4.9,26.95,2.18,.98)
 box(med,rim,-9.18,.52,37.86,2.34,1.03,1.12)
 instance(med,'scope',-9.73,1.04,37.86,.91,-2.94)
 instance(med,'medical',-8.7,1.04,37.84,.84,Math.PI)
 block(1,-9.18,37.86,2.34,1.12)
 instance(garden,'breaker',4.38,1.08,23.42,1.31)
 instance(garden,'pipes',4.99,.12,23.5,3.94,0,'pipe02')
 instance(lounge,'plant',8.3,.03,20.99,1.7)
 block(1,8.3,20.99,1.24,1.24)
 instance(rooms[2],'plant',-13.34,.03,19.46,1.66)
 block(1,-13.34,19.46,1.21,1.21)
}
