// What the ship tells the captain in words. One line, so there is one place to look: a warning
// if there is one, and under it what was just said, or a tip. In each table the first rule that
// applies wins, so the order of the rows is the order of importance.
import {systems,decks,levels,number,places,room} from './ship.js'
import {sections} from './structure.js'
import {weapons,scenarios} from './battle.js'
import {advice,altitude,speedLabel,metres} from './aero.js'
import {ashore} from './floors.js'
import {atLift} from './orders.js'
import {progress} from './landing.js'

const secs=t=>Math.max(0,t).toFixed(1)+' s',clock=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')
const inAir=p=>p.airborne&&!p.trip
const siege=s=>s.battle?.live.find(h=>h.mode==='siege')
const warnings=[
 [s=>s.perish,()=>''],
 [s=>s.core,s=>'Reactor fails in '+Math.ceil(s.core.left)+' s'],
 [s=>s.battle?.boarders,s=>'Boarders in '+sections[s.battle.boarders.section].name.toLowerCase()],
 [s=>s.battle?.threat,s=>{const o=s.battle.threat;return weapons[o.kind].name+' → '+sections[o.section].name+' · '+secs(o.duration-o.age)}],
 [siege,s=>siege(s).name+' is charging her siege lance · '+Math.round(siege(s).charge*100)+'%'],
 [s=>s.duel&&s.incoming,s=>s.evade>=1?s.enemyGun+' evaded':s.enemyGun+' → '+systems[s.incoming]+' · '+secs(s.eta)],
 [s=>s.incoming,s=>'Incoming · '+systems[s.incoming]+' · '+secs(s.eta)],
 [s=>s.leak>0,s=>'Hull breach'+(s.frame.outside>.4?'':' · '+Math.round(s.pressure)+'% pressure')],
 [(s,p)=>inAir(p)&&advice(p.air)[1],(s,p)=>advice(p.air)[0]],
 [s=>s.thermal>=85,()=>'Overheating · Reduce thrust'],
 [s=>s.critical&&!s.battle,s=>Object.values(s.hazards)[0]||(s.hp.air<50?'Life support failing':s.hp.hull<40?'Hull critical':'Low oxygen')]
]
const way=p=>{const {lift,dest}=p.route;return lift?.tube?'Transit to '+(lift.to?levels[lift.to]:'Meridian'):lift?'Lift to '+decks[lift.to]:dest.name||'Walking'}
const words=[
 [(s,p)=>p.trip,(s,p)=>p.trip.label],
 [(s,p)=>p.lift,(s,p)=>p.lift.tube?(p.lift.beam?'Transfer · ':'Transit · ')+p.lift.goal:'Lift · '+decks[p.lift.to]],
 [s=>s.t<s.until,s=>s.message],
 [(s,p)=>p.route,(s,p)=>way(p)],
 [(s,p)=>p.landing,(s,p)=>{const {at,of,step}=progress(p.landing);return 'Step '+at+' of '+of+' · '+step.name+(p.landing.go?'':p.fingers||p.pad?'':' · Enter to proceed')}],
 [(s,p)=>p.auto&&p.airborne,(s,p)=>'Autopilot · '+p.auto.label],
 [(s,p)=>p.slide&&!p.walk&&!p.landed&&!p.docked&&!p.airborne,()=>'Thrusters · The stick slides her'],
 [(s,p)=>s.repair,s=>'Repairing '+systems[s.repair].toLowerCase()+' · '+Math.floor(s.hp[s.repair])+'%'],
 [(s,p)=>p.pad&&!p.unlocked&&p.sound,()=>'Tap the screen once to turn on sound']
]
// A tip belongs to a situation. It is shown for a few seconds as that begins, and only on the
// first few occasions: after that the captain knows.
const tips=[
 [(s,p)=>s.duel&&s.incoming&&s.enemyGun!=='Lance'&&s.evade<1,s=>'Change thrust by '+s.evadeBy+' to throw it off','dodge'],
 [(s,p)=>s.battle&&!p.walk,(s,p)=>'Hold Fire · Turn a strong shield to the attack','battle'],
 [(s,p)=>s.combat&&!p.walk,()=>'Hold Fire · Torpedo when their shield is down','fight'],
 [(s,p)=>inAir(p)&&p.guns?.armed&&!advice(p.air)[1],(s,p)=>p.pad?'RT beams · X missiles · LS torpedo · B rail gun':p.fingers?'Tap what you want to hit · Hold Beams and slide to sweep':'Space beams · C missiles · Z torpedo · B rail gun','guns'],
 [(s,p)=>inAir(p)&&advice(p.air)[0],(s,p)=>advice(p.air)[0]],
 [(s,p)=>inAir(p),(s,p)=>p.pad?'Left stick flies her · LB RB thrust · RT brakes':'Push to dive, pull to climb · Slow down low to hover','air'],
 [(s,p)=>p.landed&&!p.walk,()=>'Raise the lever to lift off','landed'],
 [(s,p)=>atLift(p),()=>'Touch a deck on the wall display','lift'],
 [(s,p)=>p.docked&&!p.walk,(s)=>'Berth 07 · Airlock open','docked'],
 [(s,p)=>p.walk&&!p.out&&!p.ground,(s,p)=>p.pad?'A uses what is in front of you · D◀ map':p.fingers?'Tap the floor to walk there · Tap a console to use it':'E uses what is in front of you · M for the map','foot'],
 // The second layout is offered twice at most, on a screen held upright, and not before the tip about flying has had its time.
 [(s,p,seen)=>p.halves&&!p.clam&&p.fingers&&!p.walk&&!p.docked&&(p.tip?.id==='halves'||p.tip?.id==='space'&&s.t-p.tip.since>tipTime&&(seen.halves||0)<2),()=>'The clamshell key at the top right puts the helm below the picture','halves'],
 [(s,p)=>!p.walk&&!p.docked,(s,p)=>'Point her at the planet and add thrust'+(p.fingers?'':' · '+(p.pad?'D▶':'Tab')+' for orders'),'space']
]
export const tipTime=8,tipLimit=3
const pick=(rules,s,p,seen)=>{for(const [when,say,id] of rules)if(when(s,p,seen))return {text:say(s,p),id};return {text:'',id:''}}

// `seen` counts how often each tip has been shown. It is kept by whoever calls this.
export function status(s,p,seen={}){
 const warn=pick(warnings,s,p).text;let text=pick(words,s,p).text
 const {text:tip,id=tip.split(' · ')[0]}=pick(tips,s,p,seen)
 if(p.tip?.id!==id){p.tip={id,since:s.t};if(id)seen[id]=(seen[id]||0)+1}
 if(!text&&!warn&&tip&&s.t-p.tip.since<tipTime&&(seen[id]||0)<=tipLimit)text=tip
 return {warn,text}
}
// The corner of the screen: where the captain is, and the one figure worth knowing there. `trip`
// describes a passage under way, as [name, distance, speed or time].
export function whereabouts(s,p,trip=[]){
 const a=p.air,b=s.battle
 if(b)return [scenarios[b.kind].name,b.plan.relief?'Relief in '+clock(Math.max(0,b.plan.relief-b.t)):clock(b.t)]
 if(p.trip)return [trip[0]||p.trip.label,[trip[1],trip[2]].filter(Boolean).join(' · ')]
 if(p.lift)return [p.lift.tube?'Concord transit':'Lift','']
 if(p.ground)return [p.planet,'Landing pad']
 if(p.walk)return ashore(p.deck)?[levels[p.deck],'Concord']:[places[room(p.x,p.z,p.deck)]||decks[p.deck],'Deck '+number(p.deck)]
 if(p.docked)return [s.port||'Haven','Berth 07']
 if(p.landed)return [p.planet,p.onPad===false?'On open ground':'Pad 07']
 if(p.airborne)return [p.planet,a.sub>=1?metres(a.depth)+' deep':altitude(a.h)+' · '+speedLabel(a.v)]
 return [p.sector,p.course?'Course for '+p.course:'']
}
