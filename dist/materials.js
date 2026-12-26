import {T,paint,finish,rng,mesh,tile,surfaced} from './art.js'

// Architectural surfaces shared by every deck.
export const bulkhead=surfaced('wall'),headliner=surfaced('ceiling')
export const floorM=surfaced('deck',{relief:.8}),doorM=surfaced('door')
export const pile=(color,repeat=3)=>surfaced('carpet',{color,repeat,relief:.9})
export function mapped(p,m,x,y,z,w,h,countX,countY,rx=0){
 const g=new T.PlaneGeometry(w,h),uv=g.attributes.uv
 for(let i=0;i<4;i++)uv.setXY(i,uv.getX(i)*countX,uv.getY(i)*countY)
 const o=mesh(p,g,m,x,y,z);o.rotation.x=rx;return o
}
// Fine twill for uniforms and bedding.
const rand=rng(2028)
export function cloth(color,coarse=false){
 const map=paint(256,256,(a,w,h)=>{
   a.fillStyle='#d4d6da';a.fillRect(0,0,w,h)
   for(let y=0;y<h;y+=4)for(let x=0;x<w;x+=4){
     a.fillStyle=(x+y)%8?'#0f172226':'#ffffff30';a.fillRect(x,y,4,2)
     a.fillStyle='rgba(20,26,38,'+rand()*.11+')';a.fillRect(x,y,4,4)
   }
 })
 map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(coarse?3:2,coarse?4:1)
 return finish(color,0,.82,{map,bumpMap:map,bumpScale:.6})
}
const deckChannels=tile('metal_plate_02-arm')
export const serviceDeck=finish(0xabbccd,.59,.89,{
 map:tile('metal_plate_02-Diffuse',true),metalnessMap:deckChannels,roughnessMap:deckChannels,
 normalMap:tile('metal_plate_02-nor_gl'),normalScale:new T.Vector2(.67,.67)
})
export const veneer=finish(0x8d8a8c,.03,.6,{map:tile('walnut_veneer-Diffuse',true),normalMap:tile('walnut_veneer-nor_gl'),normalScale:new T.Vector2(.4,.4),roughnessMap:tile('walnut_veneer-arm')})
const weave=tile('denim_fabric-nor_gl'),nap=tile('denim_fabric-arm'),denim=tile('denim_fabric-Diffuse',true)
weave.repeat.set(2,2);nap.repeat.set(2,2);denim.repeat.set(2,2)
export const upholsteryM=finish(0x34527a,.05,.8,{map:denim,normalMap:weave,normalScale:new T.Vector2(.45,.45),roughnessMap:nap})
