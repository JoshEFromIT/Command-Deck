// Author the walking paths independently of asynchronous model downloads.
// The same local GLB and material are shared by all copies in the scene.
import {T,group,box,rim,slim} from './art.js'
import {GLTFLoader} from './assets/loader.js'
const cache=new Map(),loader=new GLTFLoader()
let waiting=0
// Shades of the lamps among the models. They shine, dim and go out with the ship's own lights.
const shades=new Set()
export function burn(k){for(const m of shades)m.emissiveIntensity=1.5*k}
function wick(root){root.traverse(o=>{const m=o.material;if(m&&/lamp.*glass/.test(m.name)){m.emissive.setRGB(.8,.62,.42);m.emissiveMap=m.map}
 if(!m?.emissive||m.emissive.r<.2)return;shades.add(m);m.userData.glow=()=>{const {r,g,b}=m.emissive,k=m.emissiveIntensity*7;return [r*k,g*k*.86,b*k*.7]}})}
// True once every model asked for so far has arrived or failed.
export const furnished=()=>waiting===0
// Black leather swallows the light of a whole room. This one is dyed the brown of a saddle.
const dyed={'furniture/couch':[8.2,3.2,1.3]}
// And terracotta becomes stoneware: the light and dark of the picture stay, its colour goes.
function fired(m){
 const i=m.map.image,c=document.createElement('canvas'),a=c.getContext('2d');c.width=i.width;c.height=i.height;a.drawImage(i,0,0);a.globalCompositeOperation='color';a.fillStyle='#8d877d';a.fillRect(0,0,c.width,c.height)
 const map=new T.CanvasTexture(c);map.flipY=m.map.flipY;map.colorSpace=m.map.colorSpace;map.wrapS=m.map.wrapS;map.wrapT=m.map.wrapT;map.anisotropy=m.map.anisotropy;m.map.dispose();m.map=map;m.color.setScalar(1.55)
}
// `size` fits a model to a space; without it the scan keeps its real dimensions.
function instance(parent,name,x,y,z,{size,scale=1,yaw=0,part=''}={}){
 if(!cache.has(name))cache.set(name,loader.loadAsync('assets/'+name+'.glb').then(g=>{if(!/plant|tree|herb/.test(name))slim(g.scene,512);wick(g.scene);if(dyed[name])g.scene.traverse(o=>o.material?.color.setRGB(...dyed[name]));g.scene.traverse(o=>{if(/_pot$/.test(o.material?.name))fired(o.material)});return g}))
 waiting++
 return cache.get(name).then(({scene})=>{
   const object=(part?scene.getObjectByName('modular_industrial_pipes_01_'+part):scene).clone(true)
   const root=group(parent,x,y,z);root.rotation.y=yaw
   const bounds=new T.Box3().setFromObject(object,true)
   const v=bounds.getSize(new T.Vector3()),c=bounds.getCenter(new T.Vector3())
   object.position.sub(new T.Vector3(c.x,bounds.min.y,c.z))
   object.traverse(o=>{if(o.isMesh){
     o.receiveShadow=true;o.castShadow=!/pendant/.test(name)   // a lamp does not shade its own light
     if(/plant|tree|herb/.test(name)){o.material.alphaTest=.5;o.material.side=T.DoubleSide}
   }})
   root.scale.setScalar(size?size/Math.max(v.x,v.y,v.z):scale);root.add(object)
 }).catch(e=>console.warn('Prop unavailable',name,e.message)).finally(()=>waiting--)
}
// A scanned piece of furniture. It faces -z, like the seats built in code.
export const furnish=(parent,name,x,z,yaw=0,scale=1,y=.02)=>instance(parent,'furniture/'+name,x,y,z,{scale,yaw})
// The same photographed plant everywhere, turned so no two read as copies.
export const potted=(parent,x,z,size=1)=>instance(parent,'plant',x,.03,z,{size:size*1.12,yaw:x*2.4+z*1.7})
export function dress(levels,rooms,block){
 const med=rooms[4],garden=rooms[5],lounge=rooms[3],eng=levels[2],cmd=levels[0]
 // No downloaded scene defines a collision or mission boundary.
 for(const side of [-1,1]){
   instance(cmd,'breaker',side*2.34,1.31,37.25,{size:1.04,yaw:-side*Math.PI/2})
   instance(eng,'breaker',side*2.36,.92,36.66,{size:1.58,yaw:-side*Math.PI/2})
   instance(eng,'pipes',side*2.35,.05,33.12,{size:3.94,yaw:-side*Math.PI/2,part:'pipe02'})
   instance(eng,'pipes',side*2.31,.09,32.52,{size:3.93,yaw:-side*Math.PI/2,part:'pipe02'})
   instance(eng,'pipes',side*3.3,.09,28.58,{size:4.05,yaw:Math.PI,part:'pipe03'})
   instance(eng,'pipes',side*2.59,.14,28.43,{size:3.63,yaw:Math.PI,part:'pipe02'})
   instance(eng,'pipes',side*3.43,1.01,28.08,{size:.76,yaw:Math.PI,part:'pipe08'})
   instance(eng,'breaker',side*4.86,.84,28.6,{size:1.78,yaw:Math.PI})
 }
 instance(eng,'cart',-5.82,.05,26.82,{size:1.58,yaw:Math.PI*.41})
 block(2,-5.82,26.82,1.2,1.76)
 box(eng,rim,4.9,.45,26.95,2.18,.9,.98)
 instance(eng,'tools',4.9,.91,26.95,{size:1.42,yaw:Math.PI})
 block(2,4.9,26.95,2.18,.98)
 box(med,rim,-9.18,.52,37.86,2.34,1.03,1.12)
 instance(med,'scope',-9.73,1.04,37.86,{size:.91,yaw:-2.94})
 instance(med,'medical',-8.7,1.04,37.84,{size:.84,yaw:Math.PI})
 block(1,-9.18,37.86,2.34,1.12)
 instance(garden,'breaker',4.38,1.08,23.42,{size:1.31})
 instance(garden,'pipes',4.99,.12,23.5,{size:3.94,part:'pipe02'})
 instance(lounge,'plant',8.3,.03,20.99,{size:1.7})
 block(1,8.3,20.99,1.24,1.24)
 instance(rooms[2],'plant',-13.34,.03,19.46,{size:1.66})
 block(1,-13.34,19.46,1.21,1.21)
}
