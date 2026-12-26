// The conn: everything between the captain's hands and the flight model. It decides what the
// stick and the lever mean right now, gives the ship to the autopilot and takes her back, and
// judges the landing. No renderer and no page here, so the tests fly it exactly as the game does.
import {clamp} from './ship.js'
import {canHover,fieldTop,top} from './aero.js'
import {programmes} from './autopilot.js'
import {guide,grade,call,pad} from './glide.js'
import {rise} from './lift.js'
import {ground,over} from './world.js'
import {begin,run,floor,place,current} from './landing.js'
const {abs,hypot,round,max}=Math
export function conn(p,s,{sound=()=>{},store}={}){
 let grip=null
 const say=(text,sec)=>s.say(text,sec)
 // On the ground and in the hover the lever is sprung: it sets a rate of climb, not a thrust.
 const lifting=()=>!!(p.landed&&!p.walk||p.airborne&&p.air.hover)
 // Returns false when the lever is an ordinary throttle and the caller should set the thrust.
 function lever(v,fresh=false){
   if(fresh)grip=lifting()
   if(v===null){p.lever=0;grip=null;return true}
   if(grip!==lifting())return true                 // it changed its meaning in the hand: wait for a new grip
   if(!grip)return false
   const q=(v-.5)*2.3;p.lever=abs(q)<.14?0:clamp(q,-1,1);return true
 }
 function hover(on=!p.air.hover){
   const a=p.air
   if(on&&!canHover(a)){say(a.v>=34?'Too fast for the lift field · Slow down':a.sub>=1?'Surface first':'Too high for the lift field',2);sound('warn');return false}
   if(!on)drop()
   a.hover=on;a.manual.hover=!on;p.lever=0;p.motion.target=on?0:40
   sound(on?'field':'fieldoff');say(on?'Hover · Stick slides her, lever sets the height':'Under way · Forty percent',2.6);return true
 }
 function engage(name,aim={}){
   if(p.landed){rise(p);p.touch=null}
   if(name==='hold')aim={h:p.air.h,yaw:p.air.yaw}
   drop();p.auto={name,aim,label:programmes[name].name,t:0};p.lever=0;sound('ok');say('Autopilot · '+programmes[name].name,2)
 }
 function release(quiet=false){
   if(!p.auto)return
   p.auto=null;p.lever=0;p.air.manual.gear=false;p.motion.target=p.air.hover?0:round(clamp(s.speed)/10)*10
   if(!quiet){sound('shift');say('You have the helm',1.8)}
 }
 // ---- Landing by steps. It starts from a hover, over a mark or anywhere she will stand or float.
 function setDown(site=place(p.air,p.marks?.())){
   const a=p.air
   if(!a.hover&&!hover(true))return false
   if(!site){say('Nowhere level here · Move on and try again',2.6);sound('warn');return false}
   p.auto=null;p.lever=0;p.motion.target=0;p.landing=begin(site)
   if(a.gear<.5){a.manual.gear=true;a.gearDown=false}
   sound('radio');say('Landing by steps · '+site.name,2.4);return true
 }
 // The captain's word: fly this step, or all that are left.
 function proceed(all=false){
   const l=p.landing;if(!l)return
   l.go=true;l.all=l.all||all;sound('ok')
 }
 const drop=()=>{if(p.landing){p.landing=null;p.air.manual.gear=false}}      // the crew minds the gear again
 function goAround(){
   if(!p.landing)return
   engage('rise');say('Going around · Climbing to eighty metres',2.4)
 }
 function byHand(){if(p.landing){drop();sound('shift');say('Steps set aside · You have the helm',2)}}
 function heard(events){
   for(const e of events){
     if(e==='hand')say('You have her · '+current(p.landing).name,1.8)
     else if(e==='step')sound('couple')
     else say(current(p.landing).call,2.2)
   }
 }
 // For anyone in a hurry: put the ship where the programme was taking her.
 function finish(){
   const {name,aim}=p.auto||{},a=p.air
   if(name==='orbit')Object.assign(a,{h:top,vh:9,escape:true})
   else if(name==='land'){const {x,z}=aim.site||pad;Object.assign(a,{x,z,h:ground(x,z),v:0,vh:0,slip:0,yaw:0,bank:0,roll:0,pitch:0,turn:0,gear:1,gearDown:true,hover:true,rest:1,contact:'ground',heat:0,plasma:0})}
 }
 // What reaches the flight model this frame. `y` is already turned to suit the pilot's taste.
 function stick(ctrl,y,dt){
   const a=p.air,step=p.stepped=ctrl.step||0,hand=abs(ctrl.x||0)>.25||abs(ctrl.y||0)>.25||!!p.lever||step&&p.auto?.name!=='hold'
   if(p.auto){
     p.auto.t+=dt
     if(hand&&p.auto.t>.5)release()
     else{
       const c=programmes[p.auto.name].fly(a,p.auto.aim)
       if(c.done)release(true)
       else if(p.auto.name==='land'&&p.steps&&(a.hover||c.hover)){a.hover=true;setDown(p.auto.aim.site||pad);return {x:0,sens:1}}
       else{
         if(p.auto.name==='land'&&p.steps&&!a.gearDown)a.manual.gear=true       // the legs have a step of their own
         p.auto.label=c.label
         if('hover' in c)a.hover=c.hover
         if('gear' in c){a.gearDown=c.gear;a.manual.gear=false}
         if(p.auto.name!=='hold')p.motion.target=round(100*(c.thrust||0))
         return {...c,sens:1,thrust:c.thrust??(p.auto.name==='hold'?s.speedNow/100:0)}
       }
     }
   }
   const turn=(ctrl.yaw||0)+(ctrl.right||0)-(ctrl.left||0),lift=p.lever||step||ctrl.rise||0
   if(!a.hover)drop()
   if(p.landing){
     const events=[],c=run(p.landing,a,hand||!!ctrl.rise||abs(turn)>.25,dt,events);heard(events)
     if(c){if(c.gear){a.gearDown=true;a.manual.gear=false}return {...c,sens:1}}
   }
   if(a.hover){
     if(ctrl.burn){hover(false);return {x:ctrl.x||0,y,thrust:s.speedNow/100,sens:p.sens}}
     return {x:ctrl.x||0,ahead:-(ctrl.y||0),rudder:turn,lift:p.landing?floor(p.landing,a,lift):lift,sens:p.sens}
   }
   return {x:ctrl.x||0,y,rudder:ctrl.yaw||0,thrust:s.speedNow/100,brake:max(ctrl.right||0,step<0&&!p.motion.target?1:0),sens:p.sens,bold:p.guard===false?2:1}
 }
 // After the physics: the field takes hold or lets go, and heights are called on the way down.
 const before=()=>({agl:p.air.agl,hover:p.air.hover})
 function after(was){
   const a=p.air
   if(a.v>38)a.manual.hover=false
   if(!p.auto){
     // Over a city it is the roofs that count, not the streets between them.
     if(!a.hover&&!a.manual.hover&&a.sub<.02&&(a.agl<36||a.agl<fieldTop-10&&a.v<15&&a.h-over(a.x,a.z)<36)&&a.v<15&&p.motion.target<=20&&!a.contact)hover(true)
     else if(a.hover&&a.agl>fieldTop){a.hover=false;p.lever=0;p.motion.target=50;say('Above the lift field · Under way',2.4);sound('fieldoff')}
   }
   if(was.hover&&!a.hover&&a.sub>.2){p.motion.target=0;say('Afloat · Push to dive, hover to take off',3)}
   const m=a.vh<-.15&&(a.hover||a.gear>.5)&&!a.contact?call(was.agl,a.agl):0
   if(m){p.called={m,t:s.t};sound('call',m)}
 }
 const touch=e=>{if(!p.touch||e.sink>p.touch.sink)p.touch=e}
 // The ship has come to rest: score it, and keep the best one.
 function arrived(){
   const a=p.air,off=hypot(a.x,a.z);p.onPad=off<pad.r
   const g=grade(p.touch||{},p.onPad?off:0),kept=+(store?.getItem('meridian.landing')||0),best=p.onPad&&g.points>kept
   if(best)try{store?.setItem('meridian.landing',g.points)}catch{}
   p.touchdown={...g,off,onPad:p.onPad,best,t:s.t,flown:p.landing?p.landing.flown:!p.auto};p.auto=p.touch=p.landing=null;p.lever=0;a.hover=false
   return p.touchdown
 }
 return {lifting,lever,hover,engage,release,finish,setDown,proceed,goAround,byHand,stick,before,after,touch,arrived,guide:()=>guide(p.air,p.auto?.aim?.site||pad)}
}
