import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {Ship,sites,decks} from './dist/ship.js'
import {Missions} from './dist/missions.js'
import {route} from './dist/passage.js'
import {skyState,motionState} from './dist/motion.js'
import {navState} from './dist/helm.js'
// CPU-side scene and animation smoke tests. Browser-only rasterization is excluded.
const T=createRequire(import.meta.url)('./dist/three.min.js')
globalThis.window={THREE:T}
globalThis.self=globalThis
globalThis.THREE=T
globalThis.createImageBitmap=async()=>({width:512,height:512,close(){}})
globalThis.Path2D=class{}
// The model loader decodes a one pixel image to find out whether WebP is supported.
globalThis.Image=class{set src(_){this.height=1;queueMicrotask(()=>this.onload?.())}}
const ctx=new Proxy({},{get:(o,k)=>o[k]??(()=>ctx)})
globalThis.document={createElement:()=>({getContext:()=>ctx}),createElementNS:()=>({addEventListener(){},removeEventListener(){}})}
const {GLTFLoader}=await import('./dist/assets/loader.js')
const loads=[]
GLTFLoader.prototype.loadAsync=function(path){
 const data=readFileSync(new URL('./dist/'+path,import.meta.url))
 const task=new Promise((resolve,reject)=>this.parse(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'',resolve,reject))
 loads.push(task)
 return task
}
const {displays}=await import('./dist/displays.js')
const {interior}=await import('./dist/interior.js')
const {universe,cruiser,weaponry,warpEffect}=await import('./dist/space.js')
const {filmicFX}=await import('./dist/cinema.js')
const {damageArt}=await import('./dist/faults.js')
const {amenities}=await import('./dist/amenities.js')
const {harbor}=await import('./dist/harbor.js')
const {rescuePod}=await import('./dist/rescue.js')
const scene=new T.Scene(),s=new Ship(),panels=displays(),inside=interior(scene,panels.screens)
const hull=cruiser(scene),fx=weaponry(scene,hull.hull),sky=universe(scene),cinema=filmicFX(scene,hull,sky),warp=warpEffect(scene)
const station=harbor(scene,hull.hull),faults=damageArt(inside),facilities=amenities(inside,panels),rescue=rescuePod(scene,inside)
await Promise.all(loads)
assert.equal(loads.length,30)
let p={deck:0,x:0,z:41.5,look:0,levelY:0,docked:false,air:skyState(),nav:navState(),sector:'Vesper',planet:'Caldera',missions:new Missions(),walk:true,scan:-99,filter:-99,coffee:-99,bay:-99,survey:-99}
p.motion=motionState({orbit:0,elev:.2})
for(let d=0;d<decks.length;d++){
 p.deck=d;p.levelY=-6*d;p.z=41.5
 assert(inside.canMove(0,p.z,d))
 assert(!inside.canMove(0,39,d,false,true))
 for(let i=0;i<12;i++){s.update(.05);inside.update(s,p,.05)}
 assert(inside.canMove(0,39,d,false,true))
 for(let z=41;z>=27.6;z-=.17){p.z=z;inside.update(s,p,.05);assert(inside.canMove(0,z,d,false,true),'passage on deck '+d+' at '+z)}
 panels.update(s,p);facilities.update(s,p);faults.update(s,p)
 assert(inside.levels[d].visible)
}
// Damage seen from inside: every opening can be reached on foot, cuts the walls it is in,
// drags people toward it, and gives the walls back when the ship is whole again.
{
 const {openings,facing}=await import('./dist/rooms.js'),{room}=await import('./dist/ship.js'),{spotOn}=await import('./dist/structure.js')
 const v=new Ship(),q={...p,out:false,look:0},walls=()=>{const list=[];inside.root.traverse(o=>{if(o.isMesh)list.push([o,o.material])});return list}
 const before=walls(),crew=inside.people.all.length
 for(const [k,list] of Object.entries(openings))for(const at of list){
   const spot=facing(at);assert(inside.canMove(spot[0],spot[1],at.deck),k+' stand');assert.equal(room(spot[0],spot[1],at.deck),at.room,k+' room')
   assert(route({x:0,z:41.5,deck:at.deck},inside,{point:spot}),'route to '+k)
 }
 const at=openings.starboard[1],[x,z]=facing(at);Object.assign(q,{deck:1,levelY:-6,x,z})
 v.frame.hit({...spotOn('starboard',.95,.5),force:85})
 for(let i=0;i<40;i++){v.update(.05);faults.update(v,q);facilities.update(v,q);inside.people.update(1,v,.05,q)}
 assert(before.some(([o,m])=>o.material!==m),'walls are cut');assert(faults.pull.force>.3);assert(faults.pull.x*(at.x-x)+faults.pull.z*(at.z-z)>0,'pulled toward the hole')
 assert(v.frame.missing>0&&inside.people.all.some(a=>a.adrift>0||a.lost),'someone went with the air')
 const mark=facilities.markers.find(o=>o.at===at);assert(mark.wound?.deep)
 v.mend(mark.wound);faults.update(v,q);assert.equal(faults.pull.force,0)
 // The rooms behind a gutted section come down, and the people in them are hurt.
 v.wreck(spotOn('starboard',.5,.5).p,spotOn('starboard',.5,.5).n,100,'Catastrophic');for(let i=0;i<30;i++){v.update(.05);faults.update(v,q);inside.people.update(1,v,.05,q)}
 assert(inside.people.all.some(a=>a.down));assert(q.strain>.5)
 for(const a of inside.people.all)if(a.down&&a.extra)assert(inside.canMove(a.g.position.x,a.g.position.z,a.d),'casualty is on clear deck')
 v.restored();for(let i=0;i<3;i++){v.update(.05);faults.update(v,q)}
 for(const [o,m] of before)assert.equal(o.material,m,'walls restored')
 assert.equal(inside.people.all.length,crew);assert(!inside.people.all.some(a=>a.lost||a.adrift||a.down))
}
for(const [k,[room,x,z,ax,az,look,d]] of Object.entries(sites)){
 const path=route({x:0,z:41.5,deck:d},inside,{point:[ax,az,look,d]})
 assert(path,'Route to '+k)
}
for(const loc of [[0,28,0,0],[-5.8,18.97,0,1],[6,12.46,0,1],[-9.22,25.4,0,1],[9.22,25.4,0,1],[-4.8,25.4,0,2],[4.8,25.4,0,2],[0,23.4,0,2],[28.45,35,0,0]]){
 assert(route({x:0,z:41.5,deck:loc[3],docked:true},inside,{point:loc}),'Reachable station '+loc)
}
p.deck=p.levelY=0;p.walk=false;p.z=26.44
s.drillStart('duel')
for(let i=0;i<275;i++){
 if(i===0||i===115)s.launchTorpedo()
 s.update(.05,i>90)
 sky.update(s,.05);cinema.update(s,p,.05,0,0);warp.update(0,0,false)
 panels.update(s,p);hull.update(s);fx.update(s,.05,i%2===0);station.update(s,p);faults.update(s,p);rescue(p,s)
}
scene.updateMatrixWorld(true)
scene.traverse(o=>assert(o.matrixWorld.elements.every(Number.isFinite),'invalid transform '+o.type))
console.log('All six decks, service paths, Haven, thirty models, animated crew, combat and ship transforms passed')

import {flySpace,ease} from './dist/motion.js'
const {startApproach,advance}=await import('./dist/approach.js')
for(const dt of [1/20,1/60,1/120]){
 const v=new Ship(),state={sector:'Vesper',planet:'Caldera',air:skyState(),orbit:0,elev:.2,sens:1}
 state.motion=motionState(state)
 let value
 const storage={getItem:()=>value,setItem:(_,str)=>{value=str}}
 let m=new Missions(storage),transfers=0
 const trip=id=>{
   v.speed=state.motion.target=0
   startApproach(state,id)
   assert(state.trip.duration>0,id)
   advance(state,v,state.trip.duration,()=>{})
 }
 // Stand in for the pilot: put the ship where the leg asks for it to be.
 const fly=()=>{
   const l=m.leg,site=l.site,air=state.air
   if(l.goal==='orbit'){
     Object.assign(air,{g:9});state.airborne=true;for(let i=0;i<2/dt&&m.stage;i++)m.update(state,v,dt)
     assert.equal(m.leg.goal,'float','rough climbs should cost the patients');air.g=1;fly();m.act(state,v,trip,()=>{})
     for(let i=0;i<4/dt;i++)m.update(state,v,dt)
     state.airborne=false;return
   }
   if(l.goal==='catch'){
     Object.assign(air,{h:500,x:0,z:0,yaw:0});m.update(state,v,dt);assert(m.craft)
     Object.assign(air,{x:m.craft.x,z:m.craft.z,h:m.craft.h+8});return
   }
   Object.assign(air,{x:site.x,z:site.z,v:0,h:l.goal==='land'?site.h:l.goal==='float'?-9:site.h+12,sub:l.goal==='dive'?1:l.goal==='float'?.5:0})
   if(l.goal==='land'){state.airborne=false;state.landed=true;state.onPad=false}
 }
 for(let guard=0;!m.done&&guard<140;guard++){
   if(!m.active)m.begin(v)
   const id=m.order(state,v).id
   if(id==='wait'&&m.working){for(let i=0;i<5/dt&&m.working;i++){if(m.craft)Object.assign(state.air,{x:m.craft.x,z:m.craft.z,h:m.craft.h+8});m.update(state,v,dt)}transfers++;continue}
   if(id==='liftoff'){state.landed=false;state.airborne=true;state.air.sub=0;continue}
   if(id==='fly'){fly();if(m.leg.goal)m.update(state,v,dt);continue}
   m.act(state,v,trip,()=>assert.fail(id))
   if(id==='cruise'){state.airborne=true;state.landed=false}
   if(id==='guide'||id==='brake'){
     for(let i=0;i<40/dt;i++){
       v.speed=ease(v.speed,state.motion.target,2.24,dt)
       flySpace(state,v,{},dt)
       m.update(state,v,dt);v.update(dt)
       if(m.order(state,v).id==='transfer')break
     }
     assert.equal(m.order(state,v).id,'transfer',m.leg.at+' approach')
   }
   if(id==='transfer'){
     const before=m.cargo
     m.act(state,v,trip,()=>assert.fail('duplicate transfer'))
     for(let i=0;i<5/dt;i++)m.update(state,v,dt)
     assert(!m.working);assert.notDeepEqual(before,m.cargo)
     const saved=m.cargo
     m=new Missions(storage)
     assert.deepEqual(m.cargo,saved)
     transfers++
   }
 }
 assert(m.done,'stuck at '+m.current?.title+' '+m.stage+' '+m.order(state,v).id);assert(transfers>=19)
 assert.deepEqual(m.cargo,{cargo:0,aboard:0,saved:19,delivered:17})
 m.restart();assert.equal(new Missions(storage).index,0)
}
console.log('Eight missions, landing, splashdown, dive, catch and gentle climb, beacon guidance and checkpoint reloads passed at 20, 60 and 120 Hz')
