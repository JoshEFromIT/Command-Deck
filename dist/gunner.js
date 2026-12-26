// The tactical officer, for targets on a planet: arms the weapons and makes them safe, asks for
// the captain's word before firing where people are, keeps the magazines, and says what happened.
// Like the conn, it has no renderer and no page, so the tests give it orders as the game does.
import {gunnery,sight,work,next,point,launch,held,people,nameOf,inTown,arms} from './gunnery.js'
import {souls} from './ruin.js'
import {standing,outline,toTown} from './capital.js'
const {max,min,round,hypot,floor}=Math,count=n=>n.toLocaleString('en-US')
const supplies={missile:5,torpedo:22}            // seconds the armoury takes to make another

// `ground` answers with the state of the town below, or null when there is none to speak of.
export function gunner(p,s,{sound=()=>{},town=()=>null,store={missile:24,torpedo:4}}={}){
 const g=p.guns=gunnery(),made={missile:0,torpedo:0};let downed=0,toldAt=-99,hull=''
 const say=(text,sec)=>s.say(text,sec)
 // Why the weapons cannot be used here, or ''.
 const refusal=()=>!p.airborne?'Weapons are locked on the ground':p.walk?'Return to the helm on deck 01':p.air.sub>=1?'Surface first':s.hp.guns<20?'Weapons array offline · Repair it first':''
 function arm(on=!g.armed,quiet=false){
   if(on===g.armed)return
   if(!on){Object.assign(g,{armed:false,free:false,trigger:false,lock:null,point:null,ray:null});if(!quiet){sound('shift');say('Weapons safe',1.8)}return}
   const why=refusal();if(why){sound('warn');say(why,2.4);return}
   const t=town(),near=t&&outline(...toTown(p.air.x,p.air.z))<420,left=near?souls(t):0;g.armed=true;g.free=false;downed=t?.toll.down||0;sound('ok')
   if(left&&!t.alarm){t.alarm=true;say('Weapons armed · Warning sent, '+t.name+' is clearing out',4.5)}
   else say('Weapons armed',2.4)
 }
 // Asked once each time the weapons are armed, and not at all where nobody is left.
 function allowed(){
   const t=town();if(!t||!held(g,t))return true
   if(s.sure?.key==='town'&&s.t<s.sure.until){s.sure=null;g.free=true;s.log.unshift({h:s.hab.hour,text:'Weapons fired on '+t.name});return true}
   s.sure={key:'town',until:s.t+6};sound('warn');say(t.name+' · '+count(people(g,t))+' people still there · Press again to fire',5.5);return false
 }
 function fire(kind){
   if(!g.armed){arm(true);return false}
   const why=refusal();if(why){say(why,2);return false}
   sight(g,p.air);if(!g.aim){say('Nothing in range',1.4);return false}
   if(!allowed())return false
   if(kind==='beam')return true                       // the trigger does the rest for as long as it is held
   if(g.wait>0)return false
   const no=s.loose(kind);if(no){sound('warn');say(no,1.6);return false}
   launch(g,kind,p.air);sound(kind==='torpedo'?'torpedo':'launch');return true
 }
 function choose(){const o=next(g,p.air);sound(o?'tick':'warn');say(o?nameOf(o)+' · '+round(hypot(o.x-p.air.x,o.z-p.air.z)*6)+' m':'No building ahead',1.6)}
 return {arm,fire,choose,refusal,
   // A tap or a click: aim at whatever is there.
   tap(hit){if(!g.armed||!hit)return false;point(g,hit);sound('tick');if(hit.lot)say(nameOf(hit.lot)+' · '+round(standing(hit.lot)*6)+' m tall',1.4);return true},
   // One frame, after the flight. `ray` is where the mouse points, while there is one.
   update(dt,{trigger=false,ray=null}={}){
     if(g.armed&&refusal())arm(false,!p.airborne)
     const t=town();if(!t||!g.armed&&!g.rounds.length&&g.beam<.01){g.beam=0;g.hit=null;return []}
     g.ray=g.armed?ray:null;g.trigger=trigger&&g.armed;sight(g,p.air)
     const out=work(g,t,p.air,dt,{able:s.hp.guns>=20&&s.blackout<.6});s.beam=max(s.beam,g.beam*.8)
     for(const k in supplies){const key=k==='missile'?'missiles':'tubes';if(s[key]>=store[k]){made[k]=0;continue}made[k]+=dt;if(made[k]>=supplies[k]){made[k]=0;s[key]++}}
     // How it is going, now and then: what is down, and how many have got away.
     if(t.toll.down>downed&&s.t-toldAt>5&&s.t>=s.until){const n=t.toll.down;downed=n;toldAt=s.t;say(t.name+' · '+n+(n===1?' building':' buildings')+' down'+(t.life&&t.fled<.93?' · '+round(t.fled*100)+'% evacuated':''),3)}
     return out
   }}
}
// What the sight says under its mark: what is there, how far, and how much of it still holds.
export function reading(g,town){
 if(!g.armed||!g.aim)return null
 const o=g.on,b=o&&town?.of.get(o.id),beyond=g.range>arms.beam.far
 return {name:o?nameOf(o):g.hit?.water||town&&!inTown(g.aim)?'':'Street',note:round(g.range*6).toLocaleString('en-US')+' m'+(beyond?' · Out of range':g.lock?g.clear?' · Locked':' · Locked, beams blocked':''),left:o?b?max(0,min(1,b.gone||b.fall?0:b.hp/b.full)):1:null}
}
