// Every order the captain can give, in one table: what it is called, what it will do, what stands
// in its way and whether it is already on. The action bar and the orders wheel are both read from
// here, so a new order is one row and turns up in both. No page and no renderer in this file.
import {keys,keyName,padName,bindings} from './controls.js'
import {aims} from './battle.js'
import {sections} from './structure.js'
import {stars,linked} from './stars.js'
import {ashore} from './floors.js'
import {lastDeck,number} from './ship.js'
import {current} from './landing.js'
import {offTown} from './capital.js'
import {summary} from './tally.js'

// What the ship is doing, which decides what can be ordered.
export function situation(s,p){
 if(p.lift||p.stand)return 'moving'
 if(p.trip)return 'trip'
 if(p.walk)return p.ground?'pad':ashore(p.deck)?'city':'foot'
 return p.docked?'docked':p.landed?'landed':p.airborne?'air':'space'
}
export const atLift=p=>p.walk&&!p.out&&!p.ground&&!p.lift&&p.z>=39.65&&Math.abs(p.x)<4
// Why a manoeuvre cannot start right now, or '' when it can.
export function refusal(type,s,p){
 const port=type==='dock'||type==='undock'
 if(p.walk)return 'Return to the helm on deck 01'
 if(s.battle){
   if(type!=='jump')return 'Break off the attack first'
   if(s.battle.jammer)return 'Interdictor is holding the drive · Disable it or open the range'
   if(s.hp.drive<25)return 'Engines are too damaged to jump'
 }else if(s.running||p.lift)return 'End the drill or lift ride first'
 if(type==='jump'&&!linked(p.sector,p.dest))return p.dest+' is beyond one jump'
 if(type==='dock'&&!stars[p.sector].port)return 'No port at '+p.sector
 if(type==='land'&&stars[p.sector].giant)return p.planet+' has no ground to land on'
 if(s.ejected&&type==='jump')return 'No reactor aboard · Dock to replace it'
 if(!s.battle&&s.hp.drive<50&&!port&&!(p.airborne&&type==='return'))return 'Repair engines to 50% or dock for service'
 if((p.docked&&type!=='undock')||(p.landed&&type!=='launch')||(p.airborne&&!['return','climb'].includes(type)))return p.docked?'Undock before departure':'Return to orbit first'
 return ''
}
// In a battle some keys take on the meaning that matters there.
export const swaps={lock:'target-next',aim:'order-aim',heatshield:'order-decoy',gear:'order-arc',land:'order-security'}

// On a passage: the parts that can be flown by hand, and how long she can still turn back.
const steerable=p=>p.trip?.sail?p.sail?.way==='in'&&p.sail.stage<3:['land','launch','return','cruise'].includes(p.trip?.type)&&p.air.h<=820&&p.air.h>=20
const turnable=p=>!!p.trip?.sail&&p.trip.type==='dock'&&(!p.sail||p.sail.stage<1)
const on=v=>v?'On':'Off',pct=v=>Math.round(v)+'%',inFight=s=>s.battle?'':'Only in a battle'
const clear=(s,p)=>p.landed||p.docked||p.airborne||p.trip?'Return to open space first':''
// `label` and `note` may be words or a function of the state. `why` returns what is in the way.
// `stay` leaves the wheel open, for orders given several times in a row. `hold` acts while pressed.
export const orders={
 orders:{icon:'orders',label:'Orders',note:'Every order, on one wheel'},
 // ---- Helm
 jump:{icon:'jump',label:(s,p)=>p.nav.charging?'Stand down':'Jump to '+p.dest,note:(s,p)=>p.nav.charging?'Lets the drive field collapse':'Charges the hyperdrive, then goes',why:(s,p)=>refusal('jump',s,p),on:(s,p)=>p.nav.charging},
 cruise:{icon:'land',label:(s,p)=>(stars[p.sector].giant?'Skim ':'Fly to ')+p.planet,note:(s,p)=>stars[p.sector].giant?'The cloud tops refill the shield cells':'Takes her to the edge of the air',why:(s,p)=>refusal('cruise',s,p)},
 dock:{icon:'dock',label:(s,p)=>p.docked?'Undock':'Dock',note:(s,p)=>p.docked?'Casts off and stands out to space':(s.port||'Haven')+' · Berth 07',why:(s,p)=>refusal(p.docked?'undock':'dock',s,p)},
 idle:{icon:'stop',label:'Full stop',note:'Thrust to zero',why:(s,p)=>p.landed||p.docked?'Already at rest':''},
 back:{icon:'walk',label:'Walk the ship',note:'Leave the chair',why:(s,p)=>p.airborne?'Not while flying in air':''},
 chart:{icon:'chart',label:'Star chart',note:(s,p)=>p.course?'Course set for '+p.course:'Seven systems'},
 view:{icon:'view',label:(s,p)=>p.out?p.walk?'Back inside':'Bridge view':'Outside view',note:'Changes the camera, not the course'},
 climb:{icon:'climb',label:(s,p)=>p.auto?.name==='orbit'?'Take over':'Climb to orbit',note:'The autopilot flies it. Touch the stick to take over',why:(s,p)=>refusal('climb',s,p),on:(s,p)=>p.auto?.name==='orbit'},
 land:{icon:'nav',label:(s,p)=>p.landed?'Climb to orbit':p.auto?.name==='land'?'Take over':'Autoland',note:(s,p)=>p.landed?'Lifts off and leaves the air':'Down to the pad without a hand on the stick',why:(s,p)=>refusal(p.landed?'launch':'return',s,p),on:(s,p)=>p.auto?.name==='land'},
 hover:{icon:'hover',label:(s,p)=>p.air.hover?'Fly on':'Hover',note:(s,p)=>p.air.hover?'Gets under way again':'The lift field holds her still',on:(s,p)=>p.air.hover},
 gear:{icon:'gear',label:(s,p)=>p.air.gearDown?'Gear up':'Gear down',note:'Landing legs',on:(s,p)=>p.air.gearDown},
 thrusters:{icon:'slide',label:(s,p)=>p.slide?'Steer':'Thrusters',note:(s,p)=>p.slide?'The stick turns her again':'The stick slides her: sideways, up and down',why:(s,p)=>situation(s,p)==='space'?'':'For open space',on:(s,p)=>!!p.slide},
 setdown:{icon:'steps',label:(s,p)=>p.landing?'By hand':'Land by steps',note:(s,p)=>p.landing?'Leaves the steps. She keeps her height':'On thrusters, one step at a time, where the ground is level',why:(s,p)=>p.air.hover?'':'Hover first',on:(s,p)=>!!p.landing},
 proceed:{icon:'skip',label:(s,p)=>p.landing?current(p.landing).order:'Proceed',note:(s,p)=>p.landing?.go?'The crew is flying it':'The crew flies this step',why:(s,p)=>p.landing?'':'No landing under way',on:(s,p)=>!!p.landing?.go,hot:(s,p)=>!!p.landing&&!p.landing.go},
 landall:{icon:'land',label:'All the way',note:'Every step that is left, without stopping',why:(s,p)=>p.landing?'':'No landing under way',on:(s,p)=>!!p.landing?.all},
 goaround:{icon:'climb',label:'Go around',note:'Back up to eighty metres',why:(s,p)=>p.landing?'':'No landing under way'},
 heatshield:{icon:'shield',label:(s,p)=>p.air.shieldUp?'Stow heat shield':'Heat shield',note:(s,p)=>pct(p.air.guard)+' left',on:(s,p)=>p.air.shieldUp},
 hold:{icon:'hold',label:'Hold course',note:'Keeps this height and heading',why:(s,p)=>p.air.hover?'Get under way first':'',on:(s,p)=>p.auto?.name==='hold'},
 yawl:{icon:'turnL',label:'Left',hold:true},yawr:{icon:'turnR',label:'Right',hold:true},
 ground:{icon:'walk',label:'Go outside',note:(s,p)=>'Walk on '+p.planet},
 accept:{icon:'bridge',label:'Go aboard',note:'Up the ramp to engineering'},
 boardStation:{icon:'walk',label:'Go ashore',note:(s,p)=>'Through the airlock to '+(s.port||'Haven'),why:(s,p)=>p.docked?'':'Dock first'},
 service:{icon:'repair',label:'Port services',note:'Repairs and supplies',why:(s,p)=>p.docked?'':'Dock first'},
 transit:{icon:'lift',label:'Transit',note:'Six districts of Concord',why:(s,p)=>p.docked||ashore(p.deck)?'':'Dock at Concord first'},
 'stop-0':{icon:'bridge',label:'To Meridian',note:'Back to berth 07'},
 helm:{icon:'bridge',label:'To the helm',note:'Take the captain’s chair'},
 deck:{icon:'map',label:(s,p)=>p.map&&!p.clam?'Hide map':'Map',note:'Plan of this deck',on:(s,p)=>p.map,why:(s,p)=>p.clam?'It is below the fold':''},
 places:{icon:'deck',label:'Go to a deck',note:'Fourteen decks. You walk there and take the lift'},
 ascend:{icon:'lift',label:(s,p)=>'Up · '+number(p.deck-1)},descendDeck:{icon:'lift',label:(s,p)=>'Down · '+number(p.deck+1)},
 brisk:{icon:'walk',label:(s,p)=>p.brisk?'Walk':'Jog',note:'Your pace on foot',on:(s,p)=>p.brisk},
 // ---- On the way somewhere
 manual:{icon:'nav',label:(s,p)=>p.sail?.manual?'Autodock':'Take control',note:(s,p)=>p.sail?.manual?'The harbour pilot takes over':'Fly this part by hand',why:(s,p)=>steerable(p)?'':'Nothing to steer here',on:(s,p)=>!!p.sail?.manual},
 breakoff:{icon:'about',label:'Break off',note:'Turns back to open space',why:(s,p)=>turnable(p)?'':'Too late to turn back'},
 skip:{icon:'skip',label:(s,p)=>p.lift?'Arrive now':'Finish',note:'Straight to the end of the ride',why:(s,p)=>p.trip||p.lift?.car?'':'Nearly there'},
 // ---- Tactical
 arms:{icon:'aim',label:(s,p)=>p.guns?.armed?'Make safe':'Arm weapons',note:(s,p)=>p.guns?.armed?'Locks the guns and tubes again':'Beams, missiles and torpedoes against the ground. A city is warned first',why:(s,p)=>p.airborne?p.air.sub>=1?'Surface first':s.hp.guns<20?'Weapons array offline':'':p.landed?'Lift off first':'For use over a planet',on:(s,p)=>!!p.guns?.armed},
 fire:{icon:'fire',label:(s,p)=>p.airborne?'Beams':'Fire',hold:true,note:'Beams and guided missiles'},
 missile:{icon:'missile',label:s=>'Missile '+s.missiles,note:'Guided. Hold for a salvo of eight',hold:true,why:(s,p)=>!p.guns?.armed?'Arm the weapons first':s.hp.guns<20?'Weapons array offline':s.missiles?'':'The armoury is making more'},
 rail:{icon:'rail',label:(s,p)=>p.guns?.rest>0?'Rail '+p.guns.rest.toFixed(1):'Rail gun',note:'Goes straight through several buildings',why:(s,p)=>!p.guns?.armed?'Arm the weapons first':s.hp.guns<20?'Weapons array offline':p.guns.rest>0?'Charging':''},
 target:{icon:'lock',label:'Next building',note:'Keeps the aim on one building ahead',why:(s,p)=>p.guns?.armed?'':'Arm the weapons first',on:(s,p)=>!!p.guns?.lock,stay:true},
 tally:{icon:'tally',label:'Damage report',note:(s,p)=>{const t=p.below?.();return t&&t.toll.since!==null?summary(t):'Lives, buildings, property, and what did it'},why:(s,p)=>p.airborne||p.landed?'':'For use over a planet'},
 mend:{icon:'repair',label:'Rebuild the city',note:'Everything here as it was when you came',why:(s,p)=>p.airborne||p.landed?'':'For use over a planet'},
 torpedo:{icon:'torpedo',label:s=>'Torpedo '+s.tubeStatus,note:(s,p)=>p.airborne?'Brings down a tower. Hold to load up to three warheads':'Heavy. Best once their shield is down',hold:true,why:s=>s.tubes&&s.hp.guns>=20?'':'Tubes '+s.tubeStatus.toLowerCase()},
 'target-next':{icon:'lock',label:'Next target',note:s=>s.battle?.current?s.battle.current.name+' · '+Math.round(s.distance)+' m':'No contacts',why:s=>s.battle?s.battle.live.length?'':'No contacts':'No contacts',stay:true},
 'order-aim':{icon:'aim',label:s=>s.battle?'Aim · '+aims[s.battle.aim]:'Aim',note:'What the guns try to break first',why:inFight,stay:true,on:s=>!!s.battle&&s.battle.aim!=='hull'},
 auto:{icon:'fire',label:'Auto fire',note:s=>on(s.auto)+' · Guns fire at the target by themselves',on:s=>s.auto,stay:true},
 boost:{icon:'shield',label:'Shield boost',note:s=>on(s.boost)+' · Slower guns, stronger shields',on:s=>s.boost,stay:true},
 'order-arc':{icon:'arc',label:s=>'Shields · '+(s.battle?.favour||'even'),note:'Turns shield power to one side',why:inFight,stay:true,on:s=>!!s.battle?.favour},
 'order-decoy':{icon:'decoy',label:s=>'Decoys · '+(s.battle?.decoys??3),note:'Breaks their lock and fools missiles in flight',why:s=>s.battle?s.battle.decoys?'':'Decoy launcher is reloading':'Only in a battle',hot:s=>!!s.battle?.threat&&s.battle.decoys>0},
 'order-security':{icon:'guard',label:'Security',note:s=>s.battle?.boarders?'To '+sections[s.battle.boarders.section].name.toLowerCase():'Nobody has come aboard',why:s=>!s.battle?.boarders?'No boarders aboard':s.battle.team>0?'Already engaged':s.battle.rest>0?'Regrouping · '+Math.ceil(s.battle.rest)+' s':'',hot:s=>!!s.battle?.boarders&&s.battle.team<=0&&s.battle.rest<=0},
 drill:{icon:'drill',label:s=>s.battle?'End battle':s.running?'End drill':'Combat',note:s=>s.battle?'Damage and losses stay':s.running?'Damage stays':'Attacks, drills and damage trials',why:clear},
 trial:{icon:'drill',label:'Damage trial',note:'Strike your own hull and see what happens',why:clear},
 'trial-force':{icon:'torpedo',label:'Strength'},
 // ---- Engineering
 systems:{icon:'systems',label:'Systems',note:s=>s.repair?'Repairing now':'Repairs, spares and supplies',hot:s=>Object.values(s.hp).some(v=>v<50)},
 compartments:{icon:'rooms',label:'Compartments',note:'Air, power and bulkheads, deck by deck'},
 structure:{icon:'hull',label:'Hull plan',note:s=>Math.round(s.frame.integrity)+'% structure'},
 goto:{icon:'repair',label:'Go to damage',note:(s,p)=>p.walk&&!p.out?'On foot':'With the outside camera'},
 cool:{icon:'cool',label:'Coolant boost',note:s=>on(s.cooling)+' · Core '+Math.round(s.heat)+' °C. Slows shield recharge',on:s=>s.cooling,stay:true},
 flush:{icon:'purge',label:s=>'Purge heat · '+s.flushes,note:s=>'Core '+Math.round(s.heat)+' °C',why:s=>!s.flushes?'Purge tanks empty':s.heat<=30&&s.thermal<=1?'Core already cold':''},
 reserve:{icon:'air',label:'Reserve air',note:s=>s.reserve+(s.reserve===1?' cylinder':' cylinders')+' left',why:s=>!s.reserve?'All cylinders spent':s.pressure-s.o2<1?s.leak?'Seal the hull first':'No extra air needed':''},
 // ---- Operations
 missions:{icon:'flag',label:'Missions',note:(s,p)=>p.missions.active?p.missions.current.title:'Relief routes'},
 survey:{icon:'scan',label:(s,p)=>'Scan '+p.planet,note:'Surface and atmosphere',why:(s,p)=>p.report?'Scan under way':''},
 log:{icon:'log',label:'Ship’s log',note:s=>s.log[0]?.text||'Nothing yet'},
 crew:{icon:'crew',label:'Officers',note:'Eight people on duty'},
 display:{icon:'quiet',label:'Display',note:(s,p)=>({quiet:'Quiet · Instruments when they matter',full:'Full · Every instrument',clear:'Clear · Only the view'})[p.display],stay:true},
 pause:{icon:'pause',label:'Settings',note:'Sound, graphics, controls and help'}
}
// The wheel's pages. Slots run clockwise from the top, so an order keeps its place and the hand
// learns it. An empty slot is a gap in the ring.
const helm={
 space:['jump','cruise','dock','thrusters','idle','','back','chart'],
 air:['climb','heatshield','gear','hold','land','hover','view','setdown'],
 landed:['land','','ground','','back','','view','chart'],
 docked:['dock','','boardStation','transit','service','','back','view'],
 foot:['helm','deck','places','goto','boardStation','brisk','view',''],
 city:['stop-0','','transit','','brisk','','deck',''],
 pad:['accept','','','','view','','',''],
 trip:['manual','','breakoff','','skip','','view','chart'],
 moving:['','','','','skip','','view','']
}
export const pages={
 helm:{name:'Helm',slots:(s,p)=>helm[situation(s,p)]||helm.space},
 tactical:{name:'Tactical',slots:(s,p)=>p.airborne||p.landed?['arms','target','torpedo','rail','missile','mend','tally','view']:['target-next','order-aim','auto','order-arc','order-decoy','order-security','trial','drill']},
 engineering:{name:'Engineering',slots:()=>['boost','cool','flush','reserve','systems','compartments','goto','structure']},
 operations:{name:'Operations',slots:()=>['missions','survey','log','crew','pause','display','chart','places']}
}
const value=(v,s,p)=>typeof v==='function'?v(s,p):v
// One order as it stands now, ready to be drawn.
export function read(id,s,p){
 const o=orders[id]
 return {id,icon:o.icon,label:value(o.label,s,p),note:value(o.note,s,p)||'',why:o.why?.(s,p)||'',on:!!o.on?.(s,p),hot:!!o.hot?.(s,p),stay:!!o.stay}
}
export const slots=(s,p,page)=>pages[page].slots(s,p).map(id=>id?read(id,s,p):null)

// Nothing can be set down among buildings, so over the city the weapons take that place.
const overTown=p=>p.air.agl>16&&offTown(p.air.x,p.air.z)<70
// The action bar: the few orders that make sense at this moment, most useful first.
export function bar(s,p){
 // In the clamshell the plan of the deck is always in sight, so it needs no key.
 const now=situation(s,p),flying=p.auto&&['land','orbit'].includes(p.auto.name)
 if(p.aim&&p.out&&!p.trip)return ['trial-force','trial']
 if(now==='moving')return p.lift?.car?['skip']:[]
 if(now==='trip')return [...steerable(p)?['manual']:[],...turnable(p)?['breakoff']:[],'skip']
 const list={
   space:()=>s.combat?['fire','torpedo',...s.battle?[s.battle.boarders?'order-security':'order-decoy']:[]]:p.nav.charging?['jump']:[harbour(p)?'dock':'cruise','back'],
   air:()=>p.guns?.armed?['fire','missile','torpedo','rail','arms']:p.landing?['proceed','landall','goaround']:flying?[p.auto.name==='land'?'land':'climb','skip']:p.air.sub>.25?['hover']:p.air.hover?['yawl','yawr',overTown(p)?'arms':'setdown','hover']:p.air.h>470?['heatshield','land']:['arms','gear','hover','land'],
   landed:()=>['ground','back','land'],
   docked:()=>['boardStation','dock','back'],
   foot:()=>p.out?['view']:atLift(p)?[...p.deck>0?['ascend']:[],...p.deck<lastDeck?['descendDeck']:[],'places']:p.clam?['places','helm']:['deck'],
   city:()=>atLift(p)?['transit','stop-0']:p.clam?['transit']:['deck','transit'],
   pad:()=>['accept']
 }[now]()
 // The right thumb reaches the end of the row most easily, so on a touch screen the trigger stands there.
 return [...p.fingers&&list[0]==='fire'?list.reverse():list,'orders']
}
// Close enough to the city that putting in there is the likely next thing.
const harbour=p=>p.harbour==='Concord'&&p.sector==='Vesper'&&p.nav.city?.range<.55

// ---- Which key or button gives an order, found from the bindings so it cannot go out of date.
const also={hold:['aim'],hover:['auto'],climb:['land'],skip:['accept'],proceed:['accept'],thrusters:['auto'],manual:['lock'],arms:['drill'],missile:['cruise'],target:['lock'],rail:['back']},onPad={arms:['jump'],missile:['lock'],rail:['back'],target:['aim'],hold:['deck'],hover:['auto'],gear:['lock'],heatshield:['boost'],skip:['accept'],proceed:['accept'],thrusters:['auto'],manual:['lock']}
export function shortcut(id,pad=false){
 for(const k of [id,...Object.keys(swaps).filter(k=>swaps[k]===id),...(pad?onPad:also)[id]||[]]){
   if(pad){const i=bindings.indexOf(k);if(i>=0)return padName[i]}
   else{const code=Object.keys(keys).find(c=>keys[c]===k);if(code)return keyName(code)}
 }
 return ''
}
