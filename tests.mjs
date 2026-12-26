import assert from 'node:assert/strict'
import {Ship,systems,entries,room} from './dist/ship.js'
import {readPad,bindings} from './dist/controls.js'
function run(s,time,trigger=false,step=1/60){
 for(let i=0;i<Math.round(time/step);i++)s.update(step,trigger)
}
for(const k of Object.keys(systems)){
 const s=new Ship();s.speed=80;s.drillStart(k)
 run(s,2);assert(s.incoming);run(s,2)
 assert(!s.running);assert(s.hp[k]<100);assert(s.shield<100)
 if(k==='air'){assert(s.o2<100);s.supply();assert.equal(s.o2,100);assert.equal(s.reserve,1)}
 if(k==='drive')assert(s.speedNow<=12)
 if(k==='field')assert(s.shield<=15)
 if(k==='guns'){s.fire();assert(s.cool>.7)}
 const to=s.estimate(k).to
 assert(s.assign(k));assert(!s.assign(k));assert.equal(s.parts,7)
 run(s,13);assert.equal(s.hp[k],to);assert(to<100);assert(!s.failed);assert(s.o2>80)
 console.log('Targeted hit and recovery',k)
}
for(const step of [.016,.05,.12]){
 const s=new Ship();s.drillStart('ambush');run(s,40,true,step);assert.equal(s.kills,3);assert(!s.failed);assert(!s.running)
 console.log('Ambush completed',step,s.hp)
}
let t=new Ship()
t.drillStart('air');run(t,42);assert(t.failed);t.restored();assert(!t.failed)
t.drillStart('ambush');run(t,120);assert(t.failed);t.restored()
t.assist=true;t.boost=true;t.auto=true;t.drillStart('ambush');run(t,62);assert(!t.failed);assert(!t.running);assert.equal(t.kills,3)
t.restored();t.drillStart('drive');t.stop();run(t,4);assert.equal(t.hp.drive,100)
for(let i=0;i<10;i++)assert.equal(room(entries[i][0],entries[i][1],entries[i][3]),i)
for(let i=0;i<16;i++){
 const pad={axes:[.1,.93,-.93,0],buttons:Array.from({length:16},(_,j)=>({pressed:i===j,value:0}))}
 const a=readPad(pad,[],.16);assert(a.active);assert.deepEqual(a.presses,[i]);assert(bindings[i])
 assert.equal(a.axes[0],0);assert(a.axes[1]>.8&&a.axes[2]<-.8)
 assert.equal(readPad(pad,a.held,.16).presses.length,0)
 const gone=readPad(null,a.held,.16);assert(!gone.active);assert.deepEqual(readPad(pad,gone.held,.16).presses,[i])
}
console.log('Recovery, auto, cancel, deck mapping and controller tests passed')


import {motionState,skyState,cruise,viewDynamics,flySpace,orbitHeight} from './dist/motion.js'
import {plan,route,endpoint} from './dist/passage.js'
import {sites,decks} from './dist/ship.js'

assert.equal(decks.length,6)
for(let k=14;k<entries.length;k++){
 const [x,z,heading,d]=entries[k]
 assert.equal(room(x,z,d),k)
}
const open=(x,z)=>Math.abs(x)<3&&z>=0&&z<=44
assert.equal(plan(open,0,28,12,35),null)
assert(route({x:0,z:28,deck:0},{canMove:open},endpoint(16,0)).lift)
for(const [k,[id,x,z,tx,tz,heading,d]] of Object.entries(sites)){
 assert.equal(room(tx,tz,d),id)
 const ship=new Ship();ship.drillStart(k);run(ship,5)
 const pressure=ship.pressure
 if(k==='hull')assert(pressure<100)
 ship.localService(k);assert(ship.isolated[k]);run(ship,1)
 assert(ship.pressure>=pressure)
 const target=ship.estimate(k,true).to;ship.localService(k);run(ship,4)
 assert.equal(ship.hp[k],target);assert.equal(ship.parts,7);assert(!ship.isolated[k])
}
let observed=[]
for(let fps of [20,60,120]){
 let s=new Ship(),p={air:skyState(),orbit:.3,elev:.258,sens:1,airborne:true}
 p.motion=motionState(p);s.speed=63
 Object.assign(p.air,{z:182,h:orbitHeight,entry:true})
 let old=p.air.h
 for(let i=0;i<12*fps;i++){
   cruise(p,s,{x:0,y:0},1/fps)
   assert(p.air.h<=old+.001);old=p.air.h
 }
 assert(p.air.h<85&&p.air.h>65&&!p.air.entry)
 observed.push(p.air.h)
 for(let i=0;i<fps;i++)cruise(p,s,{x:1,y:-1},1/fps)
 assert(p.air.bank<-.1&&p.air.h>old)
 const last=p.air.bank
 cruise(p,s,{x:0,y:0},1/fps)
 assert(Math.abs(last-p.air.bank)<.065)
 for(let i=0;i<fps*7;i++)cruise(p,s,{},1/fps)
 assert(Math.abs(p.air.bank)<.01)
 p.airborne=false;p.trip={type:'jump',fraction:0}
 assert.equal(viewDynamics(p,s,.02),0)
 p.trip.fraction=.55;assert(viewDynamics(p,s,.02)>.98)
 p.trip.fraction=1;assert.equal(viewDynamics(p,s,.02),0)
 p.trip=null
 flySpace(p,s,{x:1,y:.5},.1)
 assert(s.bearing>0&&s.bearing<.08&&s.angle>0)
}
assert(Math.max(...observed)-Math.min(...observed)<.25)
console.log('Pressure, isolation, local servicing and 20 / 60 / 120 Hz flight checks passed')


// Stores belong to the current voyage. Repeated inputs must be harmless.
{
 const s = new Ship()
 assert(!s.assign('air'));assert(!s.supply());assert(!s.service())
 assert.equal(s.parts,8);assert.equal(s.reserve,2);assert.equal(s.berth,2)
 s.hp.drive=15
 assert.equal(s.estimate('drive').to,53);assert.equal(s.estimate('drive',true).to,67)
 assert(s.assign('drive'));assert(!s.assign('hull'));assert(!s.service())
 run(s,6);assert.equal(s.hp.drive,53)
 assert(s.assign('drive'));run(s,6);assert.equal(s.hp.drive,86)
 assert(!s.assign('drive'));assert.equal(s.parts,6)
 s.localService('drive');s.localService('drive');run(s,2)
 assert.equal(s.hp.drive,91);assert.equal(s.parts,5)
 s.o2=30;assert(s.supply());assert.equal(s.o2,58)
 assert(s.supply());assert.equal(s.o2,86);assert(!s.supply());assert.equal(s.reserve,0)
 s.shield=0;s.cells=3;run(s,4);assert.equal(s.cells,0);assert.equal(s.shield,3)
 run(s,24,true);assert.equal(s.missiles,0);assert(!s.shotMissile);assert(s.shots>48)
 assert(s.service());assert.equal(s.hp.drive,97);assert.equal(s.berth,1)
 assert.equal(s.parts,8);assert.equal(s.reserve,1);assert.equal(s.missiles,12)
 s.hp.drive=0;s.parts=0;assert(s.service());assert.equal(s.hp.drive,18)
 assert.equal(s.parts,4);assert.equal(s.berth,0);assert(!s.service());assert.equal(s.parts,4)
 s.parts=0;s.assist=true;run(s,2);assert.equal(s.hp.drive,18);assert(!s.assign('drive'))
 s.hp.hull=0;run(s,.1);assert(s.failed);assert(s.stabilize());assert.equal(s.hp.hull,47)
 s.hp.hull=0;run(s,.1);assert(s.failed);assert(!s.stabilize())
 assert.equal(s.parts,0);assert.equal(s.berth,0)
 console.log('Repair limits, double-press protection, magazine, shield cells, oxygen, depot and last pod passed')
}
{
 const s=new Ship()
 s.hp.drive=30;assert(s.assign('drive'));run(s,1)
 s.damage('drive');assert.equal(s.hp.drive,0);run(s,7)
 assert(Math.abs(s.hp.drive-29)<.01)
 s.hp.drive=5;s.assist=true;s.parts=1;run(s,12)
 assert.equal(s.hp.drive,43);assert.equal(s.parts,0)
 console.log('Mid-repair damage and automatic repair budget passed')
}

import {gateSetting} from './dist/controls.js'
for(let i=-1;i<=11;i++){
 assert.equal(gateSetting(40+i*20,40,200),Math.max(0,Math.min(100,100-i*10)))
}
{
 const s=new Ship()
 s.drillStart('duel')
 s.locked=false;s.launchTorpedo();assert.equal(s.tubes,4)
 s.locked=true;s.launchTorpedo();s.launchTorpedo()
 assert.equal(s.tubes,3);assert.equal(s.enemyShield,100)
 run(s,3);assert.equal(s.enemyShield,71);assert.equal(s.enemy,100)
 s.launchTorpedo();assert.equal(s.tubes,3)
 run(s,2.5);s.enemyShield=0;s.launchTorpedo();assert.equal(s.tubes,2)
 run(s,3);assert.equal(s.enemy,56);assert(s.enemyDrive<100)
 const shield=s.shield
 s.enemyGun='Torpedo';s.evade=1;s.damage('hull')
 assert(s.dodged);assert.equal(s.shield,shield)
}
for(const fight of [true,false]){
 const s=new Ship();s.drillStart('duel')
 for(let i=0;i<1200&&s.running&&!s.failed;i++){
   if(fight&&i%115===0)s.launchTorpedo()
   s.update(.05,fight)
 }
 assert.equal(s.kills,Number(fight));assert.equal(!!s.failed,!fight)
}
console.log('Thrust detents, torpedo lock, flight time, reload, evasion and both duel outcomes passed')
