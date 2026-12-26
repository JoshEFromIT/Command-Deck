// Concord as used from the ship: where the city is in open space, the run in, the passage
// through the gate and the berth. Plain state and arithmetic, so the tests can sail it.
//
//   open space --(range closes to 0)--> docking.js flies or assists --> moored --> cast off
import {sight} from './frames.js'
import {gate,berth} from './concord.js'
import {begin,sail,moored,cast,outerMark,heading,progress} from './docking.js'
const wrap=x=>Math.atan2(Math.sin(x),Math.cos(x)),smooth=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)}
const ease=(a,b,rate,dt)=>a+(b-a)*-Math.expm1(-rate*dt)

export const course=-.49                                     // bearing of the city among the stars
export const cityState=()=>({dir:[Math.sin(course),0,-Math.cos(course)],range:1,rate:0,aligned:-1})
const span=3400,farthest=1.35
export const distance=range=>outerMark+range*span            // in hull units of six metres
export const rangeAt=z=>(z-outerMark)/span
export const harbour=p=>p.harbour==='Concord'&&p.sector==='Vesper'

// Closing on the city in open flight. Returns true on the step that reaches the outer mark.
export function closeCity(n,s,dt,held=false){
 n.aligned=-sight(n.dir,s.bearing,s.angle)[2]
 const drive=s.speedNow/100,toward=smooth((n.aligned-.72)/.24),away=smooth((.45-n.aligned)/.8)
 n.rate=ease(n.rate,held?0:drive*(.07*away-toward*(.034+.14*Math.max(0,n.range))),1.1,dt)
 const was=n.range;n.range=Math.min(farthest,Math.max(rangeAt(gate.front+44),n.range+n.rate*dt))
 return !held&&was>0&&n.range<=0&&n.aligned>.9||!held&&n.range<=0&&n.rate<-.004&&n.aligned>.95
}
export const words={in:['Concord Control has you · Follow the lane','Through the gate · Hold your line','Harbour basin · Berth 07 ahead','Alongside · Hold','Clamps closing','Boarding bridge out','Equalizing pressure','Docked'],
 out:['Clear of the gate','Outbound through the gate','Coming about in the basin','','Clamps open','Boarding bridge in','Sealing the airlock','']}
const cues={in:['radio','entry','radio','thrust','couple','lift','door','ok'],out:['ok','entry','thrust','','couple','lift','door','']}
// Starts a passage. `z` is where along the lane she is; a trip with a lead flies there first.
export function setSail(p,s,type,manual=false){
 const n=p.nav.city;p.nav.charging=false;p.nav.clear=null
 p.trip={type,sail:true,t:0,duration:1e3,fraction:0,label:'',phase:-1,lead:type==='dock'&&!manual}
 if(type==='undock')p.sail=cast()
 else if(manual){p.sail=begin(Math.max(gate.front+44,distance(n.range)),true);p.sail.v=s.speedNow*.9;p.sail.yaw=-wrap(s.bearing-course);p.sail.nose=-s.angle}
 else p.sail=null
}
function finish(p,s){
 const n=p.nav.city,out=p.trip.type==='undock';p.trip=null;n.rate=0
 if(out){n.range=rangeAt(p.sail.z);p.sail=null;p.docked=false;s.bearing=course-Math.PI;s.angle=0;s.say('Clear of Concord · Free flight',4)}
 else{p.sail=moored();n.range=0;p.docked=true;s.bearing=course;s.angle=0;s.say('Docked · Board to go ashore',4)}
}
export function passage(p,s,stick,dt,sound){
 const t=p.trip,n=p.nav.city;t.t+=dt
 if(dt>4){if(!p.sail)p.sail=begin();p.sail.z=t.type==='undock'?gate.front+190:berth[2];finish(p,s);return}
 if(!p.sail){
   // Come about and run in; the pace falls away so that control takes her at docking speed.
   const turn=wrap(course-s.bearing);s.bearing+=turn*-Math.expm1(-1.7*dt);s.angle*=Math.exp(-1.7*dt)
   const left=distance(n.range)-outerMark;if(Math.abs(turn)<.7)n.range-=Math.min(760,left*.55+90)*smooth(1.2-Math.abs(turn)*1.6)*dt/span
   t.label=Math.abs(turn)>.2?'Coming about · Concord':'Running in · Concord';t.fraction=0
   if(n.range<=0){n.range=0;p.sail=begin(outerMark,false);p.sail.v=90;p.sail.yaw=-wrap(s.bearing-course);t.phase=-1}
   return
 }
 const d=p.sail
 for(const e of sail(d,stick,dt))if(e.kind==='scrape'){s.jolt(2+e.power*7,'starboard');sound('boom');s.say(d.stage<2?'Hull contact · Gate':'Hull contact',2.4)}
 if(t.phase!==d.stage){t.phase=d.stage;const cue=cues[d.way][d.stage];if(cue)sound(cue)}
 t.label=words[d.way][d.stage]||t.label;t.fraction=progress(d)
 s.bearing=course-heading(d);s.angle=-d.nose
 if(d.done)finish(p,s)
}
// Hands off the approach. Only outside: past the gate the harbour does not let go of her.
export function breakOff(p,s){
 if(!p.trip?.sail||p.trip.type!=='dock'||p.sail&&p.sail.z<gate.front+44)return false
 if(p.sail)p.nav.city.range=rangeAt(p.sail.z);p.nav.city.rate=0;p.trip=p.sail=null;s.say('Approach broken off',2);return true
}
