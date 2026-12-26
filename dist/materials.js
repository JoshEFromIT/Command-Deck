import {T,finish,mesh,tile,surfaced} from './art.js'
import {coat} from './livery.js'

// Architectural surfaces shared by every deck. surfaces.py bakes them from CC0 scans.
export const headliner=coat(surfaced('ceiling'),0x6c7784,0xc3ccd6),floorM=coat(surfaced('deck',{relief:.45}),0x6d7680,0xc8cfd6),serviceDeck=surfaced('grip',{relief:.9}),doorM=coat(surfaced('door',{relief:.9}),0x9aa5b2,0xffffff)
// Bulkheads carry the light of the cove above them and the marker strip at their foot. Both
// follow the fittings' live colour, so an alert or a power loss washes down the walls too.
export const wash={cove:{value:new T.Color(0,0,0)},foot:{value:new T.Color(0,0,0)}}
export const bulkhead=coat(surfaced('wall'),0x7b8693,0xffffff)
bulkhead.onBeforeCompile=shader=>{
 Object.assign(shader.uniforms,wash)
 shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nuniform vec3 cove,foot;')
  .replace('#include <emissivemap_fragment>',`float up=fract(vMapUv.y);
   totalEmissiveRadiance+=diffuseColor.rgb*(cove*(.3*exp((up-1.)*9.)+.1*exp((up-1.)*2.6))+foot*.3*exp(-up*34.));`)
}
// Dyed cloth. The scans are neutral, so a colour here is the colour of the dye.
const woven=(name,relief)=>(color,repeat=2,options)=>{
 const m=surfaced(name,{color,repeat,relief,...options});m.metalness=0;return m}
export const pile=woven('wool',1),cloth=woven('linen',.9),hide=woven('leather',.8)
export const upholsteryM=hide(0x3b5472)
export function mapped(p,m,x,y,z,w,h,countX,countY,rx=0){
 const g=new T.PlaneGeometry(w,h),uv=g.attributes.uv
 for(let i=0;i<4;i++)uv.setXY(i,uv.getX(i)*countX,uv.getY(i)*countY)
 const o=mesh(p,g,m,x,y,z);o.rotation.x=rx;return o
}
export const veneer=finish(0x8d8a8c,.03,.6,{map:tile('walnut_veneer-Diffuse',true),normalMap:tile('walnut_veneer-nor_gl'),normalScale:new T.Vector2(.4,.4),roughnessMap:tile('walnut_veneer-arm')})
