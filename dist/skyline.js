// The city's buildings. Nine forms, each a stack of lofted storeys inside a unit box, drawn as
// instances: one draw call per form however many towers there are. The list is shuffled, so
// drawing fewer of them thins the city evenly.
import {T} from './art.js'
import {civic} from './facade.js'
import {plots,dice} from './concord.js'
const {sin,cos,PI,hypot}=Math,tau=2*PI

// Outlines, counted anticlockwise seen from above, in a box one unit across.
export const round=(n,x=.5,z=.5)=>Object.assign(Array.from({length:n},(_,i)=>[cos(i/n*tau)*x,sin(i/n*tau)*z]),{smooth:true})
export const slab=(x,z,cut=.06)=>[[x-cut,-z],[x,-z+cut],[x,z-cut],[x-cut,z],[-x+cut,z],[-x,z-cut],[-x,-z+cut],[-x+cut,-z]]
const sail=(()=>{const a=[];for(let i=0;i<=8;i++){const t=i/8*2-1;a.push([.2*(1-t*t)+.02,t*.5])}for(let i=8;i>=0;i--){const t=i/8*2-1;a.push([-.2*(1-t*t)-.02,t*.5])}return a})()

// One storey block: an outline drawn up from y0 to y1, scaled and turned on the way, with a roof.
export function block(out,shape,{y0,y1,from=1,to=from,x=0,z=0,turn=0,layers=turn||from!==to?6:1,roof=true,curve=1}){
 if(out.sketch){const wide=k=>Math.max(...shape.map(v=>Math.abs(v[k])));out.sketch.push({shape,size:(y1-y0)*wide(0)*wide(1)*Math.max(from,to)**2,how:{y0,y1,from,to,x,z,turn}});return}
 const n=shape.length,edge=[0];for(let i=0;i<n;i++){const a=shape[i],b=shape[(i+1)%n];edge.push(edge[i]+hypot(a[0]-b[0],a[1]-b[1]))}
 const at=(i,k)=>{const f=k/layers,s=from+(to-from)*f**curve,q=turn*f,[px,pz]=shape[i%n];return [x+(px*cos(q)-pz*sin(q))*s,y0+(y1-y0)*f,z+(px*sin(q)+pz*cos(q))*s]}
 const own=i=>shape.smooth?[-1,edge[n]/3.2,y0,y1]:[edge[i]/3.2,(edge[i+1]-edge[i])/3.2,y0,y1]
 for(let k=0;k<layers;k++)for(let i=0;i<n;i++){
   const a=at(i,k),b=at(i+1,k),c=at(i+1,k+1),d=at(i,k+1),u0=edge[i]/3.2,u1=edge[i+1]/3.2
   // Sloped walls lean a little; the normal keeps the horizontal direction, which is what reads.
   const nx=b[2]-a[2],nz=a[0]-b[0],l=hypot(nx,nz)||1,flat=[nx/l,0,nz/l]
   const soft=v=>{if(!shape.smooth)return flat;const q=[v[0]-x,0,v[2]-z],m=hypot(...q)||1;return q.map(w=>w/m)}
   for(const [v,u] of [[a,u0],[c,u1],[b,u1],[a,u0],[d,u0],[c,u1]]){out.p.push(...v);out.n.push(...soft(v));out.u.push(u,v[1]);out.w?.push(...own(i))}
 }
 if(!roof)return
 // A roof knows its middle and its size: a rectangle, or a circle, whose first number is negative.
 const rim=shape.map((_,i)=>at(i,layers)),[xs,zs]=[0,2].map(k=>rim.map(v=>v[k])),size=[Math.max(...xs)-Math.min(...xs),Math.max(...zs)-Math.min(...zs)].map(v=>v/2),flat=n===8||n===4?size:shape.smooth||n===6?[-Math.min(...size),Math.min(...size)]:[0,0],mid=[xs,zs].map(q=>(Math.max(...q)+Math.min(...q))/2)
 for(let i=1;i<n-1;i++)for(const j of [0,i+1,i]){const v=rim[j];out.p.push(...v);out.n.push(0,1,0);out.u.push(v[0]*.31,-.32+v[2]*.31);out.w?.push(...mid,...flat)}
}
export const forms=[
 // Stepped slab.
 g=>{block(g,slab(.5,.5),{y0:0,y1:.12});block(g,slab(.42,.36),{y0:.12,y1:.72});block(g,slab(.3,.3),{y0:.72,y1:.92});block(g,slab(.12,.16),{y0:.92,y1:1})},
 // Tapered glass tower with a collar.
 g=>{block(g,slab(.5,.5,.16),{y0:0,y1:.05});block(g,slab(.44,.44,.16),{y0:.05,y1:.8,to:.82});block(g,slab(.42,.42,.15),{y0:.8,y1:.83,roof:true});block(g,slab(.3,.3,.12),{y0:.83,y1:1,to:.55})},
 // Drum with a drawn-in waist.
 g=>{block(g,round(20),{y0:0,y1:.07});block(g,round(20,.42,.42),{y0:.07,y1:.86});block(g,round(20,.49,.49),{y0:.86,y1:.93});block(g,round(12,.2,.2),{y0:.93,y1:1})},
 // Two slabs bound by a bridge.
 g=>{block(g,slab(.5,.5),{y0:0,y1:.09});block(g,slab(.16,.42),{x:-.27,y0:.09,y1:1});block(g,slab(.16,.36),{x:.27,y0:.09,y1:.82});block(g,slab(.16,.2,.02),{y0:.46,y1:.56})},
 // Terraces: each storey steps back and is planted.
 g=>{for(let i=0;i<5;i++)block(g,slab(.5-i*.085,.5-i*.05,.1),{y0:[0,.2,.4,.62,.84][i],y1:[.2,.4,.62,.84,1][i],z:i*.04})},
 // Sail.
 g=>{block(g,slab(.4,.5),{y0:0,y1:.06});block(g,sail,{y0:.06,y1:1,from:1,to:.42,curve:2.2,layers:7})},
 // Hexagon that turns as it climbs.
 g=>{block(g,round(6).map(v=>v),{y0:0,y1:.08});block(g,[...round(6,.44,.44)],{y0:.08,y1:.9,to:.7,turn:.7,layers:7});block(g,[...round(6,.18,.18)],{y0:.9,y1:1,to:.4})},
 // Needle with a ring near the top.
 g=>{block(g,round(16),{y0:0,y1:.05});block(g,round(16,.36,.36),{y0:.05,y1:.66,to:.72});block(g,round(20,.42,.42),{y0:.66,y1:.7});block(g,round(20,.31,.31),{y0:.7,y1:.75});block(g,round(12,.2,.2),{y0:.75,y1:.9,to:.5});block(g,round(8,.05,.05),{y0:.9,y1:1,to:.1})},
 // The great spires of the core.
 g=>{block(g,round(24,.7,.7),{y0:0,y1:.1,to:.72,curve:.6});block(g,round(24,.5,.5),{y0:.1,y1:.52,to:.72});for(const y of [.2,.34,.52])block(g,round(28,.62-y*.3,.62-y*.3),{y0:y-.014,y1:y});block(g,round(20,.3,.3),{y0:.52,y1:.78,to:.6});block(g,round(24,.27,.27),{y0:.765,y1:.78});block(g,round(12,.13,.13),{y0:.78,y1:1,to:.08})}
]
// From kilometres away a tower is a few pixels wide: its two largest blocks, with six corners at most, stand for it.
const rough=draw=>g=>{
 const sketch=[];draw({sketch});sketch.sort((a,b)=>b.size-a.size)
 for(const {shape,how} of sketch.slice(0,2)){const k=Math.ceil(shape.length/6);block(g,Object.assign(shape.filter((_,i)=>i%k===0),{smooth:shape.smooth}),{...how,layers:1})}
}
const modelled=draw=>{const out={p:[],n:[],u:[]},g=new T.BufferGeometry();draw(out);for(const [k,v,w] of [['position',out.p,3],['normal',out.n,3],['uv',out.u,2]])g.setAttribute(k,new T.Float32BufferAttribute(v,w));return g}
export function skyline(parent){
 const material=civic(new T.MeshStandardMaterial({color:0xffffff}),'tower'),list=plots(),rand=dice(911),meshes=[],distant=[]
 for(let i=list.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[list[i],list[j]]=[list[j],list[i]]}
 forms.forEach((draw,form)=>{
   const mine=list.filter(o=>o.form===form);if(!mine.length)return
   const g=modelled(draw),far=modelled(rough(draw)),look=new Float32Array(mine.length*4),o=new T.InstancedMesh(g,material,mine.length),m=new T.Matrix4()
   mine.forEach((b,i)=>{
     const e=m.elements;b.right.forEach((v,k)=>e[k]=v*b.w);b.up.forEach((v,k)=>e[4+k]=v*b.h);b.fwd.forEach((v,k)=>e[8+k]=v*b.d);b.o.forEach((v,k)=>e[12+k]=v);e[3]=e[7]=e[11]=0;e[15]=1
     o.setMatrixAt(i,m);look.set([b.seed,b.style,1.6*(b.w+b.d),b.h],i*4)
   })
   const own=new T.InstancedBufferAttribute(look,4),away=new T.InstancedMesh(far,material,0);away.instanceMatrix=o.instanceMatrix;away.count=mine.length;away.visible=false
   for(const q of [o,away]){q.geometry.setAttribute('look',own);q.frustumCulled=false;q.receiveShadow=false;q.userData.keep=true;q.userData.full=mine.length;parent.add(q)}
   meshes.push(o);distant.push(away)
 })
 return {list,meshes,thin(share){for(const o of [...meshes,...distant])o.count=Math.ceil(o.userData.full*share)},
  // Seen from far off, or from among them.
  away(far){for(const o of meshes)o.visible=!far;for(const o of distant)o.visible=far}}
}
