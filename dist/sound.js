// The mixer. Short effects come from the table below, continuous ones from hearing.js, and both
// pass through the room the captain is standing in. The simulation never waits for any of it:
// a sound that has not arrived yet is simply not heard.
import {acoustics,loops,surround} from './hearing.js'
import {ASHORE} from './floors.js'
// The general alarm comes in several voices, each with the seconds from one call to the next.
export const alarms={'Deep horn':['alarm-horn',6],'Rising sweep':['alarm-sweep',6],'Two-tone':['alarm-tones',5.4],'Gong':['alarm-gong',5.6],'Klaxon':['klaxon',7.2]}
// One line per effect. `take` names the recording when it is not the effect's own; `of` picks one
// of several takes on a strip [seconds apart, how many, seconds long]; `vary` is how far the pitch
// may wander. What happens outside the hull is `skin`: aboard, it arrives through the plating.
export const effects={
 tick:{of:[.3,4,.27],gain:.26},ok:{gain:.3},warn:{gain:.36},shift:{gain:.62,vary:.05},scan:{gain:.42},radio:{gain:.4},oxygen:{gain:.4},
 door:{take:'slide',gain:.42,vary:.06,of:[0,1,1.44]},lift:{gain:.4},couple:{gain:.8,vary:.04},welder:{gain:.42,vary:.04},weld:{take:'welder',gain:.36,vary:.06},pour:{gain:.42},wind:{take:'gust',gain:.36,rate:1.5},
 transit:{gain:.5},transfer:{gain:.5},
 thrust:{gain:.5,vary:.04},ignite:{gain:.55,vary:.04},field:{take:'fieldon',gain:.5},fieldoff:{gain:.46},puff:{of:[.9,5,.86],gain:.4,vary:.08,skin:true},gear:{gain:.5},touch:{gain:.85,vary:.05},
 gust:{gain:.6,vary:.1,skin:true},entry:{gain:.7,skin:true},splash:{gain:.9,vary:.05,skin:true},surface:{gain:.7,vary:.05,skin:true},sonar:{gain:.11},
 warp:{gain:.6},jumpIn:{take:'jumpin',gain:.9},jumpOut:{take:'jumpout',gain:.8},
 fire:{take:'beam',gain:.46,vary:.05,skin:true,sway:.3},launch:{gain:.5,vary:.06,skin:true,sway:.3},torpedo:{gain:.7,vary:.03,skin:true},pulse:{gain:.46,vary:.1,skin:true},
 impact:{gain:.55,vary:.12,skin:true},boom:{take:'detonation',gain:.8,vary:.05,skin:true},detonate:{take:'detonation',gain:.62,rate:.86,vary:.04,skin:true},hit:{gain:.85,vary:.08},rupture:{gain:.62,vary:.06},
 blast:{gain:.8,vary:.06},crash:{gain:.8,vary:.06},groan:{gain:.8,vary:.06},glass:{gain:.8,vary:.06},powerdown:{gain:.8,vary:.06},firefront:{gain:.8,vary:.06},
 rail:{gain:.9,vary:.03,skin:true},thunder:{gain:.9,vary:.12,skin:true},roll:{gain:.8,vary:.1,skin:true},
 collapse:{gain:.95,vary:.06,skin:true},rubble:{gain:.7,vary:.12,skin:true},plume:{gain:.85,vary:.08,skin:true}
}
export const others=['chirps','arc','steps-carpet','steps-deck','steps-ground'],files={lifthall:'./assets/door.mp3',reactor:'./assets/engine.mp3'}
const urgent=new Set(['alarm','hull','oxygen','warn'])
// Footsteps: one take per half second of the strip, and never the same twice running.
const soft=new Set([1,8,9]),takes={carpet:5,deck:6,ground:5}
const underfoot=p=>soft.has(p.deck)?'carpet':p.deck>5||[2,4,5].includes(p.deck)||Math.abs(p.x)>1.5?'deck':'carpet'
// Decks whose consoles talk to themselves, with the average seconds between remarks.
const talkative={0:5,2:8,3:3.6,5:5,6:3.2,10:4.4,13:7,15:4,17:4.6,18:6}

export function shipAudio(p){
 let ac=null,bus,ears,walls,hall,static_,muted=false,nextAlarm=0,nextStep=0,nextRemark=0,nextPing=0,nextDoor=0,nextArc=0,nextGroan=0,lastCrowd=0,low=false,lastDoor='',heel=1,doorPan=0,turn=1
 const samples={},asked={},strips={},lastTake={}
 const slide=(param,v,sec=.085)=>param.setTargetAtTime(v,ac.currentTime,sec)
 function load(key){
   return asked[key]??=fetch(files[key]||'./sound/'+key+'.mp3').then(r=>{if(!r.ok)throw Error('No recording');return r.arrayBuffer()}).then(b=>ac.decodeAudioData(b)).then(b=>{
     // The engine recordings have no natural seam: fade the tail into the head, then loop past it.
     if(key==='engine'||key==='reactor')for(let j=0;j<b.numberOfChannels;j++){
       const a=b.getChannelData(j),n=Math.floor(.58*b.sampleRate)
       for(let i=0;i<n;i++){const k=a.length-n+i,w=i/n*Math.PI*.5;a[k]=a[k]*Math.cos(w)+a[i]*Math.sin(w)}
     }
     samples[key]=b
   }).catch(()=>{})
 }
 // A chain from a source to the ears: brightness, level, side, and a share for the room.
 function chain(src,{gain,cut=16000,pan=0,dry=false}){
   const eq=ac.createBiquadFilter(),level=ac.createGain();eq.type='lowpass';eq.Q.value=.4;eq.frequency.value=cut;level.gain.value=gain
   src.connect(eq);eq.connect(level);let end=level
   if(pan&&ac.createStereoPanner){end=ac.createStereoPanner();end.pan.value=pan;level.connect(end)}
   end.connect(bus);if(!dry){level.connect(walls);level.connect(hall)}
   return {src,eq,level}
 }
 function sample(key,{gain=1,rate=1,pan=0,start=0,length=0,cut}={}){
   if(!ac||!samples[key])return null
   const src=ac.createBufferSource();src.buffer=samples[key];src.playbackRate.value=rate
   const c=chain(src,{gain,cut,pan})
   if(length){const end=ac.currentTime+length/rate;c.level.gain.setValueAtTime(gain,end-.05);c.level.gain.linearRampToValueAtTime(.00001,end)}
   src.start(0,start,length||undefined);return c
 }
 // ---- Continuous sounds. A strip is fetched when it is first wanted and let go when it has
 // been silent for a while, so nothing plays that nobody can hear.
 function hold(key,{gain,rate,cut},ease=.3){
   const r=strips[key]??={},t=ac.currentTime
   if(!r.src){
     if(gain<.003)return
     if(!samples[key]){load(key);return}
     const src=ac.createBufferSource(),period=loops[key];src.buffer=samples[key];src.loop=true
     src.loopStart=period?.3:.58;src.loopEnd=period?.3+period:samples[key].duration
     Object.assign(r,chain(src,{gain:0,cut,dry:true}));src.start(0,src.loopStart+Math.random()*(src.loopEnd-src.loopStart)*.9)
   }
   slide(r.level.gain,gain,ease);slide(r.src.playbackRate,rate,ease);slide(r.eq.frequency,Math.min(cut,ac.sampleRate*.45),ease)
   if(gain>=.003)r.quiet=0
   else if(!(r.quiet||=t)||t-r.quiet>6){r.src.stop();r.src=null}
 }
 const voice=()=>alarms[p.alarm]||alarms['Deep horn'],call=(gain,rate=1)=>sample(voice()[0],{gain,rate,cut:p.out?1580:15500})
 // Hear the chosen alarm once from the settings menu, where everything else is paused.
 let trying=null
 function audition(){
   if(!ac)return
   trying?.src.stop();clearTimeout(trying?.timer);bus.gain.cancelScheduledValues(ac.currentTime);slide(bus.gain,p.sound?p.volume:0,.02)
   const heard=trying=call(.56);if(heard)heard.timer=setTimeout(volume,heard.src.buffer.duration*1000)
 }
 function volume(){if(bus)slide(bus.gain,p.sound&&!muted?p.volume:0,.037)}
 // A room to answer in: noise that dies away, duller as it goes.
 function space(seconds,bright){
   const send=ac.createGain(),tail=ac.createConvolver(),n=Math.floor(seconds*ac.sampleRate),ir=ac.createBuffer(2,n,ac.sampleRate)
   for(let j=0;j<2;j++){const a=ir.getChannelData(j);let v=0;for(let i=0;i<n;i++){const u=i/n,k=bright*(1-.8*u);v+=((Math.random()*2-1)-v)*k;a[i]=v*Math.exp(-6.5*u)*(i<ac.sampleRate*.006?.2:1)}}
   tail.buffer=ir;send.gain.value=0;send.connect(tail);tail.connect(bus);return send
 }
 function create(context){
   ac=context;bus=ac.createGain();bus.gain.value=p.sound?p.volume:0
   const comp=ac.createDynamicsCompressor();comp.threshold.value=-15;comp.ratio.value=4.5;comp.attack.value=.004;comp.release.value=.22
   // Everything passes through the captain's ears: a blast close by dulls them for a while.
   ears=ac.createBiquadFilter();ears.type='lowpass';ears.frequency.value=19000;ears.Q.value=.3
   bus.connect(comp);comp.connect(ears);ears.connect(ac.destination)
   walls=space(.75,.5);hall=space(2.7,.34)
   static_=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const d=static_.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1
   for(const key of new Set([...Object.entries(effects).map(([k,e])=>e.take||k),...Object.values(alarms).map(a=>a[0]),...others,'lifthall','engine','hum']))load(key)
 }
 function unlock(){
   if(!p.sound)return
   try{
     if(!ac)create(new (window.AudioContext||window.webkitAudioContext)())
     if(ac.state!=='running')ac.resume().catch(()=>{})
     p.unlocked=true;volume()
   }catch{p.unlocked=false}
 }
 // A small struck tone, for readings whose pitch carries the number.
 function note(f,gain,at=0,decay=.09){
   const t=ac.currentTime+at,o=ac.createOscillator(),g=ac.createGain();o.frequency.value=f
   g.gain.setValueAtTime(.00001,t);g.gain.linearRampToValueAtTime(gain,t+.006);g.gain.exponentialRampToValueAtTime(.00001,t+decay*4)
   o.connect(g);g.connect(bus);g.connect(walls);o.start(t);o.stop(t+decay*4+.02)
 }
 function footfall(floor,gain,pan){
   const n=takes[floor],i=lastTake[floor]=((lastTake[floor]||0)+1+Math.floor(Math.random()*(n-1)))%n
   sample('steps-'+floor,{gain:gain*(.82+Math.random()*.3),rate:.93+Math.random()*.12,pan,start:i*.5,length:.46})
 }
 // `value` is the side it comes from, or for a reading the number it reports. `share` is how much of
 // its own strength it has, for things that happen far away.
 function sound(name,value=0,share=1){
   if(!p.sound||!ac||muted||!p.alarms&&urgent.has(name))return
   const now=ac.currentTime
   switch(name){
    case 'alarm':if(call(p.out?.4:.56))nextAlarm=now+voice()[1];return
    // The hull is going: the same alarm, lower and with less rest between.
    case 'hull':if(call(p.out?.42:.6,.86))nextAlarm=now+voice()[1]*.86;return
    case 'oxygen':nextAlarm=now+3.6;break
    case 'step':footfall(p.ground?'ground':underfoot(p),p.ground?.3:.2,(heel*=-1)*.1);return
    // Height over the ground: higher notes as it closes, doubled for the last few metres.
    case 'call':{const f=1180-105*Math.log2(Math.max(5,value)/5);note(f,.045);if(value<=20)note(f*1.335,.036,.11);if(value<=5)note(f*1.335,.036,.22);return}
    case 'door':if(p.lift&&sample('lifthall',{gain:.42,rate:1.17,pan:doorPan}))return
   }
   const e=effects[name];if(!e)return
   const aboard=!p.out&&!p.ground,side=name==='door'?doorPan:name==='welder'?p.faultSound?.pan||0:e.sway?(turn*=-1)*e.sway:value
   let start=0,length=0
   if(e.of){const [gap,n,long]=e.of,i=lastTake[name]=n>1?((lastTake[name]||0)+1+Math.floor(Math.random()*(n-1)))%n:0;start=i*gap;length=long}
   sample(e.take||name,{gain:e.gain*share*(e.skin&&aboard?.72:1),rate:(e.rate||1)*(1+(Math.random()*2-1)*(e.vary||0)),pan:Math.max(-1,Math.min(1,side)),start,length,cut:e.skin&&aboard?(p.walk?1000:2300):undefined})
 }
 const cue=(name,gain=1,pan=0)=>sound(name,pan,gain)
 function update(s,walking,opened){
   if(!ac||!p.sound||muted)return
   const t=ac.currentTime,emergency=s.hp.air<50||s.o2<48,inside=!p.out&&!p.ground,deck=acoustics[p.deck]
   if(p.alarms&&((emergency&&!low)||(s.alert&&t>=nextAlarm)))sound(emergency?'oxygen':s.hp.hull<40?'hull':'alarm')
   low=emergency;doorPan=p.doorPan||0
   if(p.nearSteps?.gain&&t>=lastCrowd&&p.ambience){footfall(underfoot(p),p.nearSteps.gain*.5,p.nearSteps.pan);lastCrowd=t+(s.alert?.29:.48)}
   if(opened!==lastDoor&&t>=nextDoor){sound('door');nextDoor=t+.64}
   lastDoor=opened
   if(walking&&!p.out&&nextStep<t){sound('step');nextStep=t+(p.brisk?.31:.46)}
   slide(ears.frequency,19000*(320/19000)**Math.min(1,(p.deaf||0)*1.5),p.deaf>.9?.02:.2)
   slide(walls.gain,inside?deck.walls:.02,.17);slide(hall.gain,inside&&!p.lift?deck.hall:0,.3)
   const rate=s.speedNow/100,severity=p.faultSound?.level||0,quiet=!p.ambience
   if(quiet){for(const key in strips)hold(key,{gain:0,rate:1,cut:900});return}
   if(severity>.04&&nextArc<t){sample('arc',{gain:.67*severity,rate:.72+Math.random()*.56,pan:p.faultSound.pan});nextArc=t+2.6+Math.random()*2}
   if(s.leak&&nextGroan<t){sample('groan',{gain:inside?.24:.1,rate:.7+Math.random()*.3,pan:Math.random()*1.4-.7,cut:1400});nextGroan=t+6.4+Math.random()*5}
   if(inside&&talkative[p.deck]&&nextRemark<t&&!s.alert&&!(p.outage>.5)){
     if(nextRemark)sample('chirps',{gain:.1+Math.random()*.11,pan:Math.random()*1.5-.75,start:.8*Math.floor(Math.random()*15),length:.78})
     nextRemark=t+talkative[p.deck]*(.35+Math.random()*1.3)
   }
   if(p.airborne&&p.air.sub>=1&&nextPing<t){sound('sonar');nextPing=t+7.5}
   const around=surround(s,p);for(const key in loops)hold(key,around[key])
   const core=inside&&p.deck===2?Math.max(0,1-Math.hypot(p.x,p.z-19.58)/20):inside&&p.deck===13?.7:0
   hold('reactor',{gain:core*(.26+.16*rate)*(s.ejected?0:1),rate:.83+rate*.28,cut:9000})
   const jump=p.trip?.type==='jump'?Math.sin(p.trip.fraction*Math.PI)**2:0,parked=p.docked||p.landed||p.deck>=ASHORE&&inside
   hold('engine',{gain:(inside?deck.engine:.3)*(parked?.2:1)+rate*.39+(p.burn?.12:0)+.38*jump,rate:.92+rate*.26+jump*.81+(p.trip?.17:0)+.018*Math.sin(t*.71),cut:inside?1500:6000})
 }
 return {sound,cue,audition,create,unlock,update,volume,pause(on){muted=on;volume()}}
}
