// Author the walking paths independently of asynchronous model downloads.
// The same local GLB and material are shared by all copies in the scene.
import {T,group,box,rim,reading} from './art.js'
import {model,arrived} from './models.js'
import {soon} from './supply.js'
import {lay} from './pictures.js'
// What is still on its way, and what it is going to stand on.
const coming=new Set(),bound=function*(level){for(const c of coming)for(let o=c.parent;o;o=o.parent)if(o===level){yield c;break}}
// Shades of the lamps among the models. They shine, dim and go out with the ship's own lights.
const shades=new Set()
export function burn(k){for(const m of shades)m.emissiveIntensity=1.5*k}
function wick(root){root.traverse(o=>{const m=o.material;if(m&&/lamp.*glass/.test(m.name)){m.emissive.setRGB(.8,.62,.42);m.emissiveMap=m.map}
 if(!m?.emissive||m.emissive.r<.2)return;shades.add(m);m.userData.glow=()=>{const {r,g,b}=m.emissive,k=m.emissiveIntensity*7;return [r*k,g*k*.86,b*k*.7]}})}
// True once every model asked for so far has arrived on this deck or failed.
export const furnished=level=>bound(level).next().done
// Somebody is on the way there: what is missing goes first.
export const hasten=level=>{for(const {name} of bound(level))model('assets/'+name+'.glb',soon.bridge)}
// Black leather swallows the light of a whole room. This one is dyed the brown of a saddle.
const dyed={'furniture/couch':[8.2,3.2,1.3]}
// And terracotta becomes stoneware: the light and dark of the picture stay, its colour goes.
function fired(m){
 const i=m.map.image,c=document.createElement('canvas'),a=c.getContext('2d',reading);c.width=i.width;c.height=i.height;lay(a,i);a.globalCompositeOperation='color';a.fillStyle='#8d877d';a.fillRect(0,0,c.width,c.height)
 const map=new T.CanvasTexture(c);map.flipY=m.map.flipY;map.colorSpace=m.map.colorSpace;map.wrapS=m.map.wrapS;map.wrapT=m.map.wrapT;map.anisotropy=m.map.anisotropy;m.map.dispose();m.map=map;m.color.setScalar(1.55)
}
// `size` fits a model to a space; without it the scan keeps its real dimensions.
function instance(parent,name,x,y,z,{size,scale=1,yaw=0,part=''}={}){
 const it={parent,name};coming.add(it)
 return model('assets/'+name+'.glb',soon.near,root=>{wick(root);root.traverse(o=>{const m=o.material;if(!m)return;if(dyed[name])m.color.setRGB(...dyed[name]);if(/_pot$/.test(m.name))fired(m)})}).then(({scene})=>{
   const object=(part?scene.getObjectByName('modular_industrial_pipes_01_'+part):scene).clone(true)
   const root=group(parent,x,y,z);root.rotation.y=yaw;root.userData.keep=true
   const bounds=new T.Box3().setFromObject(object,true)
   const v=bounds.getSize(new T.Vector3()),c=bounds.getCenter(new T.Vector3())
   object.position.sub(new T.Vector3(c.x,bounds.min.y,c.z))
   object.traverse(o=>{if(o.isMesh){
     o.receiveShadow=true;o.castShadow=!/pendant/.test(name)   // a lamp does not shade its own light
     if(/plant|tree|herb/.test(name)){o.material.alphaTest=.5;o.material.side=T.DoubleSide}
   }})
   root.scale.setScalar(size?size/Math.max(v.x,v.y,v.z):scale);root.add(object);arrived.push([root,soon.near])
 }).catch(e=>console.warn('Prop unavailable',name,e.message)).finally(()=>coming.delete(it))
}
// A scanned piece of furniture. It faces -z, like the seats built in code.
export const furnish=(parent,name,x,z,yaw=0,scale=1,y=.02)=>instance(parent,'furniture/'+name,x,y,z,{scale,yaw})
// The same photographed plant everywhere, turned so no two read as copies.
export const potted=(parent,x,z,size=1)=>instance(parent,'plant',x,.03,z,{size:size*1.12,yaw:x*2.4+z*1.7})
// What stands on one of the smaller decks. No downloaded scene defines a collision or mission boundary.
export function dress(d,level,rooms,block){
 if(d===0)for(const side of [-1,1])instance(level,'breaker',side*2.34,1.31,37.25,{size:1.04,yaw:-side*Math.PI/2})
 if(d===1)comforts(...rooms.slice(2),block)
 if(d===2)tools(level,block)
}
function tools(eng,block){
 for(const side of [-1,1]){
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
}
function comforts(cabin,lounge,med,garden,block){
 box(med,rim,-9.18,.52,37.86,2.34,1.03,1.12)
 instance(med,'scope',-9.73,1.04,37.86,{size:.91,yaw:-2.94})
 instance(med,'medical',-8.7,1.04,37.84,{size:.84,yaw:Math.PI})
 block(1,-9.18,37.86,2.34,1.12)
 instance(garden,'breaker',4.38,1.08,23.42,{size:1.31})
 instance(garden,'pipes',4.99,.12,23.5,{size:3.94,part:'pipe02'})
 instance(lounge,'plant',8.3,.03,20.99,{size:1.7})
 block(1,8.3,20.99,1.24,1.24)
 instance(cabin,'plant',-13.34,.03,19.46,{size:1.66})
 block(1,-13.34,19.46,1.21,1.21)
}
