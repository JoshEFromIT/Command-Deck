// The rehearsal: whatever will be seen later is drawn once beforehand, where nobody sees it. The
// first time something appears, its shader has to be made and its pictures and its shape have to go
// to the graphics chip, and the game stands still meanwhile. Here that happens one thing at a time:
// what the first picture shows behind the title, and the rest in frames that have time to spare, in
// the order it will be seen. Because it knows that order it also sends for the pictures.
import {T} from './art.js'
import {awaited,foretell} from './pictures.js'
import {soon} from './supply.js'

// The things about an object that its shader depends on, apart from the material.
const cut=o=>{const a=o.geometry.attributes;return [o.type,!!o.instanceColor,a.color?.itemSize,!!a.uv1,!!a.tangent,!!o.geometry.morphAttributes.position,o.castShadow].join()}
const weight=g=>g.attributes.position?.count||0
const heavy=4000

export function rehearsal(renderer,lens,scene,cam){
 // `queue` waits its turn, the browser is making the shader of those in `asked`, and those in `parked` wait for a file.
 const known=new Map(),shapes=new Set(),played=new Set(),sent=new WeakMap(),queue=[],asked=[],parked=[],several=24
 // A scene of its own with the same lights, air and reflections, and one actor on it at a time.
 const theatre=children=>Object.create(scene,{children:{value:children,writable:true},background:{value:null},matrixWorldAutoUpdate:{value:false}}),stage=theatre([])
 // Shadows are drawn from the lamp, by a surface of its own that everything shares. It has a shader for
 // each kind of thing, and changes it only when it has to, so every kind is made to ask for its own.
 // A small lamp stands in for the one that throws shadows.
 const lamp=new T.DirectionalLight(),wall=theatre([]),cast=new Set();lamp.castShadow=true;lamp.shadow.mapSize.set(8,8);lamp.position.y=9;lamp.updateMatrixWorld()
 const outline=(o,m)=>[o.isInstancedMesh,o.isSkinnedMesh,m.shadowSide??m.side,m.alphaTest>0,!!m.map,!!m.alphaMap,o.customDepthMaterial?.uuid].join(),asking=(...a)=>{a[5].needsUpdate=true}
 function understudy(o,m){
   const d=Object.create(o)
   Object.assign(d,{children:[],parent:null,visible:true,frustumCulled:false,castShadow:false,material:m,onBeforeRender(){},onAfterRender(){},onBeforeShadow:asking})
   d.layers=new T.Layers();if(o.isInstancedMesh)d.count=Math.max(1,Math.min(o.count,2))
   return {d,g:o.geometry,m,waits:[],shape:o.castShadow&&outline(o,m)}
 }
 const lights=()=>scene.children.filter(o=>o.isLight)
 const program=m=>renderer.properties.get(m).currentProgram
 // Everything a material looks at. Once its shader is there, that includes what was added to it by hand.
 function pictures(m){
   const all=new Set();for(const k in m)if(m[k]?.isTexture)all.add(m[k])
   for(const set of [m.uniforms,renderer.properties.get(m).uniforms])for(const k in set)if(set[k]?.value?.isTexture)all.add(set[k].value)
   return [...all].filter(t=>!t.isRenderTargetTexture)
 }
 const fresh=t=>!awaited(t)&&t.version>0&&renderer.properties.get(t).__version!==t.version&&sent.get(t)!==t.version
 // Its shader has been used, and its shape is there or small.
 const done=({m,g,shape})=>played.has(program(m))&&(weight(g)<heavy||played.has(g))&&(!shape||cast.has(shape))
 function play({d,g,m,shape}){
   const many=g.instanceCount;if(g.isInstancedBufferGeometry)g.instanceCount=1
   stage.children=[...lights(),d];lens.rehearse(()=>renderer.render(stage,cam));stage.children=[]
   if(shape&&!cast.has(shape)){cast.add(shape);d.castShadow=true;wall.children=[...lights().filter(l=>!l.castShadow),lamp,d];lens.rehearse(()=>renderer.render(wall,cam),true,true);wall.children=[]}
   if(g.isInstancedBufferGeometry)g.instanceCount=many;played.add(program(m)).add(g)
 }
 // Many browsers make shaders side by side, so a number of them are asked for at a time.
 function ask(q){
   lens.rehearse(()=>renderer.compile(q.d,cam,Object.assign(stage,{children:lights()})),true)
   q.waits=pictures(q.m).filter(awaited);for(const t of q.waits)foretell(t,q.rank);q.until=performance.now()+4000;asked.push(q)
 }
 // Each picture is a step of its own, and the drawing is the last one.
 function finish(q){
   const t=pictures(q.m).find(fresh);if(t){sent.set(t,t.version);renderer.initTexture(t);parked.unshift(q)}else if(!done(q))play(q)
 }
 const attempt=(f,q)=>{try{f(q)}catch(e){console.warn('Not rehearsed',e.message)}}
 const take=(list,test)=>{const i=list.findIndex(test);return i<0?null:list.splice(i,1)[0]}
 function first(rank){
   let best=null;for(const q of queue)if(q.rank<=rank&&(!best||q.rank<best.rank))best=q
   return best&&queue.splice(queue.indexOf(best),1)[0]
 }
 return {
   // How much there is to do of what will be seen as soon as `rank`, or of what stands under `root`.
   left(rank=soon.later,root){let n=0;for(const list of [queue,asked,parked])for(const q of list)if(q.rank<=rank&&(!root||q.root===root))n++;return n},
   // Everything under `root` that has not been on yet, or only what is to be seen there now.
   // Adding it again for sooner moves it up.
   add(root,rank=soon.later,visible=false){
     root[visible?'traverseVisible':'traverse'](o=>{
       if(!o.geometry||!o.material)return
       for(const m of [].concat(o.material)){
         const key=m.uuid+cut(o),old=known.get(key),large=weight(o.geometry)>=heavy&&!shapes.has(o.geometry)
         if(old&&!large){if(rank<old.rank){Object.assign(old,{rank,root});for(const t of old.waits)foretell(t,rank)}continue}
         const q=Object.assign(understudy(o,m),{rank,root});if(!old)known.set(key,q)
         if(large)shapes.add(o.geometry)
         queue.push(q);for(const t of pictures(m))foretell(t,rank)
       }
     })
   },
   // Works for about `ms` on what is seen as soon as `rank`, and says how much of it is left.
   work(ms,rank=soon.later){
     const end=performance.now()+ms;let q
     do{
       if(q=take(parked,q=>q.rank<=rank&&!q.waits.some(awaited)))attempt(finish,q)
       else if(asked.length<several&&(q=first(rank))){if(!done(q)||pictures(q.m).some(t=>awaited(t)||fresh(t)))attempt(ask,q)}
       else if(q=take(asked,q=>performance.now()>q.until||program(q.m)?.isReady()))parked.push(q)
       else break
     }while(performance.now()<end)
     return this.left(rank)
   }
 }
}
