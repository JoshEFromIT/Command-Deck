// The tactical officer, for targets on a planet: arms the weapons and makes them safe, asks for
// the captain's word before firing where people are, keeps the magazines, and says what happened.
// Like the conn, it has no renderer and no page, so the tests give it orders as the game does.
import {gunnery,sight,work,next,point,launch,rail,fan,held,people,nameOf,inTown,arms} from './gunnery.js'
import {souls} from './ruin.js'
import {used} from './tally.js'
import {standing,outline,toTown} from './capital.js'
const {max,min,round,hypot,floor}=Math,count=n=>n.toLocaleString('en-US')
const supplies={missile:2.4,torpedo:22}           // seconds the armoury takes to make another

// `ground` answers with the state of the town below, or null when there is none to speak of.
export function gunner(p,s,{sound=()=>{},town=()=>null,store={missile:24,torpedo:4}}={}){
 const g=p.guns=gunnery(),made={missile:0,torpedo:0};let downed=0,toldAt=-99,ripple=null,loading=null,done=[]
 const say=(text,sec)=>s.say(text,sec)
 // Why the weapons cannot be used here, or ''.
 const refusal=()=>!p.airborne?'Weapons are locked on the ground':p.walk?'Return to the helm on deck 01':p.air.sub>=1?'Surface first':s.hp.guns<20?'Weapons array offline · Repair it first':''
 function arm(on=!g.armed,quiet=false){
   if(on===g.armed)return
   if(!on){ripple=loading=null;Object.assign(g,{armed:false,free:false,trigger:false,lock:null,point:null,ray:null,load:0});if(!quiet){sound('shift');say('Weapons safe',1.8)}return}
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
   if(kind==='rail'){
     if(g.rest>0){say('Rail gun charging · '+g.rest.toFixed(1)+' s',1);return false}
     const t=town();if(t){done.push(...rail(g,t,p.air));used(t,'rail')}sound('rail');if(!p.air.hover)p.air.v=max(0,p.air.v-1.6);return true
   }
   if(g.wait>0||loading)return false
   if(kind==='torpedo'){if(!s.tubes||s.reload>0){sound('warn');say(s.loose(kind),1.6);return false}loading={t:0};return true}
   if(!one(0))return false
   ripple={n:1,wait:.34};return true
 }
 // One missile of a salvo.
 function one(k){
   const no=s.loose('missile');if(no){if(!k){sound('warn');say(no,1.6)}return false}
   if(!k)g.told=Math.random()*6.28
   launch(g,'missile',p.air,fan(g,k));if(town())used(town(),'missile');sound('launch');return true
 }
 // A torpedo goes when the key is let go. Held, more warheads are loaded into it, one tube each.
 function release(){
   const n=min(s.tubes,1+floor(loading.t*2.999));loading=null;g.load=0;if(s.loose('torpedo'))return
   s.tubes-=n-1;launch(g,'torpedo',p.air,{power:arms.torpedo.yields[n-1]});if(town())used(town(),'torpedo');sound('torpedo');if(n>1)say(['','','Double','Triple'][n]+' warhead away',1.8)
 }
 function choose(){const o=next(g,p.air);sound(o?'tick':'warn');say(o?nameOf(o)+' · '+round(hypot(o.x-p.air.x,o.z-p.air.z)*6)+' m':'No building ahead',1.6)}
 return {arm,fire,choose,refusal,
   // A tap or a click: aim at whatever is there.
   tap(hit){if(!g.armed||!hit)return false;point(g,hit);sound('tick');if(hit.lot)say(nameOf(hit.lot)+' · '+round(standing(hit.lot)*6)+' m tall',1.4);return true},
   // One frame, after the flight. `ray` is where the mouse points, while there is one.
   // `missile` and `torpedo` say whether those keys are still down.
   update(dt,{trigger=false,missile=false,torpedo=false,ray=null}={}){
     if(g.armed&&refusal())arm(false,!p.airborne)
     const t=town();if(!t||!g.armed&&!g.rounds.length&&g.beam<.01){g.beam=0;g.hit=null;ripple=loading=null;done=[];return []}
     g.ray=g.armed?ray:null;g.trigger=trigger&&g.armed;sight(g,p.air)
     if(ripple){if(!missile||!g.aim||ripple.n>=arms.missile.salvo)ripple=null;else for(ripple.wait-=dt;ripple&&ripple.wait<=0;ripple.wait+=arms.missile.beat)if(ripple.n>=arms.missile.salvo||!one(ripple.n++)){ripple=null;break}}
     if(loading){if(!g.aim)loading=null;else if(torpedo){const was=floor(loading.t*2.999);loading.t=min(1,(s.tubes/3)-.001,loading.t+dt/arms.torpedo.load);if(floor(loading.t*2.999)>was)sound('couple')}else release();g.load=loading?.t||0}
     const out=[...done.splice(0),...work(g,t,p.air,dt,{able:s.hp.guns>=20&&s.blackout<.6})];s.beam=max(s.beam,g.beam*.8)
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
