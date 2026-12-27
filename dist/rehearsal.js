// The rehearsal: whatever will be seen later is drawn once beforehand, where nobody sees it. The
// first time something appears, its shader has to be made, its pictures unpacked and its shape sent
// to the graphics chip, and the game stands still meanwhile. Here that happens one thing at a time:
// behind the title at the start, and afterwards in frames that have time to spare.
import {T} from './art.js'

const pictures=m=>{const out=[];for(const k in m)if(m[k]?.isTexture)out.push(m[k]);for(const k in m.uniforms||{}){const v=m.uniforms[k].value;if(v?.isTexture)out.push(v)}return out}
// Its file is still on the way.
const awaited=t=>!t.isRenderTargetTexture&&!t.image&&t.version===0
// The things about an object that its shader depends on, apart from the material.
const cut=o=>{const a=o.geometry.attributes;return [o.type,!!o.instanceColor,a.color?.itemSize,!!a.uv1,!!a.tangent,!!o.geometry.morphAttributes.position].join()}
const weight=g=>g.attributes.position?.count||0
const heavy=4000

export function rehearsal(renderer,lens,scene,cam){
 // `queue` waits its turn; for those in `asked` the browser is making the shader.
 const known=new Set(),played=new Set(),asked=[],several=24;let queue=[],next=0
 // A scene of its own with the same lights, air and reflections, and one actor on it at a time.
 const stage=Object.create(scene,{children:{value:[],writable:true},background:{value:null},matrixWorldAutoUpdate:{value:false}})
 function understudy(o,m){
   const d=Object.create(o),g=o.geometry
   Object.assign(d,{children:[],parent:null,visible:true,frustumCulled:false,castShadow:false,material:m,onBeforeRender(){},onAfterRender(){}})
   d.layers=new T.Layers();if(o.isInstancedMesh)d.count=Math.max(1,Math.min(o.count,2))
   return {d,g,m,late:0}
 }
 const lights=()=>scene.children.filter(o=>o.isLight)
 const program=m=>renderer.properties.get(m).currentProgram
 // Its shader has been used, its pictures are there, and its shape is there or small.
 const done=({m,g})=>played.has(program(m))&&(weight(g)<heavy||played.has(g))&&pictures(m).every(t=>awaited(t)||t.isRenderTargetTexture||renderer.properties.get(t).__version===t.version)
 function play({d,g,m}){
   const many=g.instanceCount;if(g.isInstancedBufferGeometry)g.instanceCount=1
   stage.children=[...lights(),d];lens.rehearse(()=>renderer.render(stage,cam));stage.children=[]
   if(g.isInstancedBufferGeometry)g.instanceCount=many;played.add(program(m)).add(g)
 }
 // Many browsers make shaders side by side, so a number of them are asked for at a time.
 function ask(q){
   lens.rehearse(()=>renderer.compile(q.d,cam,Object.assign(stage,{children:lights()})),true)
   q.until=performance.now()+4000;asked.push(q)
 }
 const here=q=>performance.now()>q.until||program(q.m)?.isReady()&&!pictures(q.m).some(awaited)
 // A file that is slow to come is asked after again later, a few times.
 function meet(q){if(pictures(q.m).some(awaited)&&q.late++<4)queue.push(q);else if(!done(q))play(q)}
 const attempt=(f,q)=>{try{f(q)}catch(e){console.warn('Not rehearsed',e.message)}}
 return {
   get left(){return queue.length-next+asked.length},
   // Everything under `root` that has not been on yet.
   add(root){
     root.traverse(o=>{
       if(!o.geometry||!o.material)return
       for(const m of [].concat(o.material)){
         const key=m.uuid+cut(o),large=weight(o.geometry)>=heavy&&!known.has(o.geometry)
         if(known.has(key)&&!large)continue
         known.add(key);if(large)known.add(o.geometry);queue.push(understudy(o,m))
       }
     })
   },
   // Works for about `ms`, and says how much is left.
   work(ms){
     const end=performance.now()+ms
     while(performance.now()<end){
       if(asked.length<several&&next<queue.length){const q=queue[next++];if(!done(q))attempt(ask,q);continue}
       const i=asked.findIndex(here);if(i<0)break
       attempt(meet,asked.splice(i,1)[0])
     }
     if(next===queue.length){queue=[];next=0}
     return this.left
   }
 }
}
