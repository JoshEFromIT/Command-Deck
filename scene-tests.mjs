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
// An outline that holds a point twice, a hair apart, gets a notch there when it is bevelled.
const notched=new Set(),Extruded=T.ExtrudeGeometry
T.ExtrudeGeometry=class extends Extruded{constructor(shape,options){
 super(shape,options);const {shape:edge,holes}=shape.extractPoints(options.curveSegments||12)
 for(const line of [edge,...holes])line.forEach((p,i)=>{const gap=p.distanceTo(line[(i||line.length)-1]);if(gap<1e-6&&(i||gap))notched.add(new Error().stack.split('\n').slice(2,4).join(' <').replace(/\s+at /g,' '))})
}}
globalThis.createImageBitmap=async()=>({width:512,height:512,close(){}})
globalThis.Path2D=class{}
globalThis.matchMedia=()=>({matches:false})
// The model loader decodes a one pixel image to find out whether WebP is supported.
globalThis.Image=class{set src(_){this.height=1;queueMicrotask(()=>this.onload?.())}}
const ctx=new Proxy({},{get:(o,k)=>o[k]??(()=>ctx)})
globalThis.document={createElement:()=>({getContext:()=>ctx}),createElementNS:()=>({addEventListener(){},removeEventListener(){}})}
// Models come from the ship's stores, as in the browser. Only the network is a folder here.
const network=globalThis.fetch;globalThis.fetch=file=>/^blob:/.test(file)?network(file):Promise.resolve(new Response(readFileSync(new URL('./dist/'+file,import.meta.url))))
URL.createObjectURL??=()=>'blob:';URL.revokeObjectURL??=()=>{}
const {supply}=await import('./dist/supply.js'),{arrived}=await import('./dist/models.js')
// A model that has come in still has to be read and put in its place.
const delivered=async()=>{await supply.settled();for(let n=-1;n!==arrived.length;){n=arrived.length;await new Promise(done=>setTimeout(done,20))}}
const {displays,floorAt}=await import('./dist/displays.js')
const {interior}=await import('./dist/interior.js')
const {universe,cruiser,weaponry,warpEffect}=await import('./dist/space.js')
const {filmicFX}=await import('./dist/cinema.js')
const {damageArt}=await import('./dist/faults.js')
const {amenities}=await import('./dist/amenities.js')
const {harbor}=await import('./dist/harbor.js')
const {rescuePod}=await import('./dist/rescue.js')
const {fixtures}=await import('./dist/fixtures.js')
const scene=new T.Scene(),s=new Ship(),panels=displays(),inside=interior(scene,panels.screens)
const ceiling=fixtures(scene),hull=cruiser(scene),fx=weaponry(scene,hull.hull,ceiling),sky=universe(scene),cinema=filmicFX(scene,hull,sky,ceiling),warp=warpEffect(scene)
const station=harbor(scene,hull.hull),faults=damageArt(inside),facilities=amenities(inside,panels),rescue=rescuePod(scene,inside)
// The smaller decks go up in steps, the bridge first.
assert(!inside.built.size);while(inside.work(0));assert.deepEqual([...inside.built.keys()],[0,1,2,3,4,5])
await delivered()
assert.deepEqual(supply.tally(),{here:30,all:30})
assert(arrived.length>60,'the models stand in the scene: '+arrived.length)
// The panel in the lift: a touch on a row goes to that deck, in the city to that stop, and beside the rows nowhere.
for(const [deck,stops] of [[0,decks.map((_,i)=>i)],[14,[14,15,16,17,18,19,0]]]){const rows=Math.ceil(stops.length/2),at=(row,x)=>floorAt({x,y:1-(72+row*300/rows)/384},{deck})
 stops.forEach((to,i)=>assert.equal(at(i%rows+.4,i<rows?.25:.75),to));assert.equal(at(-.4,.25),-1);assert.equal(at(rows+.4,.25),-1)}
let p={deck:0,x:0,z:41.5,look:0,levelY:0,docked:false,air:skyState(),nav:navState(),sector:'Vesper',planet:'Caldera',missions:new Missions(),walk:true,scan:-99,filter:-99,coffee:-99,bay:-99,survey:-99}
p.motion=motionState({orbit:0,elev:.2})
for(let d=0;d<decks.length;d++){
 // The larger decks are built on demand, so that is part of what is tested.
 if(d>5){assert(!inside.built.has(d));await inside.fetch();inside.prepare(d);await delivered();assert(inside.built.has(d))}
 p.deck=d;p.levelY=-6*d;p.z=41.5
 assert(inside.canMove(0,p.z,d))
 assert(!inside.canMove(0,39,d,false,true))
 for(let i=0;i<12;i++){s.update(.05);inside.update(s,p,.05)}
 assert(inside.canMove(0,39,d,false,true))
 for(let z=41;z>=27.6;z-=.17){p.z=z;inside.update(s,p,.05);assert(inside.canMove(0,z,d,false,true),'passage on deck '+d+' at '+z)}
 panels.update(s,p);facilities.update(s,p);faults.update(s,p)
 assert(inside.levels[d].visible)
}
// Whatever is not exactly `false` gets drawn, so a missing value would show what should be hidden.
scene.traverse(o=>assert.equal(typeof o.visible,'boolean','hidden or not? '+(o.name||o.type)+' at '+o.position.toArray()+' in '+(o.parent?.name||o.parent?.type)))
{// What light finds on each deck of the ship. Rooms without a window are tight, a window shows the
 // sky, every room sees lamps, and its reflections are taken from a spot with air around it.
 const {survey}=await import('./dist/radiance.js'),{grid,fill,meet,cube,OUTSIDE}=await import('./dist/voxels.js'),{zones,windowless:shut}=await import('./dist/rooms.js'),{rooms}=await import('./dist/floors.js')
 const glazed=new Set([0,2,3,4,5,14,...rooms.filter(r=>r.view&&!r.passage).map(r=>r.id)]),end=it=>{let r;do r=it.next();while(!r.done);return r.value}
 for(let d=0;d<decks.length;d++){
   const {parts,lamps}=end(survey([[inside.levels[d]],[inside.cab,-6*d]])),g=end(fill(grid(zones(d,false)),parts))
   for(const {id,eye} of zones(d,false)){
     const n=500,clear=g.data[cube(g,...eye)*4+3];let sky=0,light=0;assert(clear<128&&clear*g.size>.7,'room '+id+' takes its reflections from inside something')
     for(let i=0;i<n;i++){const y=1-(2*i+1)/n,r=Math.sqrt(1-y*y),t=i*2.3999632,{at}=meet(g,eye,[Math.cos(t)*r,y,Math.sin(t)*r]),o=at*4;assert(at>=0,'light cannot leave the grid');if(g.data[o]===OUTSIDE)sky+=1/n;else if(lamps[g.data[o+1]])light+=g.data[o+2]/255/n}
     assert(shut.has(id)?sky===0:glazed.has(id)?sky>.006:sky<.02,'room '+id+' sees '+(sky*100).toFixed(1)+' % sky');assert(light>.002,'room '+id+' has no lamps in sight: '+light.toFixed(4))
   }
 }
 console.log('Light reaches every room and leaks into none')
 // The same look around, but at what is really drawn. With the doors shut the rooms behind them are
 // left out, and still no wall, floor or ceiling may be missing from where she stands.
 const {entries,room}=await import('./dist/ship.js'),v=new Ship(),q={...p,out:false,lift:null,docked:false};inside.sealed=true
 for(let d=0;d<decks.length;d++){
   const hidden=[],gates=inside.doors.filter(g=>g.d===d).map(g=>g.leaves[0].parent).filter(o=>o.userData.loose);q.deck=d;q.levelY=-6*d;for(const o of gates)o.userData.loose=false
   for(const {id} of zones(d,false)){
     if(!entries[id]||id===9)continue
     const [x,z]=entries[id];q.x=x;q.z=z;for(let i=0;i<20;i++)inside.update(v,q,.1);assert.equal(room(x,z,d),id)
     inside.levels[d].traverse(o=>{if(o.userData.whole&&!o.visible){o.userData.whole=false;hidden.push(o)}})
     const {parts}=end(survey([[inside.levels[d]]])),g=end(fill(grid(zones(d,false)),parts)),n=500;let sky=0
     for(let i=0;i<n;i++){const y=1-(2*i+1)/n,r=Math.sqrt(1-y*y),t=i*2.3999632,{at}=meet(g,[x,-6*d+1.7,z],[Math.cos(t)*r,y,Math.sin(t)*r]);if(g.data[at*4]===OUTSIDE)sky+=1/n}
     for(const o of hidden.splice(0))o.userData.whole=true
     assert(shut.has(id)?sky===0:glazed.has(id)?sky<.08:sky<.02,'room '+id+' is drawn open to space: '+(sky*100).toFixed(1)+' % sky')
   }
   for(const o of gates)o.userData.loose=true
 }
 inside.sealed=false;console.log('Nothing is missing where doors are shut')
}
{// The ship once more, the way it goes up in the game: a step at a time, while the furniture comes in.
 // What arrives halfway stands in its place like everything else. What the game moves is still in one
 // piece: a group that has given a part of itself to the wall it hangs on must not move any more.
 const given=new Set(),leaving=[],{removeFromParent,add}=T.Object3D.prototype
 T.Object3D.prototype.removeFromParent=function(){const up=[];for(let o=this.parent;o;o=o.parent)up.push(o);if(this.isMesh)leaving.push(up);return removeFromParent.call(this)}
 T.Object3D.prototype.add=function(...all){for(const up of leaving.splice(0))for(const g of up.slice(0,Math.max(0,up.indexOf(this))))given.add(g);return add.apply(this,all)}
 const {levels}=await import('./dist/ship.js'),later=interior(new T.Scene(),panels.screens),v=new T.Vector3(),pose=o=>[o.position,o.quaternion,o.scale].map(k=>k.toArray()).join(),torn=[];await later.fetch()
 for(let d=0;d<levels.length;d++){
   while(!later.built.has(d)){later.prepare(d,0);await new Promise(done=>setImmediate(done))}
   await delivered();const level=later.levels[d];level.updateWorldMatrix(true,true)
   level.traverse(o=>{
     if(o.isMesh&&!o.isSkinnedMesh&&!o.isInstancedMesh){const at=o.geometry.attributes.position;for(let i=0;i<at.count;i+=7){v.fromBufferAttribute(at,i).applyMatrix4(o.matrixWorld);assert(Math.abs(v.x)<80&&Math.abs(v.y+6*d)<60&&Math.abs(v.z)<120,'deck '+d+' has a corner at '+v.toArray().map(Math.round))}}
   })
   const poses=new Map(),watch=new Ship(),q={...p,out:false,lift:null,docked:false,deck:d,levelY:-6*d,x:0,z:36};level.traverse(o=>{if(!o.isMesh&&!o.isBone)poses.set(o,pose(o))})
   for(let i=0;i<60;i++){watch.t+=.37;later.update(watch,q,.1)}
   for(const [o,was] of poses)if(pose(o)!==was&&given.has(o))torn.push('deck '+d+' at '+o.getWorldPosition(v).toArray().map(k=>k.toFixed(1)))
 }
 Object.assign(T.Object3D.prototype,{removeFromParent,add});assert.deepEqual(torn,[],'moves, but parts of it stay in the wall')
 console.log('Decks built while their furniture arrives are whole')
}
{// Only what open doors lead to is drawn: with her door shut a cabin is not there at all, and between
 // walls without a window neither is the world outside.
 const {entries}=await import('./dist/ship.js'),{FIRST}=await import('./dist/floors.js'),v=new Ship(),q={...p,out:false,lift:null,docked:false,levelY:-54,deck:9},wait=(x,z,t=2)=>{q.x=x;q.z=z;for(let i=0;i<t*30;i++)inside.update(v,q,1/30)}
 const goods=[];inside.levels[9].traverse(o=>{if(o.userData.whole)goods.push(o)});assert.equal(goods.length,9,'every room of the deck keeps its own things together')
 const shown=()=>goods.filter(o=>o.visible).length;wait(0,37);assert.equal(shown(),1,'from the corridor, only the corridor');wait(1.5,34);assert.equal(shown(),2,'a door opens onto one home');wait(7,34);assert.equal(shown(),1,'and shuts behind you');assert(inside.outlook)
 for(const [id,out] of [[6,false],[22,false],[2,true],[34,true]]){const [x,z,,d]=entries[id];if(d>=FIRST&&!inside.built.has(d))continue;q.deck=d;q.levelY=-6*d;wait(x+Math.sign(x)*2.5,z);assert.equal(inside.outlook,out,'room '+id+(out?' has a window':' has none'))}
 console.log('Rooms behind shut doors are left out')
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
// Every disaster, played through in the room it belongs to: nothing drawn is out of range, the
// captain is never walled in, and once the ship has been refitted no trace of it is left.
{
 const {theatre}=await import('./dist/stage.js'),{room}=await import('./dist/ship.js'),heard=[],stage=theatre(inside,{say(){},sound:n=>heard.push(n)})
 const blockers=inside.blockers.length,crew=inside.people.all.length,sound=x=>Number.isFinite(x)&&Math.abs(x)<200
 // Events are numbered for the life of the game, so each new ship carries on from the last.
 let told=1e4;const launch=()=>{const v=new Ship();v.frame.sequence=v.heard=told+=1e3;return v}
 for(const [name,{at,hidden}] of Object.entries(stage.sequences)){
   const v=launch(),q={...p,out:false,menu:'',tilt:0,walk:true,pace:1};[q.deck,q.x,q.z,q.look]=at||[1,0,34,0];q.levelY=-6*q.deck;if(!hidden)assert(stage.suits(name,q),name+' suits its room');assert(inside.canMove(q.x,q.z,q.deck),name+' start')
   for(let i=0;i<4;i++){v.update(.05);faults.update(v,q);stage.update(v,q,.05)}
   assert(stage.start(name,v,q));let thrown=0,aloft=0,dark=0,walled=0,falls=0,steps=0
   while(stage.director.active&&steps++<900){
     const dt=.05*q.pace;v.update(dt);faults.update(v,q);stage.update(v,q,dt);inside.update(v,q,dt)
     if(q.fall){falls++;if((q.fall.t+=dt)>3.8)q.fall=null}
     for(const a of inside.people.all)if(a.d===q.deck&&!a.lost&&!a.adrift){const {x,y,z}=a.g.position;assert(sound(x)&&sound(y)&&sound(z)&&y>=0&&y<3,name+' crew');if(a.air)thrown++}
     aloft=Math.max(aloft,q.loft);dark=Math.max(dark,q.dark);if(inside.sealed)walled++
     assert(inside.canMove(q.x,q.z,q.deck)||q.deck!==at?.[0],name+' leaves room to stand')
   }
   assert(!stage.director.active,name+' ends');assert.equal(q.pace,1);assert(dark>.2);assert(name==='firestorm'?walled:!walled,name+' doors');if(name==='weightless'||name==='doom')assert(aloft>.98)
   if(!hidden){assert(falls,name+' knocks you down');assert(thrown,name+' throws someone');assert(v.frame.missing+v.frame.wounded>0,name+' costs')}
   for(let i=0;i<200&&!q.settled;i++){v.update(.05);faults.update(v,q);stage.update(v,q,.05);inside.update(v,q,.05)}
   v.restored();for(let i=0;i<4;i++){v.update(.05);faults.update(v,q);stage.update(v,q,.05);inside.update(v,q,.05)}
   assert.equal(inside.blockers.length,blockers,name+' clears the deck');for(let i=0;i<400&&inside.people.all.some(a=>a.air);i++){v.update(.05);faults.update(v,q);stage.update(v,q,.05)}
   faults.update(v,q);assert.equal(inside.people.all.length,crew,name+' crew back');assert(!inside.people.all.some(a=>a.lost||a.adrift||a.down||a.air))
 }
 for(const n of ['blast','crash','groan','powerdown','firefront','glass'])assert(heard.includes(n),n+' is heard')
 // A hard hit near the captain starts one without being asked; one far away does not.
 const at=[2,0,27.6,0],go=(section,level)=>{const v=launch(),q={...p,out:false,menu:'',tilt:0,walk:true,pace:1};v.grade(level);[q.deck,q.x,q.z,q.look]=at;q.levelY=-12;for(let i=0;i<500;i++)stage.update(v,q,.05);const a=spots.spotOn(section,.5,.5);v.wreck(a.p,a.n,95);faults.update(v,q);stage.update(v,q,.05);const on=stage.director.name;v.restored();for(let i=0;i<4;i++){v.update(.05);faults.update(v,q);stage.update(v,q,.05)}return on}
 const spots=await import('./dist/structure.js');assert.equal(go('port','Catastrophic'),'');assert(go('engineering','Catastrophic'))
 stage.root.removeFromParent();inside.sealed=false
 console.log('Six disasters and the last moments played through in their rooms')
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
// With another number of lamps every surface would need another shader, so nobody adds one of their own.
{let lamps=0;scene.traverse(o=>{if(o.isPointLight||o.isSpotLight)lamps++});assert.equal(lamps,4)}
console.log('All fourteen decks, service paths, Haven, thirty models, animated crew, combat and ship transforms passed')

import {flySpace,ease} from './dist/motion.js'
import {nextHop} from './dist/stars.js'
const {startApproach,advance}=await import('./dist/approach.js')
for(const dt of [1/20,1/60,1/120]){
 const v=new Ship(),state={sector:'Vesper',planet:'Caldera',air:skyState(),orbit:0,elev:.2,sens:1}
 state.motion=motionState(state)
 let value
 const storage={getItem:()=>value,setItem:(_,str)=>{value=str}}
 let m=new Missions(storage),transfers=0
 const trip=id=>{
   v.speed=state.motion.target=0;if(id==='jump')state.dest=nextHop(state.sector,m.leg.sector)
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
 for(let guard=0;!m.done&&guard<260;guard++){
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
 assert(m.done,'stuck at '+m.current?.title+' '+m.stage+' '+m.order(state,v).id);assert(transfers>=27)
 assert.deepEqual(m.cargo,{cargo:0,aboard:0,saved:33,delivered:24})
 m.restart();assert.equal(new Missions(storage).index,0)
}
console.log('Twelve missions, landing, splashdown, dive, catch and gentle climb, beacon guidance and checkpoint reloads passed at 20, 60 and 120 Hz')
assert.deepEqual([...notched],[],'no outline holds a point twice');console.log('Every moulding has a clean outline')
