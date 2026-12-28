import assert from 'node:assert/strict'
import {Ship,systems,entries,room} from './dist/ship.js'
import {readPad,naturalPad,bindings} from './dist/controls.js'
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
{// Raw Xbox controllers as macOS browsers can expose them: triggers on axes, rearranged sticks,
 // face buttons in their raw order and the D-pad on a hat. Every button must reach its binding.
 const press=(n,...down)=>Array.from({length:n},(_,i)=>({pressed:down.includes(i),value:down.includes(i)?1:0}))
 // Xbox One / Series Bluetooth or raw HID: axes [LX, LY, RX, LT, RT, RY, _, _, _, hat].
 const bt={id:'Xbox Wireless Controller',mapping:'',connected:true,
   axes:[.2,-.3,.5,.8,-1,.6,0,0,0,-.9],buttons:press(17,0,3,6,7,10,11,13,14,16)}
 const b=readPad(bt,[],.16)
 assert.deepEqual(Array.from(b.axes.slice(0,4),v=>+v.toFixed(2)),[.05,-.17,.4,.52])
 assert.deepEqual(b.presses,[0,2,4,5,6,8,9,10,11,12],'A, X, shoulders, LT, Back, sticks and the hat D-pad line up')
 assert.ok(!b.presses.includes(7),'an idle right trigger does not fire')
 assert.equal(b.left,.9);assert.equal(b.right,0)
 assert.deepEqual(readPad(bt,b.held,.16).presses,[],'a held raw button does not repeat')
 // Xbox 360 / older raw HID: axes [LX, LY, LT, RX, RY, RT], D-pad and Start/Back in buttons.
 const old={id:'045e-028e-Xbox 360 Controller',mapping:'',connected:true,
   axes:[0,-.1,-.5,.5,.6,.8],buttons:press(15,1,2,4,5,6,7,8,9,10,11,12,13,14)}
 const o=readPad(old,[],.16)
 assert.deepEqual(Array.from(o.axes.slice(0,4),v=>+v.toFixed(2)),[0,0,.4,.52])
 assert.deepEqual(o.presses,[1,2,4,5,7,8,9,10,11,12,13,14,15],'raw face, shoulders, sticks, Start/Back and D-pad line up')
 assert.equal(o.left,.25);assert.equal(o.right,.9)
 // Xbox Nano on Mac HID: sticks on 0..3, triggers on 4/5, D-pad hat on 9, sparse buttons.
 const nano={id:'Xbox Wireless Controller (Vendor: 045e Product: 0b4f)',mapping:'',connected:true,
   axes:[.2,-.3,.5,.6,.8,-1,0,0,0,-.9],buttons:press(15,0,3,6,7,10,11,12,13,14)}
 const nm=readPad(nano,[],.16)
 assert.deepEqual(Array.from(nm.axes.slice(0,4),v=>+v.toFixed(2)),[.05,-.17,.4,.52])
 assert.deepEqual(nm.presses,[0,2,4,5,6,8,9,10,11,12],'Nano Mac buttons, triggers and hat reach their bindings')
 assert.equal(nm.left,.9);assert.equal(nm.right,0)
 // Compact raw HID: sticks on 0..3, triggers on 5/4, D-pad axes on 6/7.
 const compact={id:'Xbox Wireless Controller',mapping:'',connected:true,
   axes:[.2,-.3,.5,.6,-1,.8,-1,1],buttons:press(15,0,3,6,7,10,11,12,13,14)}
 const cm=readPad(compact,[],.16)
 assert.deepEqual(cm.presses,[0,2,4,5,6,8,9,10,11,13,14],'compact raw triggers and D-pad axes reach their bindings')
 assert.equal(cm.left,.9);assert.equal(cm.right,0)
 const macCompact=naturalPad(compact,true)
 assert.equal(macCompact.buttons[6].value,0);assert.equal(macCompact.buttons[7].value,.9)
 // A standard pad is never reinterpreted.
 const standard={id:'Xbox Wireless Controller',mapping:'standard',connected:true,
   axes:[0,0,0,0],buttons:press(17,0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16)}
 assert.deepEqual(readPad(standard,[],.16).presses,[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15])
}
console.log('Recovery, auto, cancel, deck mapping and controller tests passed')


import {motionState,skyState,viewDynamics,flySpace,orbitHeight} from './dist/motion.js'
import {fly,airState,top,entrySpeed,sea,keel,settled,afloat,toggle,toll,liftOff,crushDepth,stallSpeed} from './dist/aero.js'
import {ground,sites as places,terrain,reach} from './dist/world.js'
import {plan,route,endpoint} from './dist/passage.js'
import {sites,decks} from './dist/ship.js'

assert.equal(decks.length,14)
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
for(const fps of [20,60,120]){
 const s=new Ship(),p={air:skyState(),orbit:.3,elev:.258,sens:1,airborne:false,trip:{type:'jump',fraction:0}}
 p.motion=motionState(p);s.speed=63
 assert.equal(viewDynamics(p,s,.02),0)
 p.trip.fraction=.55;assert(viewDynamics(p,s,.02)>.98)
 p.trip.fraction=1;assert.equal(viewDynamics(p,s,.02),0)
 p.trip=null
 flySpace(p,s,{x:1,y:.5},.1)
 assert(s.bearing>0&&s.bearing<.08&&s.angle>0)
}
// ---- Air, ground and water. Each flight is a pilot function run at three frame rates.
{
 const plain={ground:()=>0},ocean={ground:()=>-150}
 const flight=(pilot,world,seconds,start={},fps=60)=>{
   const a=Object.assign(airState(),{h:top,v:entrySpeed,vh:-8,z:1100},start),log={events:[],peak:0,g:0,t:0,stall:0}
   for(;log.t<seconds;log.t+=1/fps){
     log.events.push(...fly(a,pilot(a,log.t),world,1/fps));log.peak=Math.max(log.peak,a.heat);log.g=Math.max(log.g,a.g);log.stall=Math.max(log.stall,a.stall)
     if(settled(a)||a.escape)break
   }
   return {a,...log}
 }
 const glide=a=>({y:a.h>90?.45:a.v<16?.35:0,thrust:a.h>90?.2:.02})
 const heights=[20,60,120].map(fps=>flight(glide,plain,14,{},fps).a.h)
 assert(Math.max(...heights)-Math.min(...heights)<1.5,'entry depends on frame rate '+heights)
 const easy=flight(glide,plain,150),steep=(shield)=>flight(()=>({y:1,thrust:.8}),plain,12,shield?{}:{manual:{shield:true}}).peak
 assert(settled(easy.a)&&easy.peak<1,'a shallow glide should land cool')
 assert(easy.events.every(e=>e.kind==='touch'&&e.damage<1)&&easy.a.gear===1)
 assert(steep(true)>easy.peak*1.4&&steep(false)>1.5&&steep(false)>steep(true)*1.6,'the shield should matter in a steep dive')
 // Full thrust and a raised nose reach space again; too little speed up high falls.
 const parked={h:0,v:0,z:0,gear:1,gearDown:true};liftOff(parked)
 const up=flight(()=>({y:-1,thrust:1}),plain,60,{...parked,vh:2.5})
 assert(up.a.escape&&up.t<45,'climb took '+up.t)
 const fall=flight(()=>({thrust:0}),plain,4,{h:320,v:18,vh:0})
 assert(fall.a.h<300&&fall.stall>.3&&stallSpeed(500)>stallSpeed(50))
 // The sea: a gentle arrival floats, ballast takes the ship under, blowing it brings her back.
 const down=flight(a=>({y:a.h>60?.45:.5,thrust:.25}),ocean,90)
 assert(down.events.some(e=>e.kind==='splash'))
 const boat=flight(()=>({}),ocean,18,{h:sea-keel+2.4,v:3,vh:0}).a
 assert(afloat(boat),'should float at rest')
 const sub=flight(()=>({y:1,thrust:.4}),ocean,20,{h:boat.h,v:3,vh:0}).a
 assert(sub.sub===1&&sub.depth>12&&sub.heat===0)
 const back=flight(a=>({y:a.sub===1?-1:0,thrust:.1}),ocean,60,sub).a
 assert(back.sub<1,'should surface')
 // Belly landings and dives past the limit cost hull; the crew's gear and shield can be overridden.
 const belly=flight(()=>({y:1,thrust:0}),{...plain,assist:false},14,{h:20,v:30,vh:-9,manual:{gear:true}})
 assert(belly.events.some(e=>e.damage>4))
 const s=new Ship();toll({heat:0,depth:crushDepth+20},s,2);assert(s.hp.hull<100)
 const hull=s.hp.hull;s.shield=0;toll({heat:2,depth:0},s,1);assert(s.hp.hull<hull)
 const a=airState();assert.equal(toggle(a,'gear'),true);assert.equal(toggle(a,'gear'),false);assert(a.manual.gear)
 s.jolt(60);assert(s.scars.hull>=0&&s.hp.hull>=4)
}
// ---- The ground the pilot sees is the ground the ship meets.
{
 for(const site of Object.values(places)){
   const land=site.kind==='land'
   if(land)assert(Math.abs(ground(site.x,site.z)-site.h)<1.2,site.name)
   else assert(ground(site.x,site.z)<sea-20,site.name+' needs deep water')
   assert(Math.hypot(site.x,site.z)<1350,site.name+' is outside the survey area')
 }
 for(let i=0;i<800;i++){const h=ground(Math.cos(i*2.4)*i*2,Math.sin(i*2.4)*i*2);assert(Number.isFinite(h)&&h>-260&&h<320)}
}
console.log('Pressure, isolation, entry, landing, stall, splashdown and dive checks passed at 20, 60 and 120 Hz')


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
 // The hull comes apart in view for a while before the voyage is over.
 s.hp.hull=0;run(s,3);assert(s.perish&&!s.failed);run(s,12);assert(s.failed);assert(s.stabilize());assert.equal(s.hp.hull,47)
 s.hp.hull=0;run(s,15);assert(s.failed);assert(!s.stabilize())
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
 for(let i=0;i<1500&&(s.running||s.perish)&&!s.failed;i++){
   if(fight&&i%115===0)s.launchTorpedo()
   s.update(.05,fight)
 }
 assert.equal(s.kills,Number(fight));assert.equal(!!s.failed,!fight)
}
console.log('Thrust detents, torpedo lock, flight time, reload, evasion and both duel outcomes passed')

{
 // Holograms: one Set, remembered, with room for a single one on a phone.
 const {folding,holograms}=await import('./dist/hud.js')
 let saved=null,phone=false
 const store={getItem:()=>saved,setItem:(_,v)=>{saved=v}},on=new Set()
 const root={classList:{toggle:(c,v)=>v?on.add(c):on.delete(c)},querySelectorAll:()=>[]}
 const hud=folding(root,store,()=>phone)
 hud.toggle('engine');assert(on.has('fold-engine')&&!on.has('fold-flight'))
 assert(folding(root,store,()=>phone).has('engine'),'a dismissed hologram stays dismissed after a reload')
 hud.toggle('engine');phone=true;hud.refresh();assert.equal(holograms.filter(k=>!hud.has(k)).length,1)
 hud.toggle('tactical');assert(!hud.has('tactical')&&hud.has('flight'));hud.focus('engine');assert(!hud.has('engine')&&hud.has('tactical'))
 hud.toggle('engine');hud.focus('flight');assert(hud.has('flight'),'combat must not reopen a cleared view')
 const {coat,wear,next}=await import('./dist/livery.js')
 let seen;const paint={color:{set:c=>{seen=c}}}
 coat(paint,1,2);assert.equal(seen,1);assert.equal(wear(next('Midnight')),'Pearl');assert.equal(seen,2);assert.equal(wear('unknown'),'Midnight');assert.equal(seen,1)
 console.log('Hologram and ship finish settings passed')
}

{
 // The hull as a structure: where hits land, what they open, and what closes them.
 const {Structure,sections,sectionAt,capacity}=await import('./dist/structure.js')
 const {ring,ringAt,pod,mirrored,truss,drum,strut,hardpoints}=await import('./dist/hullform.js')
 for(const [s,u,v,name] of [[ring,...ringAt(.1,.2),'bow'],[ring,...ringAt(1.7,.2),'starboard'],[ring,...ringAt(-1.7,.3),'port'],[pod,.5,.25,'starboardPod'],[mirrored(pod),.5,.1,'portPod'],[truss,.6,.25,'bridge'],[drum,.5,.75,'engineering'],[strut,.5,.2,'spine']])assert.equal(sectionAt(s.point(u,v)),name)
 const {spotOn}=await import('./dist/structure.js')
 for(const k in sections)for(const a of [0,.5,1])for(const b of [0,.5,1])assert.equal(sectionAt(spotOn(k,a,b).p),k,'every aimed strike lands in its section')
 const up=[0,1,0],near=hardpoints.plates.hull.p
 let f=new Structure()
 f.hit({p:near,n:up,force:15});assert(!f.wounds[0].deep&&!f.leak,'a graze only scorches')
 f.hit({p:near,n:up,force:80});assert.equal(f.wounds.length,1,'hits in one place share a hole');assert(f.leak>0)
 for(let i=0;i<60*6;i++)f.update(1/60);assert.equal(f.wounds[0].sealed,'field');assert.equal(f.leak,0);assert(f.missing>0&&f.missing<sections.port.crew)
 f.update(1/60,false);assert(f.leak>0,'losing power drops the field');for(let i=0;i<60*12;i++)f.update(1/60,false);assert.equal(f.wounds[0].sealed,'bulkhead')
 f.patch('hull');assert(!f.wounds[0].deep&&f.hp.port>=72)
 const pound=(f,n=4)=>{for(let i=0;i<n;i++)f.hit({p:hardpoints.plates.drive.p,n:up,force:90})},run=(f,t)=>{for(let i=0;i<60*t;i++)f.update(1/60)}
 f=new Structure();pound(f);assert(f.failing.starboardPod&&!f.shed.starboardPod,'a spent section fails before it goes')
 run(f,3);f.patch('drive');run(f,12);assert(!f.shed.starboardPod,'a repair in time saves it');pound(f);run(f,10)
 assert(f.shed.starboardPod&&f.thrust===.5,'an engine can be torn away');assert.equal(f.hit({p:hardpoints.plates.drive.p,n:up,force:90}),null)
 f=new Structure();f.collapse();run(f,12);for(const k in sections)assert.equal(!!f.shed[k],!!sections[k].tears,'a lost ship sheds every section that can break away')
 for(let i=0;i<40;i++)f.hit({p:ring.point(...ringAt(i*.7,.2+.02*(i%9))),n:up,force:40});assert(f.wounds.length<=capacity)
 const {Ship}=await import('./dist/ship.js'),v=new Ship();v.speed=80;const before=v.speedNow
 for(let i=0;i<4;i++)v.wreck(hardpoints.plates.drive.p,up,95);for(let i=0;i<60*10;i++)v.update(1/60);assert(v.frame.shed.starboardPod);v.speed=80;assert(v.speedNow<before*.6&&v.hp.drive<100);assert(!v.failed,'losing an engine is survivable')
 v.wreck(near,up,95);const air=v.pressure;for(let i=0;i<120;i++)v.update(1/60);assert(v.pressure<air,'an open breach vents the cabin')
 console.log('Hull sections, breaches, containment, crew loss and engine separation passed')
}

{
 // Whole battles, fought at speed by different captains.
 const {Battle,arcs,arcOf,classes,scenarios,battleSpool}=await import('./dist/battle.js'),{Ship}=await import('./dist/ship.js'),{sight,unsight}=await import('./dist/frames.js')
 const near=(a,b)=>assert(a.every((v,i)=>Math.abs(v-b[i])<1e-9))
 for(const v of [[1,2,3],[-4,.5,2]])near(unsight(sight(v,.7,-.3),.7,-.3),v)
 assert.equal(arcOf([0,0,-1]),'fore');assert.equal(arcOf([-3,0,1]),'port')
 const fight=(kind,captain,limit=400,seed=5)=>{
  const s=new Ship();s.t=seed;s.engage(kind);let n=0
  while(!s.report&&n++<limit*60)s.update(1/60,!!captain?.(s,s.battle))
  return s
 }
 const face=(s,h,away=1)=>{const g=Math.atan2(h.r[0]*away,-h.r[2]*away);s.bearing+=Math.atan2(Math.sin(g-s.bearing),Math.cos(g-s.bearing))*.02}
 for(const kind in scenarios){const s=fight(kind);assert.equal(s.report.outcome,'lost',kind+' cannot be ignored');assert(s.report.lost>0,'people are lost when nobody acts');assert(!s.battle&&s.perish);for(let i=0;i<60*15;i++)s.update(1/60);assert(s.failed)}
 const gunner=(s,b)=>{s.boost=true;if(b.current)face(s,b.current);if(s.tubes&&s.enemyShield<30)s.launchTorpedo();if(b.boarders)b.security(s);for(const k in s.hp)if(s.hp[k]<45)s.parts&&s.assign(k);return true}
 let s=fight('skirmish',gunner);assert.equal(s.report.outcome,'won');assert.equal(s.kills+s.report.driven>=2,true)
 s=fight('assault',gunner);assert.equal(s.report.outcome,'won');assert(s.report.time>60,'an assault is sustained')
 for(const seed of [5,11,23,37]){const r=fight('assault',gunner,400,seed).report;assert(r.destroyed+r.driven<=scenarios.assault.waves.flatMap(w=>w.ships).length,'no ship is counted twice')}
 // Escape: outrun them, or jump once the interdictor is dealt with.
 s=fight('skirmish',(s,b)=>{s.speed=84;s.surge=true;if(b.live[0])face(s,b.live[0],-1);if(b.threat)b.decoys&&b.decoy(s)},200);assert.equal(s.report.outcome,'escaped')
 s=new Ship();s.engage('siege');const b=s.battle;b.waves.forEach(w=>w.sent=true);const shrike=b.spawn('shrike',[0,0,-90]);b.target=shrike.id
 assert(b.jammer,'a Shrike in range blocks the jump');shrike.shield=0;b.aim='jammer';while(shrike.parts.jammer>35)b.strike(s,4,'Beam');assert(!b.jammer);assert(shrike.hull>0)
 // The siege lance can be broken by hitting her hard while it charges.
 b.enter(shrike,'siege',6.5);b.strike(s,60,'Torpedo');assert.notEqual(shrike.mode,'siege')
 // A weak arc lets a hit through; a strong one on another side does not help.
 for(const k of arcs)b.arc[k]=k==='fore'?0:100;b.level(s)
 const hull=s.hp.hull;b.shots=[];b.launch(shrike,s,'torpedo');b.shots[0].duration=0;b.shots[0].evade=0;b.land(b.shots[0],s);assert(s.hp.hull<hull)
 // Boarders cost lives until security clears them, or the compartment opens to space.
 b.boarders={section:'port',n:5,t:0,beat:0};const crew=s.frame.aboard.port;for(let i=0;i<60*14;i++)b.boarding(s,1/60);assert(s.frame.aboard.port<crew||!b.boarders)
 b.boarders={section:'port',n:3,t:0,beat:0};b.rest=0;b.team=0;assert(b.security(s));for(let i=0;i<60*40&&b.boarders;i++){b.boarding(s,1/60);if(!b.team&&!b.rest)b.security(s)}assert(!b.boarders)
 b.decoys=1;b.launch(shrike,s,'missile');assert(b.decoy(s));assert(!b.decoy(s))
 assert.equal(classes.kestrel.capital,undefined);assert(battleSpool>2.4)
 console.log('Battle tactics, shield arcs, boarding, interdiction, escape and debriefs passed')
}

{
 // The saucer is closed: every point inside the rim has hull above and below it.
 const {thickness,deck,belly,ring,ringAt,frame,saucerAt}=await import('./dist/hullform.js'),{sections,sectionAt}=await import('./dist/structure.js')
 for(let i=0;i<48;i++)for(const r of [.5,2,3.4,4.6,5.2,7,9])for(const t of [thickness(...saucerAt(i*Math.PI/24,r))])assert(t&&t[0]>t[1]+.25,'solid at '+i+' '+r)
 assert.equal(thickness(0,9),null)
 for(let i=0;i<12;i++)for(const v of [.3,.6,.9]){const u=i/12+.01;assert(frame(deck,u,v).n[1]>.3);assert(frame(belly,u,1-v).n[1]<-.3)}
 for(const s of [deck,belly])for(let i=0;i<40;i++)assert(sections[sectionAt(s.point(i/40,.4))])
 // The list of damaged places, and where the camera stands to see each one.
 const {trouble,following,reachable,vantage,alarm}=await import('./dist/trouble.js'),{Ship}=await import('./dist/ship.js')
 const s=new Ship();assert.deepEqual(trouble(s),[]);assert.equal(following([],''),null)
 const p=ring.point(...ringAt(-1.6,.2));s.wreck(p,[0,1,0],80);s.wreck([3.1,-.48,-9.6],[0,-1,0],24)
 const list=trouble(s);assert.equal(list[0].section,'port');assert.equal(list[0].label,'Open to space');assert(list.some(o=>o.system==='hull'))
 const out=reachable(list,{walk:false,out:true});assert(out.length===2&&out.every(o=>o.p));assert.equal(reachable(list,{walk:true,out:false}).length,list.length)
 let at='',seen=[];for(let i=0;i<out.length;i++){at=following(out,at).key;seen.push(at)};assert.equal(new Set(seen).size,out.length);assert.equal(following(out,at).key,seen[0])
 for(const o of out)assert(vantage(o.p,o.n).reduce((t,v,k)=>t+v*o.n[k],0)>.6,'the camera faces the damage')
 const e=alarm(s.frame,0);assert.equal(e.section,'port');assert.equal(alarm(s.frame,e.id),null)
 console.log('Closed saucer, damage tour and camera positions passed')
}

{
 // Where a hole in the hull shows inside, and how it is closed by hand.
 const {openings,opening,torn}=await import('./dist/rooms.js'),{spotOn,sections}=await import('./dist/structure.js'),{Ship,weldTime}=await import('./dist/ship.js'),{reachable,trouble}=await import('./dist/trouble.js')
 for(const k in sections){const at=opening({section:k,p:spotOn(k,.5,.5).p});assert.equal(!!at,sections[k].crew>0,k+' is seen from inside only if people are there')}
 assert.notEqual(opening({section:'port',p:[-7,1,-10]}),opening({section:'port',p:[-7,1,-3]}),'fore and aft of the saucer are different rooms')
 const s=new Ship(),w=s.frame.hit({...spotOn('port',.5,.5),force:70}),parts=s.parts,run=t=>{for(let i=0;i<t*60;i++)s.update(1/60)}
 s.frame.hit({...spotOn('portPod',.5,.5),force:70})
 assert.equal([...torn(s.frame).values()][0],w);assert(s.leak>0)
 assert(reachable(trouble(s),{walk:true,out:false}).every(o=>o.section!=='portPod'))
 assert(s.mend(w));assert.equal(w.sealed,'bulkhead');assert.equal(s.leak,0)
 assert(s.mend(w));assert(!s.mend(w),'one weld at a time');run(weldTime/2);assert(w.deep);run(weldTime/2+.1)
 assert.equal(w.sealed,'plate');assert(!w.deep);assert.equal(s.parts,parts-1);assert(s.frame.hp.port>=60);assert(!s.mend(w))
 console.log('Openings, bulkhead shutters and hull welding passed')
}

{
 // Damage levels: one table drives holes, chains, casualties and the reactor.
 const {Structure,severities,strikes,spotOn,sections,capacity}=await import('./dist/structure.js'),{Ship}=await import('./dist/ship.js'),{sectionOf,housing}=await import('./dist/rooms.js')
 const run=(s,t)=>{for(let i=0;i<t*60;i++)s.update(1/60)},total=Object.values(sections).reduce((n,v)=>n+v.crew,0),all=s=>s.frame.crew+s.frame.missing+s.frame.away
 const after=(level,section,t=12)=>{const s=new Ship();s.grade(level);const a=spotOn(section,.5,.5);s.wreck(a.p,a.n,95);run(s,t);assert.equal(all(s),total,'everyone is accounted for');assert(s.frame.wounds.length<=capacity);return s}
 const down=s=>s.frame.missing+s.frame.wounded+s.frame.away
 for(const section of ['port','bridge','engineering']){
   const [a,b,c]=Object.keys(severities).map(level=>after(level,section))
   assert(Math.max(...a.frame.wounds.map(w=>w.r))<Math.max(...c.frame.wounds.map(w=>w.r)));assert(a.frame.wounds.length<=b.frame.wounds.length&&b.frame.wounds.length<c.frame.wounds.length,section+' chains');assert(down(a)<down(c),section+' losses')
 }
 assert.equal(strikes.at(-1)[2],'Catastrophic')
 // The choice outlives a refit, and an unknown name changes nothing.
 {const s=new Ship();s.grade('Severe');s.grade('Nonsense');s.restored();assert.equal(s.frame.level,'Severe')}
 // A failing section puts people into lifeboats, and they come back when it is quiet.
 {const s=new Ship();s.frame.hp.port=5;const a=spotOn('port',.5,.5);s.wreck(a.p,a.n,58);s.frame.chains.length=0;run(s,12);assert(s.frame.away>0);assert.equal(all(s),total);const away=s.frame.away;run(s,60);assert(s.frame.away<away);assert.equal(all(s),total)}
 // Reactor: repaired, ejected with two presses, or the ship is lost.
 const critical=()=>{const s=new Ship();s.grade('Catastrophic');const a=spotOn('engineering',.5,.5);for(let i=0;i<4&&!s.core;i++){s.wreck(a.p,a.n,95);run(s,.1)}assert(s.core,'reactor critical');s.frame.chains.length=0;return s}
 {const s=critical();s.hp.drive=60;run(s,1);assert.equal(s.core,null);assert(!s.ejected&&!s.perish)}
 {const s=critical();assert(!s.ejectCore());assert(s.core);assert(s.ejectCore());assert(s.ejected);assert(s.estimate('drive').blocked.startsWith('No reactor'));run(s,8);assert(!s.perish);s.speed=100;assert(s.speedNow<12);s.berth=1;s.job=null;s.service();assert(!s.ejected)}
 {const s=critical();s.ejectCore();run(s,6);assert(s.core&&!s.core.armed,'arming lapses');s.hp.hull=100;run(s,42);assert(s.perish>0||s.failed)}
 for(const [k,list] of Object.entries(housing))for(const [d,r] of list)assert.equal(sectionOf(d,r),k)
 console.log('Damage levels, chain blasts, casualties, lifeboats and reactor passed')
}

{
 // Disaster sequences: cue sheets are in order, use verbs the stage knows, and always give time,
 // weight and light back at the end, however the frames fall.
 const {sequences,verbs,Director,fitting}=await import('./dist/sequences.js')
 for(const [k,{beats,length,harm,hidden,at}] of Object.entries(sequences)){
   assert(beats.every(([t,verb],i)=>verbs.includes(verb)&&t>=(beats[i-1]?.[0]??0)&&t<length),k+' cue sheet');assert(harm<=100);assert(hidden||at.length===4,k+' has a place')
   for(const dt of [1/20,1/60,.3]){
     const d=new Director(),told=[];assert(d.start(k));let slowest=1,lightest=1,n=0;while(d.active&&n++<5000){d.update(dt,(...a)=>told.push(a));slowest=Math.min(slowest,d.pace);lightest=Math.min(lightest,d.gravity)}
     assert.equal(told.length,beats.length,k+' plays every beat once');assert.deepEqual(told.map(a=>a[0]),beats.map(b=>b[1]))
     assert.equal(d.pace,1);assert.equal(d.gravity,1);assert.equal(d.darkness,0);assert(!d.shut);assert(slowest>=0&&slowest<=1)
     if(k==='weightless'&&dt<.1)assert(lightest<.01,'gravity goes entirely')
     for(let i=0;i<100;i++)d.update(.05,()=>assert.fail('nothing after the end'));assert.equal(d.trauma,0)
   }
 }
 {const d=new Director();assert(!d.start('picnic'));d.start('surge');d.update(8,()=>{});d.stop();assert(!d.active&&d.pace===1&&d.gravity===1)}
 // Whatever happens and wherever, the answer is a sequence that exists, or nothing.
 for(const kind of ['breach','critical','failing'])for(let i=0;i<64;i++){const name=fitting({kind,reactor:!!(i&1),passage:!!(i&2),bridge:!!(i&4),outer:!!(i&8),wrecked:!!(i&16)},(i*.37)%1);assert(name===''||sequences[name]&&!sequences[name].hidden)}
 console.log('Disaster cue sheets, timing and recovery passed')
}

// The larger decks, the people on them and the orders that can hurt them.
{
 const {plan:floors,rooms,free,rise,entry,points,FIRST}=await import('./dist/floors.js'),{company,line,nameOf,CROWD}=await import('./dist/company.js'),{duties}=await import('./dist/duties.js'),{decks:names,levels,entries:doorways}=await import('./dist/ship.js')
 const handled=(await import('node:fs')).readFileSync(new URL('./dist/game.js',import.meta.url),'utf8')
 const flood=d=>{const seen=new Set(['0,74']),list=[[0,74]];while(list.length){const [x,z]=list.pop();for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){const k=[x+a,z+b],h=rise(k[0]/2,k[1]/2,d)-rise(x/2,z/2,d);if(!seen.has(k.join())&&Math.abs(h)<.7&&free(k[0]/2,k[1]/2,d)){seen.add(k.join());list.push(k)}}}return seen}
 for(let d=FIRST;d<levels.length;d++){
  const land=flood(d),near=(x,z,r=1.6)=>{for(let a=-r;a<=r;a+=.5)for(let b=-r;b<=r;b+=.5)if(land.has([Math.round((x+a)*2),Math.round((z+b)*2)].join()))return true}
  for(const r of rooms.filter(r=>r.deck===d)){const [x,z]=entry(r);assert(free(x,z,d)&&near(x,z,.5),r.name+' can be walked to')}
  for(const o of points.filter(o=>o.deck===d)){assert(near(o.x,o.z,o.radius),levels[d]+' '+o.name+' can be reached');assert(duties[o.action]||handled.includes("'"+o.action+"'"),o.action+' does something')}
  const staff=company(d);assert(staff.length>3&&staff.length<=(floors[d-FIRST].crowd||CROWD));const s={...new (await import('./dist/ship.js')).Ship(),alert:false};for(const [,x,z,body,o] of staff){assert(body>=0&&body<8);assert(Math.abs(x)<26&&z>-23&&z<40);assert(line(o,s,d).length>4&&nameOf(o.coat).includes(' '));if(o.calls)for(let i=0;i<o.calls.length;i++)assert(plan((x,z)=>free(x,z,d),...o.calls[i],...o.calls[(i+1)%o.calls.length]),levels[d]+' round '+o.calls)}
 }
 const {Habitat,RESIDENTS,quarters}=await import('./dist/habitat.js'),run=(h,t,o)=>{for(let i=0;i<t*20;i++)h.update(.05,o)},whole=h=>Math.round(h.list.reduce((n,d)=>n+d.civil,0))
 let h=new Habitat();run(h,60);assert.equal(whole(h),RESIDENTS);assert.equal(h.dead,0);assert.equal(quarters.length,names.length)
 h.order(7,'vent');run(h,30);assert(h.dead>20,'opening a full deck to space kills the people on it');assert(h.morale<60);assert.equal(whole(h)+h.dead,RESIDENTS);assert(h.news.some(e=>e.civil))
 h=new Habitat();h.order(7,'clear');run(h,40);h.order(7,'vent');run(h,30);assert.equal(h.dead,0,'warned first, everyone lives');assert(h.list[7].air<1);h.order(7,'vent');h.order(7,'clear');run(h,90);assert(h.list[7].air>99&&h.list[7].civil>5,'and comes back')
 h=new Habitat();const load=h.load;h.order(12,'power');assert(h.load<load&&h.spare>.02);run(h,20);assert(h.list[12].air<100)
 const {Ship}=await import('./dist/ship.js');let s=new Ship();const tick=t=>{for(let i=0;i<t*60;i++)s.update(1/60)}
 assert(!s.command(7,'vent'),'a grave order asks twice');assert(!s.hab.list[7].vent);assert(s.command(7,'vent'));assert(s.hab.list[7].vent)
 s=new Ship();s.speed=80;const quick=s.speedNow;s.command(13,'power');assert(s.speedNow<quick*.5,'a dark reactor deck slows her');s.command(13,'power');s.command(5,'power');const shots=s.shots;s.fire();assert.equal(s.shots,shots,'no power, no guns')
 s=new Ship();tick(1);for(const i of [1,8,9])s.command(i,'clear');tick(50);assert(!s.jettison('port'));assert(s.jettison('port'));tick(1);assert(s.frame.shed.port);assert(s.frame.missing<6&&s.hab.dead<4,'an evacuated section takes nobody with it: '+s.frame.missing+', '+s.hab.dead)
 s=new Ship();tick(1);s.jettison('starboard');s.jettison('starboard');tick(1);assert(s.frame.missing>30&&s.hab.dead>5,'and a full one does');assert(s.log.length)
 console.log('Eight larger decks, six city districts, residents, compartment orders and jettison passed')
}
{// A railing guards an open edge. Along a wall it would lie in one plane with the panels there, and flicker.
 const {rails,walls,deckOf,FIRST}=await import('./dist/floors.js');let count=0
 for(let d=FIRST;deckOf(d);d++)for(const r of rails(d)){count++;assert(!walls(d).some(w=>w.axis===r.axis&&Math.abs(w.at-r.at)<.2&&Math.min(w.b,r.b)-Math.max(w.a,r.a)>.05),'a railing along a wall on deck '+d+' at '+r.axis+r.at)}
 assert(count>20);console.log('Railings only at open edges')
}
{
 // Eight homes from four plans: whichever way a plan is turned, everything in it stands inside the
 // walls, its owner can get to it, and whoever lives there is where the plan says, facing what they do.
 const {homes,planOf,onto,furnishing,residents,DEPTH}=await import('./dist/homes.js'),{rooms,free,footprint,deckOf,clear}=await import('./dist/floors.js'),{company,line}=await import('./dist/company.js'),{Ship}=await import('./dist/ship.js')
 const cabins=rooms.filter(r=>r.home!==undefined),said=new Set();assert.equal(cabins.length,homes.length);assert.equal(new Set(homes.map(h=>h.who)).size,homes.length)
 const doors=deckOf(cabins[0].deck).doors,folk=company(cabins[0].deck),s=new Ship();s.hab.morale=90
 for(const c of cabins){
   const k=c.home,h=homes[k],side=c.x[0]<0?-1:1,z0=c.z[0],things=furnishing(k,side,z0),{at,turn}=onto(h,side,z0),deck=c.deck,within=(x,z,a=0)=>x>c.x[0]-a&&x<c.x[1]+a&&z>c.z[0]-a&&z<c.z[1]+a
   // Mirroring keeps every distance, and a quarter turn always means the window.
   const [a,b,e]=[at(1,2),at(4,6),at(1+Math.sin(Math.PI/2),2)];assert(Math.abs(Math.hypot(a[0]-b[0],a[1]-b[1])-5)<1e-9);assert(Math.hypot(a[0]+Math.sin(turn(Math.PI/2))-e[0],a[1]+Math.cos(turn(Math.PI/2))-e[1])<1e-9,h.who+' looks out')
   for(const f of things){const w=footprint(f)||[0,0];assert(within(f[1]-w[0]/2,f[2]-w[1]/2,.12)&&within(f[1]+w[0]/2,f[2]+w[1]/2,.12),h.who+': the '+f[0]+' is inside the cabin')}
   // Walk in through the door and round the whole home.
   const door=doors.find(d=>d[4]===k),land=new Set(),key=(x,z)=>Math.round(x*5)+','+Math.round(z*5),list=[[side*3.35,door[1]]];assert(clear(door)<1,'a home has a door of its own size')
   while(list.length){const [x,z]=list.pop();if(land.has(key(x,z))||!within(x,z)||!free(x,z,deck))continue;land.add(key(x,z));for(const [i,j] of [[.2,0],[-.2,0],[0,.2],[0,-.2]])list.push([x+i,z+j])}
   const near=(x,z,r)=>{for(let i=-r;i<=r;i+=.2)for(let j=-r;j<=r;j+=.2)if(Math.hypot(i,j)<=r&&land.has(key(x+i,z+j)))return true;return false}
   assert(land.size>560,h.who+' has room to walk: '+(land.size/25).toFixed(1)+' m2');assert([3.6,5,6.4].some(b=>near(...at(DEPTH-.75,b),.8)),h.who+' can stand at the window')
   for(const f of things)if(/^(berth|settee|galley|closet|dining|bureau|hooks|washroom)$/.test(f[0]))assert(near(f[1],f[2],2),h.who+' can reach the '+f[0])
   for(const who of residents(k,side,z0)){
     const seat=things.filter(f=>/^(chair|armchair)$/.test(f[0])).map(f=>Math.hypot(f[1]-who.x,f[2]-who.z)),ahead=things.some(f=>{const x=f[1]-who.x,z=f[2]-who.z,d=Math.hypot(x,z);return d>.3&&d<2.3&&(x*Math.sin(who.yaw)+z*Math.cos(who.yaw))/d>.45})
     assert(who.sit?Math.min(...seat)<.42:near(who.x,who.z,.35),who.name+(who.sit?' sits on a chair':' stands on open floor'));assert(ahead||who.clip==='read',who.name+' has something in front of them')
     const me=folk.find(([,x,z,,o])=>o.name===who.name&&x===who.x&&z===who.z);assert(me,who.name+' is at home');if(who.says)for(let i=0;i<4;i++){const l=line(me[4],s,deck);assert(who.says.includes(l));said.add(l)}
   }
   assert(!folk.some(([,x,z,,o])=>within(x,z)&&!o.name),'nobody else sits at '+h.who+'’s')
 }
 assert(said.size>20,'and they have things to say');console.log('Eight homes, their owners and the way through them passed')
}
{
 // Concord: the lane, the gate, the berth, and hands on or off all the way in.
 const {cityState,closeCity,setSail,passage,breakOff,distance,course,harbour}=await import('./dist/harbourmaster.js')
 const {berth,gate}=await import('./dist/concord.js'),{room}=await import('./dist/docking.js')
 const fresh=()=>{const p={harbour:'Concord',sector:'Vesper',nav:{city:cityState(),charging:false,clear:null},docked:false,sail:null,trip:null},s={bearing:.8,angle:.2,speedNow:0,t:0,said:[],hurt:0,say(x){this.said.push(x)},jolt(n){this.hurt+=n}};return {p,s}}
 const run=(p,s,stick,limit=240)=>{let t=0;const cues=[];while(p.trip&&t<limit){passage(p,s,typeof stick==='function'?stick(p.sail):stick,.05,c=>cues.push(c));t+=.05}return {t,cues}}
 {const {p,s}=fresh();setSail(p,s,'dock');const {t,cues}=run(p,s,{})
  assert(p.docked&&!p.trip,'she docks by herself');assert(t>25&&t<75,'the run in takes '+t.toFixed(0)+' s');assert.equal(s.hurt,0);assert.equal(p.sail.x,berth[0]);assert(['radio','shift','couple','lift','door'].every(c=>cues.includes(c)))
  assert(Math.abs(s.bearing-course)<1e-9);setSail(p,s,'undock');const out=run(p,s,{});assert(!p.docked&&!p.sail,'and leaves again');assert(out.t<60);assert(distance(p.nav.city.range)>gate.front,'clear of the gate')}
 {const {p,s}=fresh();s.bearing=course;s.angle=0;s.speedNow=100;p.nav.city.range=1;let t=0;while(!closeCity(p.nav.city,s,.05)){t+=.05;assert(t<60)}assert(t>6);setSail(p,s,'dock',true);assert(p.sail.manual&&Math.abs(p.sail.z-distance(0))<40)
  // A steady hand passes without a mark; a careless one meets the gate.
  const steady=run(p,s,d=>({throttle:.5,x:0,y:0}));assert(p.docked);assert.equal(s.hurt,0)}
 {const {p,s}=fresh();s.bearing=course;p.nav.city.range=0;setSail(p,s,'dock',true);run(p,s,d=>({throttle:1,x:d.z>600?.5:0,y:0}));assert(s.hurt>0,'the gate scrapes a ship that is off the lane');assert(p.docked)}
 {const {p,s}=fresh();s.bearing=course;p.nav.city.range=0;setSail(p,s,'dock',true);for(let i=0;i<40;i++)passage(p,s,{throttle:.6},.05,()=>{});assert(breakOff(p,s)&&!p.trip);assert(p.nav.city.range<0&&distance(p.nav.city.range)>gate.front)}
 assert(room(gate.z)<gate.bore/2&&harbour({harbour:'Concord',sector:'Vesper'})&&!harbour({harbour:'Haven',sector:'Vesper'}))
 console.log('Concord approach, gate, berth and departure passed')
}
{
 // The chart: every system can be reached, hazards act and pass, and missions follow the course.
 const {stars,charted,linked,plot,nextHop,weather,weatherState}=await import('./dist/stars.js')
 for(const a of charted){const q=stars[a];assert(q.planet&&q.survey&&q.note);assert(q.giant||q.ground.soil.length===2);for(const b of charted){const path=plot(a,b);assert(a===b?!path.length:path.at(-1)===b,a+' to '+b);let at=a;for(const k of path){assert(linked(at,k));at=k}}}
 assert.equal(nextHop('Vesper','Harrow'),'Lyra');assert.equal(plot('Vesper','Morrow').length,2)
 const w=weatherState(),s=new Ship();let warned=0,low=100;for(let t=0;t<200;t+=.1){const n=weather(w,'Cinder',s,{open:true,dt:.1,roll:()=>.5});if(n.say)warned++;low=Math.min(low,s.shield)}assert(warned>=2,'flares give warning');assert(low<70,'and cost shields')
 let raids=0;const v=weatherState();for(let t=0;t<400;t+=.1)if(weather(v,'Harrow',s,{open:true,dt:.1,roll:()=>0}).attack)raids++;assert(raids>=2)
 const {contracts}=await import('./dist/missions.js');for(const c of contracts)for(const l of c.legs)assert(l.sector in stars,c.title)
 console.log('Seven systems, routes, hazards and missions among them passed')
}
{
 // The transit of Concord: every pair of stops, clear of every building, and the way aboard and ashore.
 const {trip,harbourStop,line}=await import('./dist/transit.js'),{districts,axes}=await import('./dist/districts.js'),{plots,add,dot}=await import('./dist/concord.js'),{hop,platform,cab}=await import('./dist/passage.js'),{ASHORE}=await import('./dist/floors.js')
 const stops=[harbourStop,...districts],walls=plots();let near=99
 for(const a of stops)for(const b of stops)if(a!==b){
  const t=trip(a,b);assert(t.length>7&&t.length<15,a.name+' to '+b.name+' takes '+t.length.toFixed(1)+' s')
  for(const p of line(a,b))for(const w of walls){const v=add(p,w.o,-1),x=Math.max(0,Math.abs(dot(v,w.right))-w.w/2),y=dot(v,w.up),z=Math.max(0,Math.abs(dot(v,w.fwd))-w.d/2);near=Math.min(near,Math.hypot(x,Math.max(0,-y,y-w.h),z))}
  let last=t.pose(0);assert(last.fade>.9&&t.pose(t.length).fade>.9);for(let i=0;i<=t.length;i+=.05){const now=t.pose(i);assert(Math.hypot(...add(now.at,last.at,-1))<9,'no jump on the line');assert(Math.abs(dot(now.up,now.look))<.02);assert(dot(now.up,last.up)>.9,'the car never flips over');last=now}
 }
 assert(near>6,'cars keep clear of the towers: '+near.toFixed(1))
 for(const d of districts){const f=axes(d.site);for(const k of 'xyz')assert(Math.abs(Math.hypot(...f[k])-1)<1e-6);assert(Math.abs(dot(f.x,f.y))+Math.abs(dot(f.y,f.z))<1e-6)}
 assert.deepEqual(hop(3,ASHORE+2),{goal:cab,to:0});assert.deepEqual(hop(0,ASHORE+2),{goal:platform,to:ASHORE+2,tube:true});assert.deepEqual(hop(ASHORE+1,4),{goal:cab,to:0,tube:true});assert.deepEqual(hop(ASHORE,ASHORE+5),{goal:cab,to:ASHORE+5,tube:true});assert.equal(hop(2,2),null)
 // What the city does for a ship: each service leaves her better off, and none of them raises the dead.
 const {services}=await import('./dist/services.js'),{Ship}=await import('./dist/ship.js'),s=new Ship(),p={sector:'Vesper',visited:new Set(['Vesper','Lyra','Morrow']),sky:{due:9}},said=[],opened=[],c={s,p,sound(){},menu:k=>opened.push(k),inside:{people:{muster(){}}}};s.say=x=>said.push(x)
 s.hp.drive=30;s.parts=1;s.missiles=2;s.hab.dead=4;s.hab.civil-=4;s.frame.missing=9;s.frame.wounded=3;s.hab.food=40;s.hab.meds=20;s.cells=50
 services.refit(c);assert(s.spotless&&s.frame.missing===9,'a refit mends steel, not people');services.recruit(c);assert(s.frame.missing===0&&s.hab.dead===0);s.frame.wounded=3;services.admit(c);assert.equal(s.frame.wounded,0)
 services.spares(c);assert(s.missiles===24);services.provisions(c);assert(s.hab.food>60);services.medstores(c);assert.equal(s.hab.meds,100);s.parts=2;services.trade(c);assert(s.parts===3&&s.cells===30);const held=s.cells;services.publish(c);assert(s.cells>held);services.publish(c);assert(said.at(-1).includes('Nothing new'))
 for(const k of ['transit','starchart','brief'])services[k](c);assert.deepEqual(opened,['transit','chart','missions']);for(const k of ['berths','leave','review','inspect','wellness','gaze','forecast'])services[k](c);assert(said.every(x=>x.length>8&&!x.includes('undefined')&&!x.includes('NaN')))
 console.log('Concord transit, routes ashore and city services passed')
}
{
 // The conn: the same hands-on code the game runs, flown without a screen.
 const {conn}=await import('./dist/conn.js'),{guide,grade,call,slope,pace}=await import('./dist/glide.js'),{programmes}=await import('./dist/autopilot.js'),{canHover,heating,slowest,shielded}=await import('./dist/aero.js'),{Ship}=await import('./dist/ship.js')
 const seat=(o={})=>{const kept={},p={air:Object.assign(airState(),{h:top,v:entrySpeed,vh:-8,z:1480},o),airborne:true,landed:false,walk:false,auto:null,touch:null,lever:0,sens:1,motion:{target:0},planet:'Caldera'},s=new Ship();return {p,s,c:conn(p,s,{store:{getItem:k=>kept[k],setItem:(k,v)=>{kept[k]=v}}}),kept}}
 const fly2=({p,s,c},hand,seconds,fps=30)=>{let t=0,worst=0,score=null;for(;t<seconds;t+=1/fps){const h=typeof hand==='function'?hand(p,t):hand;s.speed+=(p.motion.target-s.speed)*Math.min(1,2/fps);s.t=t;const was=c.before();for(const e of fly(p.air,c.stick(h,h.y||0,1/fps),{ground,drive:1,assist:true},1/fps)){worst=Math.max(worst,e.damage||0);if(e.kind==='touch'||e.kind==='crash')c.touch(e)}c.after(was);if(settled(p.air)&&!p.motion.target&&p.airborne){p.airborne=false;p.landed=true;score=c.arrived();break}if(p.air.escape)break}return {t,worst,score}}
 // Hands off from space to the pad, at three frame rates, and from many awkward places.
 for(const fps of [20,60,120]){const q=seat();q.c.engage('land');const r=fly2(q,{},120,fps);assert(q.p.landed&&r.score.onPad&&r.score.points>90&&!r.worst,'autoland '+fps+' '+JSON.stringify(r));assert(r.t<75);assert.equal(q.kept['meridian.landing'],r.score.points)}
 for(let i=0;i<40;i++){const t=i*2.4,d=200+i*26,x=Math.cos(t)*d,z=Math.sin(t)*d,q=seat({x,z,h:Math.max(ground(x,z),-4)+30+i*37%400,v:20+i*13%80,yaw:i*1.7});q.c.engage('land');const r=fly2(q,{},150);assert(q.p.landed&&r.score.onPad&&r.worst<1,'autoland from '+[x,z].map(Math.round)+' '+JSON.stringify(r))}
 // A hand on the stick takes her back at once; up to space again when told to.
 {const q=seat();q.c.engage('land');fly2(q,{},6);assert(q.p.auto);fly2(q,{x:.8},1);assert(!q.p.auto,'the pilot always wins')}
 {const q=seat({h:0,v:0,z:0,gear:1,gearDown:true});q.p.airborne=false;q.p.landed=true;assert(q.c.lifting());q.c.engage('orbit');fly2(q,{},60);assert(q.p.air.escape&&q.p.air.heat<1)}
 // The lever is a throttle under way and a spring in the hover, and never changes meaning in the hand.
 {const q=seat({h:20,v:6,z:0});assert.equal(q.c.lever(.9,true),false);assert(q.c.hover(true));assert(q.c.lever(.9)&&q.p.lever===0,'still held from before');q.c.lever(null);assert(q.c.lever(.95,true)&&q.p.lever>.8);fly2(q,{},2);assert(q.p.air.vh>4);q.c.lever(null);fly2(q,{},3);assert(Math.abs(q.p.air.vh)<.2,'let go and she holds')
  // Slide sideways and backwards without turning, then stop.
  const {x,z,yaw}=q.p.air;fly2(q,{x:1},3);assert(q.p.air.x>x+8&&Math.abs(q.p.air.yaw-yaw)<.01);fly2(q,{y:1},4);assert(q.p.air.z>z+8&&q.p.air.v<0);fly2(q,{},4);assert(Math.hypot(q.p.air.v,q.p.air.slip)<.3);fly2(q,{yaw:1},2);assert(q.p.air.yaw<yaw-.4,'and turn on the spot')
  // Down by hand: gently scores well, dropping like a stone does not.
  Object.assign(q.p.air,{x:2,z:3,h:10});const soft=fly2(q,p=>({step:0,y:0,...(p.lever=p.air.agl>2?-.8:-.45,{})}),40);assert(q.p.landed&&soft.score.points>75,JSON.stringify(soft.score))}
 assert(grade({sink:1.2,drift:.8},3).points<grade({sink:.3,drift:.05},1).points&&grade({sink:3},0).points<60);assert.equal(call(9,4.9),30);assert.equal(call(4,5),undefined)
 // Low and slow, the field takes her by itself; fast or high, it refuses.
 {const q=seat({h:25,v:12,z:300,gear:1,gearDown:true});fly2(q,{},1);assert(q.p.air.hover);assert(!canHover({agl:20,v:50,sub:0})&&!canHover({agl:200,v:5,sub:0}))}
 // The corridor on the panel is the one the ship flies in.
 for(let r=60;r<1450;r+=20)if(slope(r)>46)assert(pace(r)>slowest(slope(r))*.9&&heating(slope(r),pace(r))*shielded<1,'the glide path stays inside the corridor at '+r)
 console.log('Autopilot, hover, lever, landing score and entry corridor passed')
}
{
 // Thrusters: what fires is what moves her, and she is moved without being turned.
 const {nozzles,burn,sum,demand,work,thrusterState}=await import('./dist/thrusters.js'),{hands,flySpace,motionState}=await import('./dist/motion.js')
 const none=[0,0,0],push=(v,twist=none)=>sum(nozzles.map(n=>burn(n,v,twist)))
 for(const [name,v,k] of [['starboard',[1,0,0],0],['port',[-1,0,0],0],['up',[0,1,0],1],['down',[0,-1,0],1],['ahead',[0,0,-1],2],['astern',[0,0,1],2]]){
   const r=push(v);assert(r.push[k]*v[k]>.9,name+' moves her');assert(Math.abs(r.twist[1])<.06,name+' does not turn her: '+r.twist[1].toFixed(2));r.push.forEach((q,i)=>assert(i===k||Math.abs(q)<.35,name+' goes nowhere else'))
 }
 const turn=push(none,[0,1,0]);assert(turn.twist[1]>1.2&&Math.hypot(...turn.push)<.4,'and turned without being moved')
 const at=(more={})=>{const p={sens:1,orbit:0,elev:0,slide:false,airborne:false,landed:false,docked:false,trip:null,air:airState(),jets:thrusterState(),...more};p.motion=motionState(p);return p}
 const coast=[20,60,120].map(fps=>{const p=at(),s=new Ship();let far=0;for(let t=0;t<6;t+=1/fps){flySpace(p,s,hands(p,t<3?{yaw:1}:{},0),1/fps);far+=p.motion.drift.x/fps;if(Math.abs(t-3)<.6/fps)assert(p.motion.drift.x>6)}assert(Math.abs(p.motion.drift.x)<.5,'she comes to rest again');assert(Math.abs(s.bearing)<1e-9);return far})
 assert(Math.max(...coast)-Math.min(...coast)<1.2,'a slide does not depend on the frame rate '+coast)
 {const p=at(),s=new Ship();flySpace(p,s,{x:1},0);work(p.jets,s,p,0);assert(p.jets.level.every(Number.isFinite)&&Number.isFinite(p.motion.twist.turn),'a frame of no length')}
 {const p=at({slide:true}),s=new Ship();assert.deepEqual([hands(p,{x:1,y:-1},9).side,hands(p,{x:1,y:-1},9).rise,hands(p,{yaw:1},0).x],[1,1,1],'the stick and the keys change places')
  for(let i=0;i<20;i++){flySpace(p,s,hands(p,{x:1},0),1/60);work(p.jets,s,p,1/60)}
  const lit=nozzles.filter((n,i)=>p.jets.level[i]>.4);assert(lit.length===4&&lit.every(n=>n.p[0]<0&&n.kind==='side'),'the port side pushes her to starboard');assert(p.jets.side>.4&&p.jets.lift<.01)
  s.frame.shed.portPod=true;for(let i=0;i<60;i++)work(p.jets,s,p,1/60);assert(nozzles.every((n,i)=>n.part!=='portPod'||p.jets.level[i]<.02),'nothing burns on an engine that is gone')}
 {const s=new Ship();s.drillStart('duel');s.next=1e9;s.launch('hull');s.enemyGun='Missile';s.eta=2.6;const ok=s.evade;s.sliding=[9,0];run(s,2);assert(ok===0&&s.evade>=1,'a hard slide throws off a missile')}
 // On the ground the jets build before they lift her.
 {const p=at({landed:true}),a=p.air;Object.assign(a,{gear:1,gearDown:true,rest:3,contact:'ground'});liftOff(a,true);let left=0;for(let t=0;t<4;t+=1/60){fly(a,{lift:.8},{ground:()=>0},1/60);if(!left&&a.h>.03)left=t;assert(!settled(a))}assert(left>.6&&left<1.8,'she takes the weight first: '+left.toFixed(2));assert(a.h>8&&a.lifting>.8)}
 console.log('Thrusters, sliding and the weight of the ship passed')
}
{
 // Landing by steps: on the captain's word, by hand, on open ground and on the water.
 const {conn}=await import('./dist/conn.js'),{current,list,tilt,steepest,place}=await import('./dist/landing.js')
 const seat=(o={})=>{const p={air:Object.assign(airState(),o),airborne:true,landed:false,walk:false,auto:null,landing:null,touch:null,lever:0,sens:1,motion:{target:0},planet:'Caldera',steps:true},s=new Ship();return {p,s,c:conn(p,s,{})}}
 const pilot=({p,s,c},hand,seconds,fps=60)=>{const seen=[];let score=null,low=99;for(let t=0;t<seconds;t+=1/fps){s.t=t;const h=hand(p,c,t)||{},was=c.before();for(const e of fly(p.air,c.stick(h,h.y||0,1/fps),{ground,drive:1,assist:true},1/fps))if(e.kind==='touch'||e.kind==='crash')c.touch(e);c.after(was);low=Math.min(low,p.air.agl);const now=p.landing&&current(p.landing).id;if(now&&seen.at(-1)!==now)seen.push(now);if(settled(p.air)&&p.airborne){p.airborne=false;p.landed=true;score=c.arrived();break}}return {seen,score,low}}
 for(const fps of [20,60,120]){
   const q=seat({h:top,v:entrySpeed,vh:-8,z:1480});q.c.engage('land');let waited=0
   const r=pilot(q,(p,c,t)=>{if(p.landing&&!p.landing.go){waited++;if(p.landing.t>.5)c.proceed()}},120,fps)
   assert(waited&&r.score?.onPad&&r.score.points>90&&!r.score.flown,'by steps from space at '+fps);assert.deepEqual(r.seen.slice(-4),['gear','thirty','ten','down'])
 }
 {const q=seat({x:14,z:-9,h:20,yaw:1.2});q.c.hover(true);assert(q.c.setDown());const r=pilot(q,(p,c)=>{if(!p.landing.go)c.proceed(true)},60);assert.deepEqual(r.seen,['over','line','gear','thirty','ten','down']);assert(r.score.points>90&&Math.abs(q.p.air.yaw)<.06,'one word is enough for all of them')}
 // Not told to go on, she waits. The lever cannot hurry her past the step she is on.
 {const q=seat({x:14,z:-9,h:20});q.c.hover(true);q.c.setDown();const r=pilot(q,p=>{p.lever=-1},25);assert(!q.p.landed&&r.low>6.5,'held at the height of the first step: '+r.low.toFixed(1))}
 {const q=seat({x:0,z:0,h:13});q.c.hover(true);q.c.setDown();let went=0;const r=pilot(q,(p,c)=>{const l=p.landing;p.lever=0;if(l&&['thirty','ten','down'].includes(current(l).id)){went=1;p.lever=-.5}else if(l&&current(l).id==='gear'&&p.air.gear<.01)c.proceed()},60);assert(went&&r.score?.flown&&r.score.points>70,'flown down by hand, the steps count the same '+JSON.stringify(r.score))}
 {const q=seat({x:640,z:-300,h:ground(640,-300)+20});q.c.hover(true);assert(q.c.setDown()&&q.p.landing.site.free);const {x,z}=q.p.landing.site;assert(tilt(x,z)<steepest);const r=pilot(q,(p,c)=>{if(!p.landing.go)c.proceed(true)},90);assert(r.score&&!r.score.onPad&&!r.seen.includes('line'));assert(Math.hypot(q.p.air.x-x,q.p.air.z-z)<2)}
 {const q=seat({x:-900,z:100,h:18});q.c.hover(true);q.c.setDown();assert(!list(q.p.landing).some(o=>o.id==='gear'),'no legs on the water');pilot(q,(p,c)=>{if(p.landing&&!p.landing.go)c.proceed(true)},40);assert(afloat(q.p.air)&&!q.p.landing)}
 {const q=seat({x:3,z:2,h:9});q.c.hover(true);q.c.setDown();q.c.goAround();assert(!q.p.landing);pilot(q,()=>{},8);assert(q.p.air.agl>12&&!q.p.auto)}
 assert(place({x:0,z:30}).r===21,'near the pad, the pad')
 console.log('Landing by steps passed')
}
{// The city is one plan: the same every time, on firm ground, and the same for whoever asks.
 const city=await import('./dist/capital.js'),{ground:floor,over,sites}=await import('./dist/world.js'),{place:choose,begin,run:step}=await import('./dist/landing.js'),{lots,trees,people}=city.plan()
 assert(lots.length>900&&trees.length>4000&&people>1e6,'a city of '+lots.length+' buildings and '+people+' people');assert(Math.max(...lots.map(o=>o.h))>110)
 for(const [u,v] of [[0,0],[-150,90],[120,-200]]){const [a,b]=city.toTown(...city.toWorld(u,v));assert(Math.abs(a-u)+Math.abs(b-v)<1e-9)}
 let crossed=0;for(const o of lots){
   assert(o.y===city.port.y?city.offPort(o.x,o.z)<-1&&Math.abs(floor(o.x,o.z)-o.y)<1e-9:city.dry(o.u,o.v)<-.7,'building '+o.id+' stands on land');assert.equal(over(o.x,o.z)>=o.y+o.h-1e-9,true,'its roof is where the flight model looks')
   for(const q of city.plan().index.near(o.x,o.z,1))if(q.id<o.id&&q.name!=='podium'&&o.name!=='podium'&&Math.abs(q.x-o.x)<Math.min(q.w,q.d,o.w,o.d)*.4&&Math.abs(q.z-o.z)<Math.min(q.w,q.d,o.w,o.d)*.4)crossed++}
 assert(crossed<6,crossed+' buildings stand in one another')
 for(const b of city.bridges)assert(city.water(b.u,b.v)<-8,'bridges cross water')
 const spire=lots.find(o=>o.name==='spire'),level=[spire.x-60,spire.y+70,spire.z],hit=city.trace([level[0],level[1],level[2]],[1,0,0],200);assert(hit&&hit.t>0&&hit.n[0]<0,'a line meets the first wall in its way')
 assert.equal(city.trace([spire.x,spire.y+300,spire.z],[0,-1,0],400).lot,spire,'and from above the spire');assert.equal(city.trace([spire.x-200,400,spire.z],[1,0,0],400),null)
 const quay=lots.filter(o=>o.y===city.port.y);assert(quay.length>50&&quay.some(o=>o.name==='control')&&quay.filter(o=>o.kind==='fuel').length===6,'the port of Pad 07 is part of the plan')
 assert(quay.every(o=>{const r=Math.hypot(o.x,o.z);return r>52&&!(r>66.4&&r<70.6)}),'its ring road is clear');assert(city.open(0,0,15)&&!city.open(quay[0].x,quay[0].z,6)&&city.street(0,30)===null&&city.street(35,0)>-1.2)
 const {x,z}=sites.skyport;assert(city.open(x,z,17)&&Math.abs(floor(x,z)-sites.skyport.h)<.01,'the Skyport is clear and level');assert(!city.open(spire.x,spire.z,8))
 // Low over the rooftops with the crew's help, she never meets one.
 for(const lane of [-140,-60,20,90]){const a=Object.assign(airState(),{x:lane,z:-150,h:26,v:38,yaw:0});let close=99;for(let t=0;t<16;t+=1/60){fly(a,{thrust:.5},{ground:floor,over,assist:true},1/60);close=Math.min(close,a.h-over(a.x,a.z))}assert(close>1,'lane '+lane+' clears the roofs by '+close.toFixed(1))}
 // Asked to land among towers, she goes up, over them and down at the port.
 const a=Object.assign(airState(),{x:-120,z:-330,h:14,hover:true}),site=choose(a);assert.equal(site.name,'Skyport');const l=begin(site);let near=99;for(let t=0;t<90&&l.at<1;t+=1/60){if(!l.go)l.go=true;fly(a,step(l,a,false,1/60)||{hover:true},{ground:floor,over,assist:true},1/60);if(t>6)near=Math.min(near,a.h-over(a.x,a.z))}
 assert(l.at>=1&&near>3,'over the roofs to the port, '+near.toFixed(1)+' clear')
 const {meter}=await import('./dist/meter.js'),m=meter();let said;for(let ms=1;ms<1100;ms+=20)said=m.read(ms)||said;assert(said.rate>=49&&said.rate<=51&&said.worst===20)
 console.log('City plan, roofs, port and frame meter passed')
}
{
 // What breaks, what burns and what falls on what. The renderer only draws this.
 const {plan,without,within,standing}=await import('./dist/capital.js'),{ruins,occupy,step,blast,crater,craters,strength,souls,aged,hurt}=await import('./dist/ruin.js')
 const {lots}=plan(),mid=lots.find(o=>o.kind==='mid'&&o.h>18),house=lots.find(o=>o.kind==='old'),tank=lots.find(o=>o.kind==='fuel'),tower=lots.filter(o=>o.kind==='core').sort((a,b)=>b.h-a.h)[3]
 const fresh=()=>{const t=ruins({name:'Test',life:1});occupy(t);return t}
 const wait=(t,sec)=>{const seen={};for(let i=0;i<sec*60;i++)for(const e of step(t,1/60)){assert(e.at.every(Number.isFinite));seen[e.kind]=(seen[e.kind]||0)+1}for(const b of t.of.values())assert([b.hp,b.top,b.burn,b.hot].every(Number.isFinite)&&b.top>=0&&b.top<=b.o.h);return seen}
 let t=fresh(),b;blast(t,without(mid,mid.w/2+.3,mid.h*.5,0),60,7);wait(t,3);b=t.of.get(mid.id)
 assert(b.holes.length&&b.hp>0&&standing(mid)===mid.h,'one missile opens a block but does not fell it')
 t=fresh();blast(t,without(tower,tower.w/2+.3,9,0),260,16);let seen=wait(t,45)
 assert(seen.break&&seen.heap&&t.toll.down>=1&&standing(tower)<tower.h*.5,'a torpedo low down brings a tower to the ground')
 assert(t.alarm&&t.fled>.5&&souls(t)<plan().people/2,'the city clears out once it is attacked')
 occupy(fresh());assert.equal(standing(tower),tower.h,'another world still has its tower')
 t=fresh();blast(t,without(tank,0,tank.h+.5,0),60,7);seen=wait(t,12);assert(seen.blast>=2,'fuel stores set each other off')
 t=fresh();for(let i=0;i<4;i++)hurt(t,house,[0,1,0],2,{heat:9});const alight=()=>[...t.of.values()].filter(b=>b.fire>0||b.burn>.3).length,was=alight();wait(t,150);assert(alight()>was+1,'old streets burn from house to house')
 t=fresh();for(let i=0;i<40;i++)crater(t,[400+i*9,0,300],2);assert.equal(t.scars.length,craters);crater(t,[400+39*9+1,0,300],2);assert(t.scars.some(c=>c.r>2.3),'two blasts in one place make one larger crater')
 assert(aged(.5).size>lots.length*.35&&aged(.5).size<lots.length*.65);assert(strength(tower)>strength(house)*3);occupy(fresh())
 // The guns: one aim point, and whatever stands in the way is hit first.
 const G=await import('./dist/gunnery.js'),{airState}=await import('./dist/aero.js'),{ground}=await import('./dist/world.js')
 const over=o=>Object.assign(airState(),{x:-20,z:-60,h:70,hover:true},o),let0=(g,t,a,sec)=>{const out=[];for(let i=0;i<sec*60;i++){G.sight(g,a);out.push(...G.work(g,t,a,1/60));step(t,1/60)}return out}
 for(const [x,z,h,yaw] of [[-20,-60,70,0],[0,0,40,0],[-300,-200,60,-1.2],[0,0,200,1.5]]){const g=G.gunnery();G.sight(g,over({x,z,h,yaw}));assert(!g.aim||g.aim.every(Number.isFinite)&&g.range>10)}
 for(const kind of ['missile','torpedo']){
   const t=fresh(),g=G.gunnery(),a=over();g.armed=g.free=true;assert(G.next(g,a));G.sight(g,a);G.launch(g,kind,a);const hit=let0(g,t,a,9)
   assert.equal(hit.length,1,kind+' arrives once');assert(hit[0].lot&&t.toll.hurt>0&&!g.rounds.length)
 }
 // From low down among the towers, a missile climbs over what is in the way and comes down on what was chosen.
 {let sent=0,right=0;for(const [x,z,h,yaw] of [[-20,-60,40,0],[60,-40,20,.3],[-150,-60,25,-.2],[-300,-250,30,-1.4]])for(let k=0;k<4;k++)for(const kind of ['missile','torpedo']){
   const t=fresh(),g=G.gunnery(),a=over({x,z,h,yaw});g.armed=g.free=true;let o;for(let i=0;i<=k;i++)o=G.next(g,a);G.sight(g,a);G.launch(g,kind,a);let hit;for(let i=0;i<720&&!hit;i++){G.sight(g,a);hit=G.work(g,t,a,1/60)[0];step(t,1/60)}sent++;if(hit?.lot===o)right++}
  assert(right>sent*.9,right+' of '+sent+' hit the building they were sent to')}
 {const t=fresh(),g=G.gunnery(),a=over({x:-420,z:0,yaw:Math.PI/2});g.armed=g.free=true;G.sight(g,a);assert(ground(g.aim[0],g.aim[2])<-4.43);G.launch(g,'torpedo',a);assert(let0(g,t,a,9)[0].water,'at sea it raises a column of water')}
 {const t=fresh(),g=G.gunnery(),a=over({x:200,z:250,h:60,yaw:2.4});g.armed=g.free=g.trigger=true;let0(g,t,a,4);assert(t.scars.length>=1&&t.scars[0].r>1,'a beam held on open ground digs')}
 {const t=fresh(),g=G.gunnery();G.sight(g,over());g.aim=without(house,0,1,0);assert(G.held(g,t));t.fled=.9;assert(!G.held(g,t))}
 // The rail gun goes in at one wall and out at the other, on through what stands behind, and never spends more than it has.
 {let most=0;for(const [x,z,h,yaw] of [[-20,-60,30,0],[60,-40,20,.3],[-150,-60,25,-.2]])for(let k=0;k<4;k++){
   const t=fresh(),g=G.gunnery(),a=over({x,z,h,yaw});g.armed=g.free=true;for(let i=0;i<=k;i++)G.next(g,a);G.sight(g,a);const out=G.rail(g,t,a),met=out.filter(e=>e.kind==='slug'&&e.lot&&!e.out).map(e=>e.lot)
   assert(out[0].kind==='rail'&&out.every(e=>e.at.every(Number.isFinite))&&g.rest===G.arms.rail.wait);assert.equal(new Set(met).size,met.length,'each building once')
   for(const e of out)if(e.lot){const q=within(e.lot,...e.at);assert([Math.abs(q[0])-e.lot.w/2,Math.abs(q[2])-e.lot.d/2,q[1]-e.lot.h,q[1]].some(v=>Math.abs(v)<.12),'each hole is in a wall')}
   assert(met.reduce((n,o)=>n+t.of.get(o.id).full-t.of.get(o.id).hp,0)<=G.arms.rail.power);most=Math.max(most,met.length)}
  assert(most>=3,'it can go through '+most+' buildings')}
 // Held on one place the beams bite harder than swept along.
 {const cut=sweep=>{const t=fresh(),g=G.gunnery(),a=over();g.armed=g.free=g.trigger=true;for(let i=0;i<180;i++){g.aim=without(mid,mid.w/2,sweep?1+(i/180)*(mid.h-2):mid.h*.5,0);g.on=mid;G.work(g,t,Object.assign(a,{x:mid.x+60,z:mid.z,h:mid.y+20}),1/60)}return {f:g.focus,hp:[...t.of.values()].reduce((n,b)=>n+b.full-b.hp,0)}},still=cut(false),swept=cut(true);assert(still.f>.9&&swept.f<.5&&still.hp>swept.hp*1.25,'still '+still.hp.toFixed(0)+', swept '+swept.hp.toFixed(0))}
 // A block that loses one side: what is left ends in a slope, and shots pass over it.
 {const {trace,reach}=await import('./dist/capital.js');let split=0;for(const o of lots.filter(o=>['plain','block'].includes(o.name)&&o.h>9).slice(0,24)){
   const t=fresh();hurt(t,o,[o.w/2,o.h*.3,0],strength(o)*1.1);const seen=wait(t,16),b=t.of.get(o.id);if(!b.slant)continue;split++;assert(seen.break===1&&seen.heap&&!b.fall&&b.top===o.h&&t.toll.down>=1)
   assert(reach(o,o.w/2-.1,0)<o.h*.7&&reach(o,.1-o.w/2,0)>o.h-.6,'the side that was hit is down, the other is not')
   const d=without(o,-1,0,0).map((v,i)=>v-without(o,0,0,0)[i]),hit=trace(without(o,o.w/2+9,o.h-1,0),d,60),b0=within(o,...without(o,o.w/2+9,o.h-1,0).map((v,i)=>v+d[i]*hit.t));if(hit.lot===o)assert(b0[0]<o.w/2-.5,'a shot goes in over the slope')}
  assert(split>8,split+' of 24 lost one side')}
 // The books of what it has cost: entered twice, once by what was lost and once by what did it, and both come to the same.
 {const {report,money,count,percent,summary,used,worth}=await import('./dist/tally.js'),{needed}=await import('./dist/hud.js'),fields=['dead','injured','value','down','hurt','cars'],close=(a,b)=>Math.abs(a-b)<=1e-6*Math.max(1,Math.abs(a))
  const shot=(fled,life=1)=>{const t=life?fresh():ruins({name:'Test',life:0,wreck:.4});occupy(t);t.fled=fled;assert.equal(t.toll.since,null);used(t,'torpedo');assert.equal(t.toll.since,null,'a shot is not a loss');blast(t,without(tower,tower.w/2+.3,9,0),260,16,'torpedo');let away=0;for(let i=0;i<60*40;i++){step(t,1/60);const p=report(t).people;assert(p.away>=away-1e-6&&close(p.away+p.here+p.dead+p.injured,p.all),'everybody is somewhere');away=p.away}return t}
  const t=shot(0),r=report(t);for(const k of fields)for(const book of [t.toll.kinds,t.toll.by])assert(close(Object.values(book).reduce((n,q)=>n+q[k],0),t.toll[k]),'both sides agree on '+k)
  assert(r.down>=1&&r.hurt>=1&&r.people.dead>500&&r.people.injured>500&&r.value>200&&r.homes>0);assert.deepEqual(r.causes.map(c=>c.key),['torpedo'],'what falls on the neighbours is counted to the shot that felled it');assert.equal(r.causes[0].used,1)
  assert(report(shot(.9)).people.dead<r.people.dead*.2,'an evacuated city loses far fewer');assert.equal(souls(t),Math.round(r.people.here))
  const dead=report(shot(0,0));assert(!dead.lived&&dead.people.dead===0&&dead.value===0&&dead.down>=1,'an empty city has buildings to lose and nothing else')
  // A tower that is hit again after its top has come down is still one building.
  {const t=fresh(),b=()=>t.of.get(tower.id);hurt(t,tower,[tower.w/2,tower.h*.7,0],strength(tower)*1.2,{by:'rail',dir:[1,0,0]});wait(t,14);assert(b().down&&standing(tower)>4);const had=t.toll.by.rail.value;hurt(t,tower,[0,2,0],strength(tower)*2,{by:'beam'});wait(t,14);assert.equal([...t.of.values()].filter(q=>q.down).length,t.toll.down);assert(b().booked<=1&&t.toll.by.beam.value>0&&t.toll.by.rail.value>=had&&t.toll.value<=[...t.of.values()].reduce((n,q)=>n+worth(q.o),0)+t.toll.kinds.street?.value)}
  assert.deepEqual([0,.42,12.34,784.2,999.6,4213].map(money),['0','420 K','12.3 M','784 M','1.00 bn','4.21 bn']);assert.equal(count(6685.7),'6,686');assert.equal(percent(.0042),'0.4%');assert(/^Test · \d+ buildings? down · [\d,]+ lives lost · .+ credits in property$/.test(summary(t)))
  // It shows once something is lost, stays while the weapons are armed, goes when it is quiet, and can be put away.
  const s=new Ship(),q={board:true,display:'quiet',out:true,walk:false,airborne:true,air:airState(),motion:{target:0},nav:{},missions:{},guns:{armed:true},below:()=>t},on=()=>!!needed(s,q).tally
  assert(on());q.guns.armed=false;assert(on(),'just after');t.t+=60;assert(!on(),'long after');q.display='full';assert(on());q.display='clear';assert(!on());q.display='quiet';q.guns.armed=true;q.board=false;assert(!on(),'put away');q.board=true;q.film=true;q.chase={phase:'ride'};assert(!on());q.chase.phase='watch';assert(on(),'and while the camera watches the hit');q.film=false;q.below=()=>fresh();assert(!on(),'nothing hit, nothing shown');occupy(fresh())}
 // A heavy blast in a street can run along the gas under it.
 {let runs=0;for(let i=0;i<8;i++){const t=fresh();t.rand=Math.random;blast(t,[tower.x+tower.w/2+4,tower.y+1,tower.z],300,16);if(t.pending.some(q=>q.gas))runs++;assert(wait(t,5))}assert(runs>0)}
 // The camera rides behind a torpedo, finds a place with a clear view, stays while things fall, and comes back.
 {const {chaser,chase,vantage}=await import('./dist/follow.js'),{roof}=await import('./dist/capital.js'),above=q=>q[1]>Math.max(ground(q[0],q[2]),roof(q[0],q[2])??-99)+.5
  for(const mode of ['Torpedoes','Every shot','Off']){const t=fresh(),g=G.gunnery(),a=over({h:60,x:-20,z:-70}),c=chaser(mode);g.armed=g.free=true;G.next(g,a);G.sight(g,a);G.launch(g,'torpedo',a);const seen=new Set();let slow=1,last=0
   for(let i=0;i<60*26;i++){G.sight(g,a);const shots=G.work(g,t,a,1/60*c.pace);step(t,1/60*c.pace);const on=chase(c,{rounds:g.rounds,shots,town:t,dt:1/60});assert(c.eye.every(Number.isFinite)&&c.look.every(Number.isFinite));if(on){seen.add(c.phase);last=i;assert(above(c.eye),c.phase+' stays in the open');slow=Math.min(slow,c.pace)}}
   if(mode==='Off')assert.equal(seen.size,0);else{assert.deepEqual([...seen],['ride','stand','watch']);assert(slow<.4&&c.phase===''&&c.pace===1&&last>60*3)}}
  const g=G.gunnery(),a=over({h:60,x:-20,z:-70}),c=chaser(),t=fresh();g.armed=g.free=true;G.next(g,a);G.sight(g,a);G.launch(g,'torpedo',a);for(let i=0;i<40;i++){G.work(g,t,a,1/60);chase(c,{rounds:g.rounds,town:t,dt:1/60})}assert.equal(c.phase,'ride');assert(!chase(c,{rounds:g.rounds,town:t,dt:1/60,moved:true}));assert(!chase(c,{rounds:g.rounds,town:t,dt:1/60}),'and does not go back to the same one')
  const began=performance.now();for(let i=0;i<20;i++)vantage([tower.x,tower.y+tower.h*.4,tower.z],[1,.3],80,tower);assert((performance.now()-began)/20<25)}
 // The tactical officer: locked on the ground, warns, asks once, and keeps the magazines.
 const {gunner,reading}=await import('./dist/gunner.js'),s=new Ship(),p={airborne:false,air:over(),walk:false},town=fresh(),said=[],say=s.say.bind(s);s.say=(text,sec)=>{said.push(text);say(text,sec)}
 const officer=gunner(p,s,{town:()=>town});officer.arm();assert(!p.guns.armed&&/locked/.test(said.at(-1)));p.airborne=true;officer.arm();assert(p.guns.armed&&town.alarm&&/clearing out/.test(said.at(-1)))
 officer.choose();assert(p.guns.lock);assert(reading(p.guns,town)===null);officer.update(1/60);assert(/Locked/.test(reading(p.guns,town).note))
 const had=s.missiles;assert(!officer.fire('missile'));assert(/still there/.test(said.at(-1)));assert.equal(s.missiles,had);assert(officer.fire('missile'));assert.equal(s.missiles,had-1)
 let burst=0;for(let i=0;i<60*8;i++)burst+=officer.update(1/60).length;assert(burst===1&&s.missiles===had,'the armoury has made another')
 // Held, the missile key sends eight and no more; the torpedo key loads up to three warheads into one.
 s.missiles=20;assert(officer.fire('missile'));let sent=1;for(let i=0;i<60*4;i++){const n=p.guns.rounds.length;officer.update(1/60,{missile:true});if(p.guns.rounds.length>n)sent+=p.guns.rounds.length-n}assert.equal(sent,8,'a salvo is eight');assert(s.missiles>=12&&s.missiles<=14)
 for(let i=0;i<60*8;i++)officer.update(1/60);assert(!p.guns.rounds.length)
 s.tubes=4;s.reload=0;assert(officer.fire('torpedo'));for(let i=0;i<60*2.4;i++)officer.update(1/60,{torpedo:true});assert(p.guns.load>.95&&!p.guns.rounds.length,'it waits for the key');officer.update(1/60);assert.equal(p.guns.rounds[0].power,4);assert.equal(s.tubes,1);assert.equal(p.guns.load,0)
 for(let i=0;i<60*9;i++)officer.update(1/60);s.reload=0;s.tubes=1;assert(officer.fire('torpedo'));for(let i=0;i<60*2.4;i++)officer.update(1/60,{torpedo:true});officer.update(1/60);assert(p.guns.rounds[0].power===1&&s.tubes===0,'with one tube left, one warhead')
 for(let i=0;i<60*9;i++)officer.update(1/60);assert(officer.fire('rail')&&!officer.fire('rail'),'the rail gun has to charge again');assert(officer.update(1/60).some(e=>e.kind==='rail'))
 p.walk=true;officer.update(1/60);assert(!p.guns.armed,'made safe when the captain leaves the helm');occupy(fresh())
 console.log('Weapons over a planet, fires, falling buildings and craters passed')
}
{// Running into things: what gives way and what does not, and what it leads to.
 const {collide,hull}=await import('./dist/collide.js'),{crash}=await import('./dist/crash.js'),{plan,standing,turn,toWorld,trace,port}=await import('./dist/capital.js'),{ruins,occupy,step,slot}=await import('./dist/ruin.js')
 const {ground,over}=await import('./dist/world.js'),{report}=await import('./dist/tally.js'),{castoffs}=await import('./dist/castoff.js'),{raised,spring}=await import('./dist/perch.js'),{conn}=await import('./dist/conn.js'),{airState,fly,keel,sea,canHover,settled}=await import('./dist/aero.js')
 const {lots}=plan(),city=lots.filter(o=>o.y!==port.y),fresh=()=>{const t=ruins({name:'Test',life:1});occupy(t);return t},cruise={thrust:.6}
 // A tower with a clear run up to it, and the way in; a street of houses, open ground and open sea.
 const way=o=>{for(let i=0;i<24;i++){const yaw=i*Math.PI/12,f=[-Math.sin(yaw),0,-Math.cos(yaw)];if([-10,-5,0,5,10].every(k=>{const h=trace([o.x-f[0]*46-f[2]*k,o.y+20,o.z-f[2]*46+f[0]*k],f,60);return !h||h.lot===o||h.t>50}))return yaw}},
  tower=city.filter(o=>o.kind==='core'&&o.name!=='podium'&&o.h>45).sort((a,b)=>b.h-a.h).find(o=>way(o)!==undefined),yaw=way(tower),past=a=>-(a.x-tower.x)*Math.sin(yaw)-(a.z-tower.z)*Math.cos(yaw),house=city.find(o=>o.kind==='old'),plain={x:330,z:640},bay={x:-700,z:150}
 // Sends her at a place, from `far` away and `y` above its foot, and counts what happens on the way.
 const sent=(o,{yaw=0,y=20,v=38,far=35,side=0,sec=6,fps=60,assist=false,until=()=>false,town=fresh(),...more}={},input={})=>{
   const fx=-Math.sin(yaw),fz=-Math.cos(yaw),a=Object.assign(airState(),{x:o.x-fx*far+Math.cos(yaw)*side,z:o.z-fz*far-Math.sin(yaw)*side,h:(o.y??Math.max(sea,ground(o.x,o.z)))+y-keel,yaw,v},more),seen=[],n={};let least=v,low=99
   const world={ground,over,drive:1,assist,dead:more.dead,solid:(q,dt)=>collide(q,{town,ground},dt)}
   for(let s=0;s<sec&&!until(a,n);s+=1/fps){for(const e of fly(a,typeof input==='function'?input(a,s):input,world,1/fps)){seen.push(e);n[e.kind]=(n[e.kind]||0)+1}step(town,1/fps);least=Math.min(least,a.v);low=Math.min(low,a.h-ground(a.x,a.z));assert([a.x,a.z,a.h,a.v,a.vh,a.slip,a.yaw,a.bank,a.pitch,a.spin,a.nod].every(Number.isFinite))}
   return {t:town,a,seen,n,least,low}}
 // A tower holds a slow ship and takes a deep slot for it; a fast one goes through, and what stood above comes down.
 let r=sent(tower,{v:12,yaw});assert(r.a.v<1&&r.n.crunch&&!r.n.through&&standing(tower)===tower.h&&past(r.a)<-8,'a slow ship stops in the wall')
 const cut=r.t.of.get(tower.id).holes;assert(cut.length&&cut.every(h=>h[4]===slot&&h[3]<11&&h[3]/slot<5),'the slot is as wide as she is and no higher')
 r=sent(tower,{v:60,sec:9,yaw},cruise);assert(r.n.through>=1&&past(r.a)>tower.d,'a fast one comes out on the other side');assert(standing(tower)<tower.h*.4&&r.t.toll.down>=1,'and the tower comes down')
 // The books: everything lost there was lost to the ship.
 {const b=report(r.t);assert.deepEqual(b.causes.map(c=>c.key),['ship']);assert(b.people.dead>0&&b.value>0);for(const k of ['dead','value','down'])assert(Math.abs(r.t.toll.by.ship[k]-r.t.toll[k])<1e-6*Math.max(1,r.t.toll[k]))}
 // Every tear lies on her plating, and faces outward.
 const shape=hull();for(const e of r.seen)if(e.kind==='crunch'){const [x,y,z]=e.p,at=shape.at(x,z);assert(!at||y>at[0]-.6&&y<at[1]+.6,'a tear at '+e.p);assert(Math.abs(Math.hypot(...e.n)-1)<.01&&e.force<=100)}
 // The same crash at any frame rate.
 {const [a,b,c]=[20,60,120].map(fps=>sent(tower,{v:44,sec:5,fps,yaw},cruise));assert(Math.hypot(b.a.x-c.a.x,b.a.z-c.a.z)<1);assert(Math.hypot(a.a.x-c.a.x,a.a.z-c.a.z)<8);assert.equal(new Set([a,b,c].map(q=>q.t.toll.down)).size,1)}
 // Houses only slow her. Along a wall she is turned aside and keeps going. The port can be hit like the city.
 r=sent(house,{v:24,y:3.4,far:26,sec:1.6});assert(r.t.toll.down>=3&&r.a.v>5,'a street of houses gives way')
 r=sent(tower,{v:34,side:tower.w/2+9.6,yaw:-(turn+tower.turn),sec:2.6},cruise);assert(r.n.crunch&&standing(tower)===tower.h&&r.least>12&&Math.abs(r.a.yaw+turn+tower.turn)>.15,'a glancing blow turns her aside')
 {const o=lots.find(o=>o.y===port.y&&o.name==='glass');r=sent(o,{yaw:-Math.PI/2,v:44,y:14,far:40},cruise);assert(r.n.through&&standing(o)<o.h,'a tower of the port comes down too')}
 // Ground throws her off, and she slides to a stop on her belly. The sea lets a fast flat ship skip and swallows a steep one, once each.
 r=sent({x:560,z:-300},{y:44,sec:8},{y:1,bold:1,thrust:.6});assert(r.n.dig&&r.n.crunch>2&&r.low>-2,'a hillside is not a tunnel')
 r=sent(plain,{y:18.7,far:0,yaw:-Math.PI/2,v:34,vh:-3,sec:14,until:a=>settled(a)},{y:.7,bold:2});assert(settled(r.a)&&r.n.slide>20&&r.low>-2.2,'she slides to a stop')
 r=sent(bay,{y:12.7,far:0,yaw:Math.PI/2,v:46,sec:9},{y:.1,bold:2,thrust:.1});assert(r.n.splash<=2&&r.seen.find(e=>e.kind==='splash').skips&&r.n.pour>5&&r.n.wade>5,'she skips, streaming, and then swims')
 r=sent(bay,{y:64.7,far:0,yaw:Math.PI/2,v:34,sec:7},{y:1,bold:2,thrust:.1});assert(r.n.splash===1&&r.seen.find(e=>e.kind==='splash').damage>5&&r.a.sub===1,'nose down she goes under')
 // The crew climb away from the ground, until the captain holds the dive and means it.
 const dive={y:50,far:0,yaw:-Math.PI/2,sec:7,assist:true,until:(a,n)=>n.dig||n.touch||n.crash};r=sent(plain,dive,{y:1,thrust:.5});assert(!r.n.dig&&r.low>8,'the crew climb');r=sent(plain,dive,{y:1,bold:1,thrust:.5});assert(r.n.dig||r.n.crash,'the captain insists')
 // Each blow costs her plating and people, and it goes into the same books. The shields take a share.
 {const harm=shield=>{const s=new Ship(),p={},t=fresh(),c=crash(p,s,{town:()=>t});s.shield=shield;for(const e of sent(tower,{v:38,town:t,yaw},cruise).seen){s.t+=1/60;c.take(e)}return {s,t,c}},bare=harm(0),kept=harm(100)
  assert(bare.s.hp.hull<90&&bare.s.frame.wounds.length>3&&kept.s.hp.hull>bare.s.hp.hull&&kept.s.shield<100);assert(bare.t.toll.own.blows>3&&Math.abs(bare.t.toll.own.hull-(100-bare.s.hp.hull))<12,'her own losses are in the books')
  assert(bare.c.pace(1/60)<1&&bare.c.pace(1/60,true)>.3);for(let i=0;i<240;i++)bare.c.pace(1/60);assert.equal(bare.c.pace(1/60),1,'time runs on as before')}
 // Lost over the city she falls, and it ends once, where she comes down.
 {const s=new Ship(),shown=[],c=crash({},s,{show:e=>shown.push(e.kind)});s.perish=1;r=sent({x:tower.x,z:tower.z+60},{y:110,far:0,v:40,sec:18,dead:true});const ends=r.seen.filter(e=>c.last(e));assert(ends.length===1&&shown.includes('end')&&s.frame.ended&&s.perish>=10.3);assert(!c.last({kind:'dig'}),'only once')}
 // Parts torn off in the air fall, break through a roof, sink, or stay where they lie.
 {const part=(x,y,z)=>({position:{x,y,z},rotation:{x:0,y:0,z:0},visible:true,removeFromParent(){this.gone=true}}),marks=[],c=castoffs({attach(){}},{hit:e=>marks.push(e)}),onRoof=part(tower.x,tower.h+40,tower.z),atSea=part(bay.x,60,bay.z),onLand=part(plain.x,ground(plain.x,plain.z)+40,plain.z)
  for(const o of [onRoof,atSea,onLand])c.take(o,{v:[0,0,0],spin:[.4,.2,.1],size:4});for(let i=0;i<60*20;i++)c.update(1/60)
  assert.equal(marks.length,3);assert(marks.some(e=>e.roof)&&!onRoof.visible&&marks.some(e=>e.wet)&&!atSea.visible&&onLand.visible&&onLand.position.y<ground(plain.x,plain.z)+2);c.clear();assert(onLand.gone&&!c.list.length)}
 // Whatever she has hit, with ruined engines the lift field still gets her out of it.
 {const tall=city.filter(o=>o.h>10);for(let i=0;i<8;i++){const o=tall[(i*137+11)%tall.length],t=fresh(),q=sent(o,{yaw:i*2.4,v:[14,26,38,52][i%4],y:Math.min(o.h*.6,6+i%5*6),far:16+o.w/2,town:t,sec:5},(a,s)=>({thrust:s<3?.6:0,bold:2})).a,world={ground,over,drive:.1,assist:true,solid:(a,dt)=>collide(a,{town:t,ground},dt)};let s=0
  for(;s<40&&q.agl<70&&q.h<over(q.x,q.z)+40;s+=1/30){if(!q.hover&&canHover(q))q.hover=true;fly(q,q.hover?{lift:1,ahead:s%16>8?-1:0,x:s%32>24?.8:0}:{brake:1,y:-.3},world,1/30);step(t,1/30)}assert(s<40,'case '+i+': free again after a crash')}}
 // The crew bring her down on the pad from every side, over the towers of the port, without touching one.
 for(let i=0;i<8;i++){const t=fresh(),b=i*Math.PI/4,p={air:Object.assign(airState(),{x:Math.cos(b)*150,z:Math.sin(b)*150,yaw:b+2,v:30}),airborne:true,auto:null,landing:null,touch:null,lever:0,sens:1,motion:{target:0},planet:'Caldera'},s=new Ship(),c=conn(p,s,{});p.air.h=Math.max(60,over(p.air.x,p.air.z)+30);c.engage('land')
  let bumps=0,down=false;for(let k=0;k<60*110&&!down;k++){const was=c.before();for(const e of fly(p.air,c.stick({},0,1/60),{ground,over,drive:1,assist:true,solid:(a,dt)=>collide(a,{town:t,ground},dt)},1/60))if(['crunch','bite','dig','struck'].includes(e.kind))bumps++;c.after(was);down=settled(p.air)}assert(down&&!bumps&&Math.hypot(p.air.x,p.air.z)<4,'from bearing '+i+' she lands on the pad and touches nothing')}
 // Among the towers the outside camera rises until it can see her, and does so without a jerk.
 {let seen=0,all=0,jerk=0;for(const [lane,h,v,way] of [[-22,14,26,.02],[-56,22,34,-.4]]){const [x,z]=toWorld(lane,200),a=Object.assign(airState(),{x,z,h,v,yaw:-turn}),keep=spring();let last=null
   for(let t=0;t<10;t+=1/60){fly(a,{thrust:.35},{ground,over:ground,assist:false},1/60);a.h=h;a.vh=0;const up=raised(keep,a,way+a.yaw,.2,37,1/60);if(trace([a.x,a.h+7.1,a.z],[0,1,0],1)){last=null;continue}const q=.2+up,c=Math.cos(q);all++;if(!trace([a.x,a.h+7.1,a.z],[Math.sin(way+a.yaw)*c,Math.sin(q),Math.cos(way+a.yaw)*c],37))seen++;if(last!==null)jerk=Math.max(jerk,Math.abs(up-last)*60);last=up}}
  assert(seen/all>.9&&jerk<2.5,'seen '+Math.round(seen/all*100)+'% of the time')}
 // Near the ground there is air outside as well, so a hole in her costs no breath.
 {const holed=outside=>{const s=new Ship();s.shield=0;for(const x of [-4,4])s.wreck([x,1.6,-7],[0,1,0],80,'Catastrophic',{quiet:true});s.frame.outside=outside;for(let i=0;i<60*10;i++)s.update(1/60);return s.pressure};assert(holed(1)>95&&holed(0)<80&&holed(.4)>holed(0)+5)}
 occupy(fresh());console.log('Collisions with buildings, ground and water passed')
}
{// The ground every pilot flies over: water round the pad and under the quay, a sea to the west,
 // levelled landing places, and a mesh that agrees with the function it was drawn from.
 const {relief,elevation,horizon}=await import('./dist/world.js')
 for(let a=0;a<6.28;a+=.2)assert.ok(relief(Math.cos(a)*28,Math.sin(a)*28)<sea-1,'water around the pad')
 for(const [x,z] of [[55,0],[70,20],[70,-20],[80,0]])assert.ok(relief(x,z)<sea,'the quay stands in the lagoon')
 for(const z of [-600,0,600])assert.ok(relief(-900,z)<sea-20,'open sea to the west')
 for(const k of ['ridge','basin','thetis']){const {x,z,h,r}=places[k];for(let a=0;a<6.28;a+=.5)assert.ok(Math.abs(relief(x+Math.cos(a)*r*.9,z+Math.sin(a)*r*.9)-h)<.5,k+' is level')}
 let peak=0,worst=0;for(let i=0;i<4000;i++){const x=(i*733%3600)-1800,z=(i*1291%3600)-1800,h=relief(x,z);peak=Math.max(peak,h);if(Math.hypot(x,z)<260)worst=Math.max(worst,Math.abs(elevation(x,z)-h));assert.ok(Number.isFinite(h))}
 assert.ok(peak>150&&peak<320,'mountains stand above the snow line and below the high cloud');assert.ok(worst<4,'mesh follows the ground near the pad: '+worst.toFixed(1))
 assert.ok(Number.isFinite(relief(-horizon,horizon)))
 console.log('Lagoon, coast, landing places and mountains passed')
}
{// What can be heard follows from what the ship is doing.
 const {surround,loops}=await import('./dist/hearing.js')
 const listen=(set={},air={})=>{const s=new Ship(),p={out:false,ground:false,walk:false,deck:0,airborne:false,landed:false,lever:0,air:Object.assign(airState(),air),...set};return surround(s,p)}
 const space=listen({out:true}),low=listen({airborne:true,out:true},{h:60,v:60,agl:60}),high=listen({airborne:true,out:true},{h:600,v:60,agl:600}),fast=listen({airborne:true,out:true},{h:60,v:110,agl:60})
 for(const k of ['wind','fury','field','deep','shore'])assert.equal(space[k].gain,0,'no '+k+' in space')
 assert.ok(low.wind.gain>high.wind.gain*3,'thin air is quiet');assert.ok(fast.wind.gain>low.wind.gain,'speed is loud')
 const outside=listen({airborne:true,out:true},{h:500,v:115,plasma:1.4,agl:500}),aboard=listen({airborne:true},{h:500,v:115,plasma:1.4,agl:500})
 assert.ok(outside.fury.gain>.6&&aboard.fury.gain>.4&&aboard.fury.cut<outside.fury.cut/3,'the hull muffles the fire outside')
 assert.ok(listen({airborne:true},{h:12,agl:12,hover:true}).field.gain>.2);assert.equal(listen({airborne:true},{h:12,agl:12,v:40}).field.gain,0)
 const under=listen({airborne:true},{h:-40,sub:1,depth:36,v:20});assert.ok(under.deep.gain>.5&&under.wind.gain===0&&under.shore.gain===0,'only the sea under water')
 const {shoreline}=await import('./dist/world.js');assert.equal(shoreline(0,0),1,'the pad stands in the lagoon');assert.equal(shoreline(places.basin.x,places.basin.z),0)
 assert.ok(listen({landed:true,out:true,coast:1}).shore.gain>.3&&listen({landed:true,out:true,coast:0}).shore.gain===0,'surf only by the sea')
 assert.ok(listen({walk:true,deck:1}).hum.gain>.3&&listen({walk:true,deck:1,outage:1}).hum.gain<.05,'a dark deck is silent')
 assert.ok(listen({walk:true,deck:19}).park.gain>.5&&listen({walk:true,deck:16}).works.gain>.3)
 // Cruising: the drive grows, rises and opens up with her speed, strains while she gathers way and settles after.
 const way=(speed,set={})=>{const s=new Ship();s.speed=speed;const p={out:false,ground:false,walk:false,deck:0,motion:{target:speed},air:airState(),lever:0,...set};return surround(s,p)}
 const slow=way(20),half=way(50),full=way(100),gathering=way(50,{motion:{target:100}})
 for(const k of ['gain','rate','cut'])assert.ok(slow.drive[k]<half.drive[k]&&half.drive[k]<full.drive[k],'faster has more '+k)
 assert.equal(half.surge.gain,0,'steady thrust is calm');assert.ok(gathering.surge.gain>.12&&way(100,{burn:true}).surge.gain>.12)
 for(const v of [0,40,100])assert.ok(Math.abs(way(v).hum.rate-way(v).drive.rate)<1e-9,'the hum stays in tune with the drive')
 assert.ok(way(0,{docked:true}).drive.gain<way(0).drive.gain/2&&way(60,{deck:16,walk:true}).drive.gain===0&&way(60,{outage:1}).drive.gain<.001,'at rest, ashore, without power')
 for(const r of [space,low,outside,under,slow,full,gathering])for(const k in loops)assert.ok(r[k].gain>=0&&r[k].gain<1.2&&r[k].rate>.5&&r[k].rate<1.8&&r[k].cut>200,k+' in range')
 console.log('Hearing passed')
}
{// The thrust lever: the page draws the machine that hardware.py modelled, and the hand feels its notches and its stop.
 const {housing,film,picture,lamp,notched,push,swing}=await import('./dist/lever.js'),{readFileSync}=await import('node:fs'),file=n=>readFileSync(new URL(n,import.meta.url)),near=(a,b,by=1e-6)=>Math.abs(a-b)<by
 const model=file('./hardware.py').toString(),number=n=>Number(model.match(new RegExp('\\b'+n+' = ([\\d.]+)'))[1]),code=file('./dist/lever.js').toString(),css=file('./dist/hud.css').toString()
 assert.match(model,/FACE, GRIP, LOW, HIGH = 10\.0, 13\.9, radians\(-30\), radians\(26\)/);assert.match(code,/face=10,arm=13\.9,low=-30\*degrees,high=26\*degrees,over=37\*degrees/);assert.match(model,/OVER = radians\(37\)/);assert.match(model,/TILT = radians\(28\)/)
 assert.ok(model.includes('WIDE, LEG = '+housing.wide+',')&&model.includes('FRAMES, ROW = '+film.frames+', '+film.row)&&css.includes('--u)*'+housing.top+') 0 calc(var(--u)*'+housing.foot+')'),'model, code and page agree on the sizes')
 // A WebP file says how big it is in bytes 24 to 29.
 const strip=file('./dist/helm/lever.webp'),size=i=>1+strip.readUIntLE(i,3);assert.equal(strip.toString('latin1',12,16),'VP8X');assert.deepEqual([size(24),size(27)],[film.wide*50*film.row,film.high*50*film.frames/film.row],'every picture of the strip is where the page looks for it')
 assert.deepEqual([0,.5,1,1.5,2,9,-1].map(picture),[0,10,20,22,24,24,0]);assert.ok(lamp(0)<.05&&lamp(20)>.6)
 for(let i=0;i<=10;i++)assert.ok(near(notched(i/10),i/10),'a notch is a place to rest');assert.ok(notched(.13)<.115&&notched(.17)>.185,'and pulls the lever in');assert.ok(near(notched(.15+1e-9),.15,.001))
 let at=push(1.4,true,false);assert.ok(!at.past&&at.at>1&&at.at<1.1,'the stop gives a little');at=push(1.9,true,false);assert.ok(at.past&&at.at===2);assert.ok(push(1.2,true,true).past&&!push(.8,true,true).past,'no chatter on the edge');assert.ok(!push(3,false,false).past,'a closed gate stays closed')
 const run=(from,aim,loose,fps=60)=>{const l={at:from,v:0};let t=0,top=0;for(;t<4&&(l.at!==aim||l.v);t+=1/fps){swing(l,aim,1/fps,loose);top=Math.max(top,l.at)}return {t,top}}
 for(const fps of [20,60,120]){const r=run(.4,.5,false,fps);assert.ok(r.t<.35&&r.top<.505,'settles in the notch at '+fps+' pictures a second')}
 assert.ok(run(1,0,false).t<.5&&run(0,1,false).top<1.1);assert.ok(run(1,.5,true).t<2.5,'the sprung lever comes to rest')
 console.log('Thrust lever passed')
}
{// The captain's display: quiet shows an instrument only while it matters.
 const {needed,overlays,closeWork,settings,turn,remembered}=await import('./dist/hud.js'),{status,whereabouts,tipLimit,tipTime}=await import('./dist/status.js')
 const {airState}=await import('./dist/aero.js')
 const at=(more={})=>({display:'quiet',out:true,walk:false,trip:null,lift:null,stand:null,menu:'',map:false,deck:0,x:0,z:26,sector:'Vesper',planet:'Caldera',dest:'Lyra',landed:false,docked:false,airborne:false,air:airState(),nav:{range:1,spool:0,charging:false},auto:null,missions:{active:false},...more})
 const ship=(more={})=>Object.assign(new Ship(()=>{}),more),shows=n=>[...n.gauges,n.plan,n.panel,n.compass,n.glass,n.map,n.leg].filter(Boolean).length+n.repairs.length
 const calm=ship();assert.equal(shows(needed(calm,at())),0,'nothing is wrong, so nothing is shown');assert.equal(shows(needed(calm,at({out:false}))),0,'the same on the bridge')
 assert.deepEqual(overlays(calm,at({out:false})),['',''],'the viewer is a clear window');assert.equal(overlays(calm,at({out:false,display:'full'}))[0],'nav')
 const hit=ship({shield:62});assert.deepEqual(needed(hit,at()).gauges,[true,false,false],'only the gauge that has something to say');assert.deepEqual(needed(hit,at({display:'clear'})).gauges,[false,false,false])
 assert(needed(calm,at({display:'full'})).gauges.every(Boolean)&&needed(calm,at({display:'full',out:false})).glass)
 const cruise=at({airborne:true,air:{...airState(),h:300,agl:300,v:40,x:900}});assert.equal(closeWork(calm,cruise),'','cruising needs no panel')
 assert.equal(closeWork(calm,at({airborne:true,air:{...airState(),h:700,v:100}})),'entry');assert.equal(closeWork(calm,{...cruise,air:{...cruise.air,x:60,h:90}}),'air','near the pad it does')
 const fight=ship();fight.engage('skirmish');for(let i=0;i<80;i++)fight.update(.1)
 assert(needed(fight,at()).plan&&!needed(fight,at()).gauges.some(Boolean),'the hull plan replaces the gauges in a battle');assert.deepEqual(overlays(fight,at({out:false})),['combat','plan'])
 const keep={v:null,getItem(){return this.v},setItem(_,v){this.v=v}},who={display:'quiet'};assert.deepEqual(settings.map(()=>turn(who,keep)),['clear','full','quiet']);turn(who,keep,'full');assert.equal(remembered(keep),'full');assert.equal(remembered({getItem:()=>'nonsense'}),'quiet')
 // One line of words: a warning outranks talk, and a tip goes away and is not repeated for ever.
 const seen={},me=at();calm.t=100;calm.until=0;assert.match(status(calm,me,seen).text,/orders/);calm.t+=tipTime+1;assert.equal(status(calm,me,seen).text,'')
 for(let i=0;i<6;i++){status(calm,at({docked:true,tip:me.tip}),seen);me.tip={id:'docked'};status(calm,me,seen)}assert.equal(status(calm,me,seen).text,'','a tip seen '+tipLimit+' times stays away')
 calm.say('Hello',5);assert.equal(status(calm,me,seen).text,'Hello');const holed=ship();holed.hp.hull=20;assert.match(status(holed,at(),{}).warn,/breach/)
 assert.deepEqual(whereabouts(calm,at()),['Vesper','']);assert.equal(whereabouts(calm,at({walk:true,out:false}))[1],'Deck 01');assert.match(whereabouts(fight,at())[1],/\d:\d\d/)
 // On a screen held upright the clamshell is offered after the tip about flying, twice at most, and not while it is in use.
 const told={},held=at({halves:true,fingers:true}),said=ship(),later=(time,p)=>{said.t+=time;return status(said,p,told).text};said.until=0
 for(const time of [1,2,3]){
   assert.match(later(1,held),/planet/);assert.match(later(tipTime-1,held),/planet/,'flying comes first');assert.equal(/clamshell/.test(later(2,held)),time<3,'offered '+time+' times');assert.equal(later(tipTime+1,held),'')
   const away=at({walk:true,out:false,tip:held.tip});later(1,away);held.tip=away.tip                       // up from the chair and back again
 }
 assert(!/clamshell/.test(status(said,at({clam:'console',halves:true,fingers:true,tip:{id:'space',since:-99}}),{}).text))
 // With the helm below the fold the console is always there. What has nothing to do is dark, and nothing lies over the picture.
 for(const clam of ['console','slim'])for(const display of settings){
   const n=needed(hit,at({clam,display}));assert.deepEqual(n.gauges,[true,true,true]);assert.equal(n.lever,true,clam+' '+display);assert(n.bar&&!n.glass)
   assert.equal(needed(calm,at({clam,display,docked:true})).lever,'off','a lever that moves nothing is dark');assert.equal(needed(calm,at({clam,display,walk:true,out:false})).lever,false,'on foot its place is for looking round')
 }
 const both=(where,...is)=>assert.deepEqual(['console','slim'].map(clam=>{const n=needed(where.s||calm,at({...where,clam}));return [n.panel,n.plan,n.map].map(Boolean)}),is)
 both({airborne:true,air:{...airState(),h:90,agl:90,v:40,x:60}},[false,false,false],[true,false,false]);both({s:fight},[false,false,false],[false,true,false]);both({walk:true,out:false},[false,false,false],[false,false,true])
 console.log('Quiet display and message line passed')
}
{// The clamshell: a page that stands up is shared between the picture and the helm, and nothing is lost between them.
 const {divide,snapped,calls,pageOf,pages,upright,layouts}=await import('./dist/fold.js'),{framed}=await import('./dist/deckmap.js'),{airState}=await import('./dist/aero.js')
 const sizes={'669x819':951,'669x867':951,'669x902':951,'669x951':951,'385x523':951,'382x532':678,'466x678':678,'820x1080':1180,'393x659':852,'320x568':568,'900x1000':1000}
 for(const [size,glass] of Object.entries(sizes)){
   const [wide,high]=size.split('x').map(Number),d=divide({wide,high,glass,wish:'clam'});assert.equal(d.view.high+d.bar+d.low,high,size);assert.equal(d.view.wide,wide);assert.equal(d.kind,wide>=560?'console':'slim',size)
   assert(d.view.high>=170&&d.low>=255,size+' leaves room for both');if(glass===951&&wide>600)assert(Math.abs(d.low+d.bar/2-951/2)<=.5,size+': the hinge lies on the fold')
   // However far the captain draws the hinge, both halves stay usable.
   for(const own of [-50,0,200,400,5000]){const e=divide({wide,high,glass,wish:'clam',own});assert(e.view.high>=160&&e.low>=250&&e.view.high+e.bar+e.low===high,size+' drawn to '+own)}
   assert.deepEqual(divide({wide,high,glass}).view,{wide,high},'the full view has the whole page');assert.equal(divide({wide,high,glass,wish:'fold'}).kind,'','an open phone keeps it');assert(divide({wide,high,glass,wish:'fold',folded:true}).kind)
 }
 for(const [wide,high] of [[951,585],[951,669],[594,320],[678,466],[1280,720],[1180,720]]){assert(!upright(wide,high));const d=divide({wide,high,wish:'clam'});assert.deepEqual([d.kind,d.can,d.view.high],['',false,high],'on its side there is no height to share')}
 // Where the browser knows the fold, the hinge lies on it to the point.
 const known=divide({wide:669,high:867,glass:951,wish:'clam',fold:391.5});assert.equal(known.home,475.5);assert(Math.abs(known.low+known.bar/2-475.5)<=.5);assert.equal(snapped(470,475.5),475.5);assert.equal(snapped(440,475.5),440)
 // The display turns to what matters. A page the captain has picked stays until something else does.
 const calm=new Ship(()=>{}),p={walk:false,airborne:false},hurt=new Ship(()=>{});hurt.hazards.drive='Plasma leak';const fight=new Ship(()=>{});fight.engage('skirmish');for(let i=0;i<80;i++)fight.update(.1)
 assert.deepEqual([calls(calm,p),calls(hurt,p),calls(fight,p),calls(fight,{...p,airborne:true}),calls(fight,{walk:true}),calls(calm,{walk:true,ground:true})],['flight','damage','tactical','flight','map','flight']);for(const k of ['flight','damage','tactical','map'])assert(pages[k])
 assert.equal(pageOf('flight',null),'flight');assert.equal(pageOf('flight',{page:'engine',during:'flight'}),'engine');assert.equal(pageOf('tactical',{page:'engine',during:'flight'}),'tactical')
 // The plan beside the captain never shows more emptiness than it must, and the small one has the whole deck.
 const deck={low:[-20,-30],high:[20,42]};for(const at of [[0,0],[-19,-29],[19,41],[0,41]]){const {scale,mid}=framed(deck,[768,384],at),half=384/2/scale;assert(mid[1]-half>=deck.low[1]-1.6&&mid[1]+half<=deck.high[1]+1.6,'it stops where the deck does');assert(Math.abs(at[1]-mid[1])<half,'the captain is on it');assert.equal(mid[0],0,'a deck that fits is centred')}
 const all=framed(deck,[270,270]);assert(75*all.scale<=270&&all.mid[1]===6);assert.equal(Object.keys(layouts).length,3)
 console.log('Clamshell passed')
}
{// Orders: one table feeds the bar and the wheel, so every row must be complete and reachable.
 const {orders,pages,slots,bar,read,refusal,shortcut,situation}=await import('./dist/orders.js'),{icons}=await import('./dist/icons.js'),{airState}=await import('./dist/aero.js'),{charted,linked}=await import('./dist/stars.js'),{begin}=await import('./dist/landing.js')
 const s=new Ship(()=>{}),at=(more={})=>({display:'quiet',out:true,walk:false,ground:false,deck:0,x:0,z:26,sector:'Vesper',planet:'Caldera',dest:'Lyra',harbour:'Concord',landed:false,docked:false,airborne:false,air:airState(),nav:{range:1,spool:0,charging:false,city:{range:1}},auto:null,missions:{active:false},...more})
 const places={space:at(),near:at({nav:{range:1,city:{range:.3}}}),entry:at({airborne:true,air:{...airState(),h:700}}),air:at({airborne:true,air:{...airState(),h:200}}),hover:at({airborne:true,air:{...airState(),h:30,hover:true}}),auto:at({airborne:true,auto:{name:'land'}}),steps:at({airborne:true,air:{...airState(),h:13,hover:true},landing:begin({name:'Pad 07',x:0,z:0,h:0,r:21})}),landed:at({landed:true}),docked:at({docked:true}),
  foot:at({walk:true,out:false}),lift:at({walk:true,out:false,z:41,deck:3}),city:at({walk:true,out:false,deck:15}),pad:at({walk:true,out:false,ground:true}),jump:at({trip:{type:'jump'}}),sail:at({trip:{type:'dock',sail:true},sail:{way:'in',stage:0}}),aim:at({aim:true,force:1})}
 for(const [k,o] of Object.entries(orders))assert(icons.includes(o.icon),k+' has no icon')
 const offered=new Set
 for(const [name,p] of Object.entries(places)){
   const list=bar(s,p);assert(list.length&&list.length<=5,name+' offers '+list.length+' buttons');for(const id of list){const o=read(id,s,p);assert(o.label&&!/undefined|NaN/.test(o.label+o.note),name+' '+id);offered.add(id)}
   for(const page in pages){const ring=slots(s,p,page);assert.equal(ring.length,8);for(const o of ring)if(o){assert(o.label&&!/undefined|NaN/.test(o.label+o.note+o.why),name+' '+page+' '+o.id);offered.add(o.id)}}
 }
 const war=new Ship(()=>{});war.engage('siege');for(let i=0;i<60;i++)war.update(.1);war.battle.boarders??={section:'core'}
 for(const id of bar(war,at()))offered.add(id)
 for(const k in orders)assert(offered.has(k)||['breakoff','trial-force','order-decoy'].includes(k),'nothing offers '+k)
 // In the clamshell the plan of the deck is always in sight, so its key makes room for others.
 for(const k of ['foot','city','lift'])assert(!bar(s,{...places[k],clam:'console'}).includes('deck')&&bar(s,{...places[k],clam:'console'}).length>1,k);assert.match(read('deck',s,{...places.foot,clam:'slim'}).why,/fold/);assert.equal(read('deck',s,places.foot).why,'')
 assert.equal(situation(s,places.city),'city');assert.deepEqual(bar(s,places.near).slice(0,1),['dock'],'near the city, docking comes first')
 // An order that cannot be given says why, and the same rule guards the order itself.
 assert.equal(refusal('cruise',s,at()),'');assert.match(refusal('jump',s,at({landed:true})),/orbit/);const far=charted.find(k=>k!=='Vesper'&&!linked('Vesper',k));assert.match(refusal('jump',s,at({dest:far})),/beyond one jump/);assert.match(read('order-decoy',s,at()).why,/battle/)
 s.engage('skirmish');for(let i=0;i<60;i++)s.update(.1);assert.deepEqual(bar(s,at()).slice(0,2),['fire','torpedo']);assert.deepEqual(bar(s,{...at(),fingers:true}).slice(-2),['fire','orders'],'on a touch screen the trigger lies under the right thumb');assert.match(refusal('dock',s,at()),/attack/);assert.equal(read('order-decoy',s,at()).why,'')
 assert.equal(shortcut('gear'),'G');assert.equal(shortcut('gear',true),'X');assert.equal(shortcut('order-aim'),'L');assert.equal(shortcut('orders',true),'D▶')
 console.log('Orders, bar and wheel passed')
}
{
 // The weather: a storm lived through in a moment, always the same one.
 const {climate,weathering,weatherOf,skies,kinds,hours,lightAt,falling,around,toneOf,lit,forecast,skyOf}=await import('./dist/climate.js'),{stars}=await import('./dist/stars.js'),{dice}=await import('./dist/capital.js')
 const live=(world,sec,o={},c=climate(),rand=dice(o.seed||5))=>{const seen=[];for(let t=0;t<sec;t+=1/20)for(const e of weathering(c,world,1/20,{rand,...o}))seen.push({t,...e});return {c,seen}}
 // Every world one can land on has its own weather, made of kinds that exist, from good to bad.
 for(const [k,s] of Object.entries(stars))if(s.ground){assert(skies[k],k+' has no weather');const {steps,tone}=skies[k];for(const x of steps)assert(kinds[x],k+' '+x);assert(tone.every(v=>v>0&&v<1));for(let i=1;i<steps.length;i++)assert(kinds[steps[i]].gloom>kinds[steps[i-1]].gloom&&kinds[steps[i]].fall>=kinds[steps[i-1]].fall,k+' gets worse step by step')}
 assert(skyOf({world:'Orison'}).steps.length,'even where there is no ground')
 // It starts fair and moves one step at a time; every kind of weather comes round, and none stays for good.
 for(const world of Object.keys(skies)){const had=new Set();let last=0;const {c,seen}=live(world,2400);for(const e of seen)if(e.kind==='turn'){const i=skies[world].steps.findIndex(k=>kinds[k].name===e.name);assert.equal(Math.abs(i-last),1,world+' jumps to '+e.name);assert.equal(e.worse,i>last);last=i;had.add(i)}assert.equal(had.size,skies[world].steps.length,world+' has had '+[...had]);assert(Object.values(c.now).every(Number.isFinite))}
 // Rain wets the streets and they dry again; snow and sand do not. No rain before the cloud is there.
 {const wet=live('Vesper',60,{choice:'Storm'}).c;assert(wet.wet>.98&&wet.now.fall>.95);live('Vesper',120,{choice:'Clear'},wet);assert(wet.wet<.05&&wet.now.fall<.01);assert.equal(live('Lyra',60,{choice:'Storm'}).c.wet,0)
  const c=climate();live('Vesper',1,{choice:'Clear'},c);for(let t=0;t<30;t+=.05){weathering(c,'Vesper',.05,{choice:'Storm',rand:()=>.5});if(c.now.gloom<.4)assert(c.now.fall<.04,'rain out of a clear sky')}}
 // Lightning: often in a storm, never in fair weather, and only where it was aimed.
 {const at={at:[3,40,7],what:'tower'},hit=live('Vesper',120,{choice:'Storm',aim:()=>at}).seen.filter(e=>e.kind==='bolt');assert(hit.length>12&&hit.length<40,hit.length+' bolts in two minutes');assert(hit.some(e=>e.what==='tower')&&hit.some(e=>e.what==='cloud'));for(const e of hit)if(e.what==='tower')assert.deepEqual(e.at,at.at)
  assert.equal(live('Vesper',120,{choice:'Clear'}).seen.length,0);assert(lit({t:.001,beats:[[0,1]]})>.9&&lit({t:.6,beats:[[0,1]]})<.001)}
 // Above the cloud the sun shines whatever goes on below. Night is dark and has its lamps out.
 {const c=live('Vesper',60,{choice:'Storm'}).c,low=lightAt(c,20),high=lightAt(c,420);assert(low.sun<.2&&low.gloom>.9&&low.lamps>.5&&high.sun>.99&&high.gloom===0&&high.lamps===0);assert(falling(c,20)>.95&&falling(c,300)===0)
  const night=live('Vesper',40,{choice:'Clear',hour:'Night'}).c,dark=lightAt(night,20);assert(dark.sun<.06&&dark.stars>.9&&dark.lamps>.99);for(const h of Object.values(hours))assert(h.sun>0&&h.lamps>=0)}
 // Smoke from a burning land dims the sun and brings down ash; it thins out slowly, and faster than ash the rain wins.
 {const c=live('Vesper',60,{choice:'Clear',smoke:1}).c,l=lightAt(c,20);assert(c.pall>.9&&l.gloom>.4&&l.hue[2]<l.hue[0]-.3&&around(c,20).stuff==='ash'&&around(c,20).amount>.4);assert(toneOf(c)[0]>toneOf(c)[2]);live('Vesper',30,{choice:'Storm',smoke:1},c);assert.equal(around(c,20).stuff,'rain');const was=c.pall;live('Vesper',20,{choice:'Clear'},c);assert(c.pall<was*.75&&c.pall>.1)}
 assert.match(forecast(live('Vesper',1,{choice:'Storm'}).c,{name:'Thunderstorm',worse:true}),/Thunderstorm · Wind \d+ m\/s/)
 // The crew land her in the worst of it, on every world, at any frame rate; and left alone she keeps her place.
 const {conn}=await import('./dist/conn.js');
 for(const [world,fps] of [['Vesper',20],['Vesper',60],['Halcyon',120],['Harrow',30],['Lyra',60]]){
   const p={air:Object.assign(airState(),{h:240,v:40,vh:0,z:700,x:120}),airborne:true,landed:false,walk:false,auto:null,touch:null,lever:0,sens:1,motion:{target:0},planet:'Caldera'},s=new Ship(),c=conn(p,s,{}),w=live(world,40,{choice:'Storm'}).c,rand=dice(9);c.engage('land');let score=null,worst=0
   for(let t=0;t<150&&!score;t+=1/fps){weathering(w,world,1/fps,{choice:'Storm',rand});s.t=t;const was=c.before();for(const e of fly(p.air,c.stick({},0,1/fps),{ground,drive:1,assist:true,wind:w.push},1/fps)){worst=Math.max(worst,e.damage||0);if(e.kind==='touch'||e.kind==='crash')c.touch(e)}c.after(was);if(settled(p.air)){p.airborne=false;p.landed=true;score=c.arrived()}}
   assert(score?.onPad&&score.points>70&&worst<1,world+' storm at '+fps+': '+JSON.stringify(score)+' '+worst)
   const a=Object.assign(airState(),{h:30,v:0,hover:true});let far=0;for(let t=0;t<40;t+=1/fps){weathering(w,world,1/fps,{choice:'Storm',rand});fly(a,{},{ground:()=>0,wind:w.push},1/fps);far=Math.max(far,Math.hypot(a.x,a.z),Math.abs(a.h-30)*3)}
   assert(far>.02&&far<9,world+' pushed '+far.toFixed(2)+' off her place in the hover')
   const b=Object.assign(airState(),{h:0,rest:3,gear:1,gearDown:true,contact:'ground'});for(let t=0;t<10;t+=1/fps)fly(b,{},{ground:()=>0,wind:[3,3,3]},1/fps);assert(Math.hypot(b.x,b.z)<.01&&b.h<.05,'on her legs no wind moves her')
 }
 console.log('Weather, light and storm landings passed')
}
{
 // Fire in the woods.
 const {wildfires,kindle,spread,rim,blaze,most,widest}=await import('./dist/wildfire.js'),wood=()=>1,run=(w,sec,o)=>{for(let t=0;t<sec;t+=.1)spread(w,.1,{grows:wood,...o})}
 {const w=wildfires();assert(!kindle(w,0,0,()=>0),'nothing burns on the beach');assert(kindle(w,0,0,wood)&&!kindle(w,2,0,wood),'one fire in one place');run(w,40);const f=w.list[0];assert(f.heat>.9&&f.r>6&&f.r<20);assert(Math.hypot(f.x,f.z)<.01,'no wind, no way to go');run(w,400);assert(f.heat===0&&f.r<=widest+2,'it dies in the end '+f.r)}
 {const still=wildfires(),windy=wildfires(),wet=wildfires();for(const w of [still,windy,wet]){kindle(w,0,0,wood);run(w,10)}run(still,20);run(windy,20,{wind:[4,0]});run(wet,20,{rain:1});assert(windy.list[0].r>still.list[0].r*1.4&&windy.list[0].x>1,'wind drives it');assert(wet.list[0].heat===0&&wet.list[0].r<still.list[0].r,'rain puts it out');assert(blaze(still)>1&&blaze(wet)===0)}
 {const edge=(x,z)=>x<12?1:0,w=wildfires();kindle(w,0,0,edge);run(w,80,{grows:edge});const all=wildfires();kindle(all,0,0,wood);run(all,80);assert(w.list[0].r<all.list[0].r&&w.list[0].fuel<.8,'less to burn where the trees end')}
 {const w=wildfires();for(let i=0;i<most+3;i++)kindle(w,i*60,0,wood);assert.equal(w.list.length,most);w.list[2].heat=0;assert(kindle(w,900,0,wood)&&w.list.length===most&&!w.list.some(f=>f.heat===0),'a dead fire gives up its place')
  const f={x:3,z:5,r:20};for(let a=0;a<6.28;a+=.1){const [x,z]=rim(f,a),d=Math.hypot(x-3,z-5);assert(d>14&&d<26)}}
 console.log('Fire in the woods passed')
}
{// What a finger means: taps without the browser's clicks, the stick, and choosing on the wheel.
 const {taps,chooser,under,deflect,slop}=await import('./dist/touch.js');let t=0;const f=taps(()=>t)
 f.press(1,50,50,'key');assert.equal(f.lift(1,54,52),'key');assert(f.echo(54,52),'the click that follows a tap is not a second one');assert(!f.echo(54,52),'the next click is')
 f.press(1,50,50,'key');t+=2000;assert.equal(f.lift(1,50,50),'key','a slow tap is a tap');t+=3000;assert(f.echo(50,50),'its click may come late, when the page is busy')
 f.press(1,50,50,'key');f.lift(1,50,50);f.press(1,50,50,'key');f.lift(1,50,50);assert(f.echo(50,50)&&f.echo(50,50)&&!f.echo(50,50),'two quick taps have two clicks')
 f.press(1,50,50,'key');f.lift(1,50,50);f.mouse();assert(!f.echo(50,50),'a mouse makes its clicks itself')
 f.press(1,50,50,'key');f.move(1,50,51+slop);assert.equal(f.lift(1,50,50),null,'a finger that wandered was not tapping')
 f.press(1,0,0,'stick');f.press(2,300,300,'key');assert.equal(f.lift(2,300,300),'key','one finger taps while another holds')
 const c=chooser((x,y)=>{const r=Math.hypot(x,y);return r<40?'hub':r>110?'outside':'order'}),go=(from,to,by)=>{c.begin(1,...from,by);c.move(1,...to);return c.end(1,...to)}
 assert.equal(go([80,0],[80,0]),'accept','a tap gives the order');assert.equal(go([80,0],[0,80]),'accept','so does sliding on to another');assert.equal(go([80,0],[0,0]),'','sliding to the middle takes it back')
 assert.equal(go([0,0],[0,0]),'close');assert.equal(go([200,0],[200,0]),'close');assert.equal(go([0,0],[0,0],'button'),'','held on the button and let go, the wheel stays open');assert.equal(go([0,0],[80,0],'button'),'accept')
 c.begin(1,80,0);assert.equal(c.end(2,80,0),'','another finger has no say');assert(c.busy);c.drop(1);assert(!c.busy)
 assert.deepEqual(deflect(3,0,50),[0,0],'the middle is at rest');let was=0;for(let r=4;r<=50;r++){const [x]=deflect(r,0,50);assert(x>=was);was=x}assert(Math.abs(was-1)<1e-9);assert(Math.abs(Math.hypot(...deflect(90,90,50))-1)<1e-9,'no faster on the diagonal')
 assert.deepEqual(under([0,0],20,10,50),[0,0]);const far=under([0,0],400,0,50);assert(far[0]>0&&far[0]<=38,'the stick comes along, but not far')
 console.log('Touch passed')
}
{// The size of the picture settles, whatever the machine, and never swings for ever.
 const {pacer,beat}=await import('./dist/pace.js'),play=(cost,sec=240)=>{const q=pacer(),seen=[];for(let t=0;t<sec;){const dt=Math.max(1/60,Math.ceil(cost(q.size,q.lean)*60-1e-6)/60);t+=dt;if(q.step(dt))seen.push([t,q.size])}return {q,seen}}
 assert.equal(play(()=>.009).seen.length,0,'a fast machine keeps the full picture')
 {const {q,seen}=play(z=>.004+.019*z*z);assert(q.size<.85&&q.size>.55&&!q.lean,'a slower one draws a smaller picture');assert(seen.length<14&&seen.filter(([t])=>t>120).length<4,'and stays with it')}
 {const {q}=play((z,lean)=>lean?.012:.05);assert(q.lean,'the last resort')}
 {const q=pacer();let set=0;for(let i=0;i<3600;i++)set+=q.step(i%600===300?.5:1/60);assert.equal(set,0,'one long stop is not a slow machine')}
 {const due=beat();let n=0;for(let i=0;i<120;i++)n+=due(i*1000/120,true);assert(n>=59&&n<=61,'sixty even pictures on a fast screen')}
 {const due=beat();let n=0;for(let i=0;i<60;i++)n+=due(i*1000/60,true);assert.equal(n,60)}
 console.log('Pace passed')
}
{// The woods: the same trees every time, none where they would be in the way, and a ring that keeps up.
 const {plantWorld,tree,brush,ring,gap,flora}=await import('./dist/grove.js'),{ground:floor,sites}=await import('./dist/world.js'),{offTown}=await import('./dist/capital.js')
 for(const key of Object.keys(flora)){
   const kinds=plantWorld(key);let n=0;for(let i=-200;i<200;i+=3)for(let j=-200;j<200;j+=3){const o=tree(i,j);if(!o)continue;n++
     assert(Object.values(o).every(v=>Number.isFinite(v)),key);assert(o.kind<kinds.length&&o.tall>.5&&o.tall<9);assert(Math.abs(o.y-floor(o.x,o.z))<1.2,key+' tree off the ground');assert(offTown(o.x,o.z)>0,key+' tree in the city');assert(Math.hypot(o.x-sites.pad.x,o.z-sites.pad.z)>sites.pad.r)}
   assert(n>20,key+' has '+n+' trees')
 }
 plantWorld('Vesper');assert.deepEqual(tree(-50,30),tree(-50,30));let bushes=0;for(let i=-150;i<150;i+=2)for(let j=-150;j<150;j+=2)if(brush(i,j))bushes++;assert(bushes>40)
 const a=ring({reach:60,cell:gap,make:tree,slack:3}),b=ring({reach:60,cell:gap,make:tree,slack:3}),list=r=>{const l=[];r.each(o=>l.push(o.x.toFixed(3)+' '+o.z.toFixed(3)));return l.sort()}
 for(let x=-160;x<=-110;x+=2)while(a.move(x,90,300));while(b.move(-110,90));const near=l=>l.filter(q=>{const [x,z]=q.split(' ').map(Number);return Math.hypot(x+110,z-90)<48});assert.deepEqual(near(list(a)),near(list(b)),'the way there does not matter');assert(near(list(a)).length>10)
 let had=0;b.about(-110,90,9,()=>had++);const gone=b.fell(-110,90,9);assert.equal(gone,had);let left=0;b.about(-110,90,9,()=>left++);assert.equal(left,0)
 console.log('Woods passed')
}
{// Every key and every gamepad button that does something is on the help page.
 const {keys,bindings,keyName,padName}=await import('./dist/controls.js'),{manual}=await import('./dist/manual.js')
 const written=new Set(manual.flatMap(m=>m.rows.flatMap(r=>r[0].split(/ +/)))),pads=new Set(manual.flatMap(m=>m.rows.flatMap(r=>(r[2]||'').split(/ +/))))
 const label=code=>/^Digit[1-9]/.test(code)?'1–9':keyName(code)
 for(const code of Object.keys(keys))assert.ok(written.has(label(code)),'the help page leaves out '+code+' ('+keys[code]+')')
 assert.equal(padName.length,bindings.length);for(const b of padName)assert.ok(pads.has(b),'the help page leaves out gamepad '+b)
 console.log('Help page covers every control')
}
{// Full screen: which way a device gets, what counts as a slip of the thumb, and marks that keep clear of the buttons.
 const {wayOf,slipped,cramped,steps}=await import('./dist/fullscreen.js'),{aside}=await import('./dist/marks.js'),{readFileSync,existsSync}=await import('node:fs')
 assert.equal(wayOf({able:true,fingers:true,apple:true}),'switch','an iPad, or an iPhone that has learnt it');assert.equal(wayOf({fingers:true,apple:true}),'steps');assert.equal(wayOf({alone:true,fingers:true,apple:true}),'whole');assert.equal(wayOf({}),'keys');assert.equal(wayOf({fingers:true}),'')
 for(const way of ['steps','keys','whole'])for(const [name,list,after] of steps[way])assert.ok(name&&list.length&&list.every(t=>/\.$/.test(t))&&typeof after==='string')
 assert.ok(slipped(1000,1600,-1e9),'the lever pulled back');assert.ok(!slipped(-1e9,1600,-1e9),'left with no hand on the controls');assert.ok(!slipped(9000,9500,1600),'twice in a row is meant')
 // The two screens of an iPhone Duo, with Safari's bars and without, whichever way round the phone tells its size.
 for(const glass of [[951,669],[669,951]]){assert.ok(cramped(951,537,glass)&&cramped(669,780,glass));assert.ok(!cramped(951,640,glass)&&!cramped(669,951,glass))}assert.ok(!cramped(951,537,[0,0]))
 const box=(left,top,right,bottom)=>({left,top,right,bottom}),clear=([x,y],all,w=44,h=20)=>all.every(b=>x<=b.left-w||x>=b.right+w||y<=b.top-h||y>=b.bottom+h)
 for(const [W,H] of [[382,532],[594,320],[951,537],[1280,720]]){
   const all=[box(8,12,190,150),box(8,156,190,205),box(W-158,12,W-8,56),box(W-76,H-290,W-8,H-73),box(8,H-177,112,H-73),box(120,H-73,W-120,H-11)]
   for(let x=0;x<=W;x+=9)for(let y=0;y<=H;y+=9){const [u,v]=aside(x,y,all,[W,H]);if(clear([x,y],all))assert.deepEqual([u,v],[x,y],'nothing in the way, nothing moved');else assert.ok(clear([u,v],all),W+'×'+H+': the mark at '+x+','+y+' lies behind an instrument')}}
 const at=new URL('./dist/',import.meta.url),app=JSON.parse(readFileSync(new URL('game.webmanifest',at)));assert.equal(app.display,'standalone','what an iPhone understands')
 for(const i of app.icons){const png=readFileSync(new URL(i.src,at));assert.equal(png.readUInt32BE(16)+'x'+png.readUInt32BE(20),i.sizes)}
 for(const [,file] of readFileSync(new URL('index.html',at),'utf8').matchAll(/(?:href|src)="([\w./-]+)/g))assert.ok(existsSync(new URL(file,at)),'the page asks for '+file)
 console.log('Full screen and the marks passed')
}
{// The stores: what is seen soonest travels first, however late it was ordered, and a lost file is sent for again.
 const {stores,soon}=await import('./dist/stores.js'),{proceed}=await import('./dist/jobs.js'),sent=[],way={},tick=async(n=6)=>{while(n--)await Promise.resolve()}
 const fetching=file=>{sent.push(file);return new Promise((ok,no)=>way[file]={ok:()=>{ok(file.toUpperCase());return tick()},no:()=>{no(Error('lost'));return tick(12)}})}
 const store=stores(fetching,{hands:2,again:1,wait:()=>Promise.resolve()}),a=store.order('a',soon.later),first=store.order('b',soon.first);store.order('c',soon.near);store.order('d',soon.later);assert.equal(store.order('a',soon.later),a,'one file, one order')
 await tick();assert.deepEqual(sent,['b','c'],'sorted before the first one leaves, and no more than there are hands');store.order('d',soon.bridge);await way.b.ok();assert.equal(await first,'B');assert.deepEqual(sent,['b','c','d'],'sooner is moved up')
 store.order('e',soon.now);await tick();assert.equal(sent.at(-1),'e','what is needed now does not wait for a hand');assert.deepEqual(store.tally(soon.first),{here:1,all:2});store.drop('b');assert.equal(await store.order('b'),undefined,'given up once it has been handed over')
 await way.e.no();assert.equal(sent.at(-1),'e','asked for again');await way.e.ok();assert.equal(await store.order('e'),'E');await way.c.ok();await way.d.ok();assert.equal(sent.at(-1),'a');const lost=assert.rejects(a);await way.a.no();await way.a.no();await lost;await store.settled();assert.deepEqual(store.tally(),{here:5,all:5});assert.equal(sent.length,7)
 // Whoever is handed something can have it struck from the ledger at that very moment, or every picture would stay in memory.
 {const s=stores(async file=>file),got=await s.order('x').then(v=>{s.drop('x');return v});assert.equal(got,'x');assert.equal(await s.order('x'),undefined,'dropped as it was handed over')}
 // Building in steps: a job without a limit is finished, one with a limit does one part at least.
 const job=function*(){for(let i=0;i<5;i++)yield;return 'done'};assert.deepEqual(proceed(job()),{done:true,value:'done'});const slow=job();for(let i=0;i<5;i++)assert.equal(proceed(slow,0).done,false);assert.equal(proceed(slow,0).value,'done')
 // The page lists every code file, so that none has to be found first.
 const {listed,wanted}=await import('./links.mjs');assert.deepEqual(listed(),wanted(),'the list of code files is out of date: run node links.mjs')
 // Every picture has a tone to stand in for it, and a phone gets none that is larger than it can show.
 const {pocket,tones}=await import('./dist/pocket.js'),{readdirSync,readFileSync,existsSync}=await import('node:fs'),at=new URL('./dist/',import.meta.url),skies=['starmap','globe','clouds','vapor']
 const read=file=>readFileSync(new URL(file,at)),size=b=>{if(b.toString('latin1',8,12)==='WEBP'){const kind=b.toString('latin1',12,16);return kind==='VP8X'?[1+b.readUIntLE(24,3),1+b.readUIntLE(27,3)]:kind==='VP8L'?[1+(b.readUInt32LE(21)&16383),1+(b.readUInt32LE(21)>>14&16383)]:[b.readUInt16LE(26)&16383,b.readUInt16LE(28)&16383]}
   for(let i=2;i<b.length;){const m=b[i+1],n=b.readUInt16BE(i+2);if(m>=0xc0&&m<=0xcf&&![0xc4,0xc8,0xcc].includes(m))return [b.readUInt16BE(i+7),b.readUInt16BE(i+5)];i+=2+n}}
 const small=new Map(Object.entries(pocket).flatMap(([kind,names])=>names.split(' ').map(n=>[n,'assets/pocket/'+n+'.'+kind]))),unused=/denim_fabric|metal_plate_02|stratus|satin-(nor|color)|title/
 const all=readdirSync(new URL('assets',at)).filter(f=>/\.jpg$/.test(f)&&!unused.test(f)).map(f=>'assets/'+f).concat('vapor.jpg');assert.ok(all.length>50)
 for(const file of all){const name=file.replace(/.*\/|\.\w+$/g,''),given=small.get(name)||file,most=skies.includes(name)?2048:1024;assert.match(tones[name]||'',/^[\da-f]{6}$/,'no tone for '+name+': run pocket.py');assert.ok(Math.max(...size(read(given)))<=most,given+' is too large for a phone: run pocket.py')}
 globalThis.matchMedia??=()=>({matches:true});const {opening,edition}=await import('./dist/supply.js');for(const file of opening)assert.ok(all.includes(file)&&existsSync(new URL(edition(file),at)),file)
 // A model for phones has the same shape as the full one and pictures of 512 pixels at most.
 const parts=file=>{const b=read(file),n=b.readUInt32LE(12),j=JSON.parse(b.toString('utf8',20,20+n));return {j,view:i=>{const v=j.bufferViews[i],o=28+n+(v.byteOffset||0);return b.subarray(o,o+v.byteLength)}}}
 const shapes=readdirSync(new URL('assets',at),{recursive:true}).filter(f=>/\.glb$/.test(f)&&!/pocket/.test(f)).map(f=>'assets/'+f.replace(/\\/g,'/'));assert.ok(shapes.length>25)
 for(const file of shapes){
   const own=small.get(file.replace(/.*\/|\.glb$/g,'')),full=parts(file),less=parts(own||file),shown=new Set((full.j.images||[]).map(i=>i.bufferView));assert.deepEqual({...less.j,bufferViews:0,buffers:0},{...full.j,bufferViews:0,buffers:0},file+' differs on a phone: run pocket.py')
   for(let i=0;i<full.j.bufferViews.length;i++)if(!shown.has(i))assert.ok(less.view(i).equals(full.view(i)),file+' has another shape on a phone: run pocket.py')
   if(/crew/.test(file)||own)for(const i of less.j.images||[])if(/webp|jpeg/.test(i.mimeType))assert.ok(Math.max(...size(less.view(i.bufferView)))<=512,file+' has a large picture for a phone: run pocket.py')
   assert.ok(!full.j.nodes.some(n=>n.extras)||!/crew/.test(file),file+' carries notes: run slim.py')}
 // The crew's movements are packed: every turn is a whole number, and every clip and joint the game asks for is there.
 for(const k of 'fm'){const {j}=parts('assets/crew/moves-'+k+'.glb'),names=new Set(j.nodes.map(n=>n.name));assert.deepEqual(j.animations.map(c=>c.name).sort(),['desk','idle','listen','look','read','run','talk','walk','work'])
   for(const n of ['Bip01','Bip01 Neck','Bip01 Head','Bip01 Spine1','Bip01 L UpperArm','Bip01 R UpperArm','Bip01 L Thigh','Bip01 R Thigh','Bip01 L Calf','Bip01 R Calf'])assert.ok(names.has(n)||names.has(n.replace(/ /g,'_')),n)
   for(const c of j.animations)for(const {sampler,target} of c.channels)if(target.path==='rotation')assert.ok(j.accessors[c.samplers[sampler].output].normalized,'movements are not packed: run slim.py')}
 console.log('Stores, steps, the list of files and the editions for phones passed')
}
{// Light travels through a grid of cubes made from the triangles of a deck. In a room with one window
 // the distances are exact, rays end where geometry says, a lamp keeps its surface however it lies,
 // and a rail stops a part of the light only.
 const {grid,fill,cube,meet,OUTSIDE}=await import('./dist/voxels.js'),still=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]
 const quad=(a,b,c,d)=>[...a,...b,...c,...a,...c,...d],part=(pos,more)=>({pos:new Float32Array(pos.flat()),count:pos.flat().length/9,matrix:still,...more})
 const room=[[[0,0,0],[0,0,8],[6,0,8],[6,0,0]],[[0,4,0],[6,4,0],[6,4,8],[0,4,8]],[[0,0,0],[0,4,0],[0,4,8],[0,0,8]],[[6,0,0],[6,0,8],[6,4,8],[6,4,0]],[[0,0,8],[0,4,8],[6,4,8],[6,0,8]],
  [[0,0,0],[2,0,0],[2,4,0],[0,4,0]],[[4,0,0],[6,0,0],[6,4,0],[4,4,0]],[[2,0,0],[4,0,0],[4,1,0],[2,1,0]],[[2,3,0],[4,3,0],[4,4,0],[2,4,0]]].map(q=>quad(...q))
 const make=parts=>{const g=grid([{low:[0,0,0],high:[6,4,8]}]);for(const _ of fill(g,parts));return g},seed=(n=>()=>((n=Math.imul(n^n>>>15,1|n)+0x6d2b79f5|0)>>>0)/4294967296)(7)
 const g=make([part(room,{skin:3})]),[nx,ny,nz]=g.n,taken=i=>g.data[i*4+3]>127
 for(let i=0,n=0;n<300;i+=97){const at=i%(nx*ny*nz),x=at%nx,y=Math.floor(at/nx)%ny,z=Math.floor(at/nx/ny);if(!x||!y||!z||x>nx-2||y>ny-2||z>nz-2||taken(at))continue;n++
   let near=99;for(let c=0;c<nz;c++)for(let b=0;b<ny;b++)for(let a=0;a<nx;a++)if(taken(a+nx*(b+ny*c)))near=Math.min(near,Math.max(Math.abs(a-x),Math.abs(b-y),Math.abs(c-z)));assert.equal(g.data[at*4+3],near,'the way that is clear')}
 let steps=0;for(let i=0;i<3000;i++){const z=1-2*seed(),f=6.2832*seed(),r=Math.sqrt(1-z*z),d=[r*Math.cos(f),z,r*Math.sin(f)],from=[.3+5.4*seed(),.3+3.4*seed(),.3+7.4*seed()],hit=meet(g,from,d);steps+=hit.steps
   const k=-from[2]/d[2],x=from[0]+d[0]*k,y=from[1]+d[1]*k,out=d[2]<0&&x>2&&x<4&&y>1&&y<3,edge=d[2]<0&&Math.min(Math.abs(x-2),Math.abs(x-4),Math.abs(y-1),Math.abs(y-3))<.26;if(!edge)assert.equal(g.data[hit.at*4]===OUTSIDE,out,'a ray finds the wall or the window')}
 assert(steps/3000<12,'long free stretches are crossed in one step')
 // Strips of the same size, straight and askew, across cubes and inside one.
 for(const [turn,at] of [[0,[3,3.9,4]],[.4,[3.1,3.03,4.2]],[1.2,[2.9,2.4,3.7]]]){const c=Math.cos(turn),s=Math.sin(turn),strip=quad([-2,0,-.06],[2,0,-.06],[2,0,.06],[-2,0,.06]),h=make([part(room,{skin:3}),{pos:new Float32Array(strip),count:2,matrix:[c,0,-s,0,0,1,0,0,s,0,c,0,...at,1],lamp:1}]);let area=0
   for(let i=0;i<h.data.length;i+=4)if(h.data[i+2]>0&&h.data[i]!==OUTSIDE)area+=h.data[i+2]/255*(h.data[i+3]-128)/127*h.size**2;assert(Math.abs(area/.48-.8)<.25,'a strip gives as much light as it has surface, however it lies: '+area.toFixed(2))}
 const rail=make([part(room,{skin:3}),part([quad([1,1,3.95],[5,1,3.95],[5,1.05,3.95],[1,1.05,3.95])],{skin:4})]),a=(rail.data[cube(rail,3,1.02,3.95)*4+3]-128)/127;assert(a>0&&a<.3,'a rail lets most of the light by')
 console.log('Light passed')
}
{// Every sound the game asks for by name is in the mixer, and every recording is on disk.
 const {readdirSync,readFileSync,existsSync}=await import('node:fs'),{effects,alarms,others}=await import('./dist/sound.js'),{loops}=await import('./dist/hearing.js')
 const special=new Set(['alarm','hull','step','call']),at=new URL('./dist/',import.meta.url)
 for(const f of readdirSync(at).filter(f=>f.endsWith('.js')))for(const [,a,b] of readFileSync(new URL(f,at),'utf8').matchAll(/\b(?:sound|cue)\('([\w-]+)'|\bcue:'([\w-]+)'/g))assert.ok(effects[a||b]||special.has(a||b),f+' plays an unknown sound: '+(a||b))
 for(const take of [...Object.entries(effects).map(([k,e])=>e.take||k),...Object.values(alarms).map(a=>a[0]),...others,...Object.keys(loops),'engine'])assert.ok(existsSync(new URL('sound/'+take+'.mp3',at)),'no recording for '+take)
 console.log('Every sound has a recording')
}
